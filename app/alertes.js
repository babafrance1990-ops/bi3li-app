// Mes alertes : recherches enregistrées (« 🔔 نبّهني »), avec le nombre de nouvelles annonces depuis la dernière visite.
// Toucher une alerte = voir ses annonces dans « Recherche » (et le compteur repart de zéro).
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKbHeight } from '../src/useKbPad';
import { router, Stack, useFocusEffect } from 'expo-router';
import { newFor, setPendingSearch, sKey } from '../src/alerts';
import { useAuth } from '../src/auth';
import { catById } from '../src/categories';
import { groupById } from '../src/catGroups';
import { useLang } from '../src/i18n';
import { notify } from '../src/notify';
import { cityName, NKC } from '../src/places';
import { getAllAds } from '../src/store';
import { colors, radius } from '../src/theme';
import Bell from 'lucide-react-native/icons/bell';
import BellOff from 'lucide-react-native/icons/bell-off';
import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import MapPin from 'lucide-react-native/icons/map-pin';
import Pencil from 'lucide-react-native/icons/pencil';
import Search from 'lucide-react-native/icons/search';
import Tag from 'lucide-react-native/icons/tag';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { Badge, Ic, IconText } from '../src/components/Icon';

const T = {
  fr: {
    title: 'Mes alertes', empty: 'Aucune alerte pour l’instant.', emptyTip: 'Faites une recherche, puis touchez « M’alerter des nouvelles annonces ».',
    go: 'Faire une recherche', all: 'Toutes les annonces', allMr: 'Toute la Mauritanie', newN: '{n} nouvelle(s)', none: 'Rien de nouveau',
    create: 'Créer une recherche', on: 'Alerte activée', off: 'Alerte coupée', del: 'Supprimer', cancel: 'Annuler', confirmDel: 'Supprimer cette alerte ?',
    menuT: 'Ma recherche', edit: 'Modifier la recherche', rename: 'Renommer la recherche', delS: 'Supprimer la recherche',
    renameT: 'Renommer la recherche', namePh: 'Nom de la recherche', save: 'Enregistrer',
    rent: 'Location', buy: 'Vente', from: 'dès', to: 'jusqu’à', pro: 'Commerçants', part: 'Particuliers',
    tip: 'Les alertes sont aussi visibles sur le site bi3li.net, dans le même compte.',
  },
  ar: {
    title: 'تنبيهاتي', empty: 'لا توجد تنبيهات بعد.', emptyTip: 'ابحث عن شيء ثم اضغط «نبّهني بالإعلانات الجديدة».',
    go: 'ابحث الآن', all: 'كل الإعلانات', allMr: 'كل موريتانيا', newN: 'جديد: {n}', none: 'لا جديد',
    on: 'التنبيه مفعّل', off: 'التنبيه متوقف', del: 'حذف', cancel: 'إلغاء', confirmDel: 'حذف هذا التنبيه؟',
    rent: 'إيجار', buy: 'بيع', from: 'من', to: 'إلى', pro: 'التجار', part: 'الأفراد',
    menuT: 'بحثي', edit: 'تعديل البحث', rename: 'إعادة تسمية البحث', delS: 'حذف البحث',
    renameT: 'إعادة تسمية البحث', namePh: 'اسم البحث', save: 'حفظ',
    create: 'إنشاء عملية بحث', tip: 'تظهر التنبيهات أيضاً على موقع bi3li.net في نفس الحساب.',
  },
};
const KIND_L = {
  apt: ['Appartement', 'شقة'], house: ['Maison', 'منزل'], villa: ['Villa', 'فيلا'], duplex: ['Duplex', 'دوبلكس'],
  room: ['Chambre', 'غرفة'], shop: ['Boutique', 'محل'], office: ['Bureau', 'مكتب'], warehouse: ['Entrepôt', 'مستودع'],
  land: ['Terrain', 'قطعة أرضية'], building: ['Immeuble', 'عمارة'], farm: ['Ferme', 'مزرعة'],
};

export default function Alertes({ embedded = false } = {}) {
  const safeBottom = useSafeAreaInsets().bottom; // menus du bas : au-dessus des boutons du téléphone
  const bottomInset = embedded ? 0 : safeBottom;  // fin de liste (dans un onglet, la barre d'onglets s'en charge)
  const kbA = useKbHeight(); // Android : le clavier ne réduit pas l'écran
  const { user, saveSearches } = useAuth();
  const { lang, rtl } = useLang();
  const t = (k, v = {}) => Object.entries(v).reduce((x, [a, b]) => x.replace('{' + a + '}', b), T[lang][k] ?? k);
  const L = lang === 'ar' ? 1 : 0;
  const [ads, setAds] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [menu, setMenu] = useState(null); // recherche ouverte dans le menu ⋮
  const [renaming, setRenaming] = useState(null);
  const [nameTxt, setNameTxt] = useState('');
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };

  const load = useCallback((force) => getAllAds({ force }).then(setAds).catch(() => setAds((a) => a || [])).finally(() => setRefreshing(false)), []);
  useFocusEffect(useCallback(() => { load(false); }, [load]));

  const list = (user?.searches || []).map((s) => ({ s, n: ads ? newFor(ads, s, user.id) : 0 }))
    .sort((x, y) => y.n - x.n || (y.s.t || 0) - (x.s.t || 0));

  const hoodLabel = (h) => (h?.startsWith('w:') ? NKC.find((g) => g.id === h.slice(2))?.[lang] : h);
  function details(s) {
    const p = [];
    if (s.f?.mode) p.push(t(s.f.mode === 'rent' ? 'rent' : 'buy'));
    if (s.f?.kind && KIND_L[s.f.kind]) p.push(KIND_L[s.f.kind][L]);
    if (s.pmin) p.push(t('from') + ' ' + (+s.pmin).toLocaleString('fr-FR'));
    if (s.pmax) p.push(t('to') + ' ' + (+s.pmax).toLocaleString('fr-FR'));
    if (s.seller) p.push(t(s.seller));
    return p.join(' · ');
  }

  function open(s) {
    // la recherche s'ouvre dans l'onglet Recherche ; les annonces sont maintenant « vues »
    setPendingSearch(s, sKey(s));
    const k = sKey(s);
    saveSearches(user.searches.map((x) => (sKey(x) === k ? { ...x, seen: Date.now() } : x)));
    router.push('/resultats');
  }
  const toggle = (s) => { const k = sKey(s); saveSearches(user.searches.map((x) => (sKey(x) === k ? { ...x, alert: x.alert === false } : x))); };
  const remove = (s) => notify(t('confirmDel'), [{ text: t('cancel'), style: 'cancel' }, {
    text: t('del'), style: 'destructive', onPress: () => { const k = sKey(s); saveSearches(user.searches.filter((x) => sKey(x) !== k)); },
  }]);

  const modify = (x) => { setMenu(null); setPendingSearch(x, sKey(x)); router.navigate('/recherche'); };
  const askRename = (x) => { setMenu(null); setNameTxt(x.name || ''); setRenaming(x); };
  const saveName = () => {
    const k = sKey(renaming);
    saveSearches(user.searches.map((x) => (sKey(x) === k ? { ...x, name: nameTxt.trim() } : x)));
    setRenaming(null);
  };
  const askDelete = (x) => { setMenu(null); remove(x); };

  if (!user) return null;

  return (
    <View style={{ flex: 1 }}>
      {!embedded && <Stack.Screen options={{ title: t('title') }} />}
      {!ads ? <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} /> : (
        <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
          data={list}
          keyExtractor={(x) => sKey(x.s)}
          contentContainerStyle={{ padding: 10, gap: 10, paddingBottom: 30 + bottomInset }}
          ListHeaderComponent={(
            <Pressable style={s.create} onPress={() => router.navigate('/recherche')}>
              <Text style={s.createTxt}>＋ {t('create')}</Text>
            </Pressable>
          )}
          refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.primary]} onRefresh={() => { setRefreshing(true); load(true); }} />}
          ListFooterComponent={list.length ? <Text style={[s.tip]}>{t('tip')}</Text> : null}
          ListEmptyComponent={(
            <View style={s.center}>
              <Badge as={Bell} />
              <Text style={s.emptyT}>{t('empty')}</Text>
              <Text style={s.muted}>{t('emptyTip')}</Text>
            </View>
          )}
          renderItem={({ item: { s: x, n } }) => {
            const c = groupById(x.cat) || catById(x.cat); // grande catégorie ou catégorie d'origine
            const on = x.alert !== false;
            const d = details(x);
            return (
              <View style={[s.card, row]}>
                <Pressable onPress={() => toggle(x)} hitSlop={8} style={[s.bell, on && s.bellOn]}>
                  <Ic as={on ? Bell : BellOff} size={21} color={on ? colors.primary : colors.muted} />
                </Pressable>
                <Pressable style={{ flex: 1, gap: 3 }} onPress={() => open(x)}>
                  {c && <IconText icon={c.I} rtl={rtl} size={14} iconColor={c.c} text={c[lang]} style={[s.cat, { color: c.c }]} gap={5} />}
                  <Text style={[s.title, al]} numberOfLines={1}>{x.name || (x.q ? '« ' + x.q + ' »' : c ? c[lang] : t('all'))}</Text>
                  {!!d && <Text style={[s.muted, al]} numberOfLines={1}>{d}</Text>}
                  <IconText icon={MapPin} rtl={rtl} size={13} iconColor={colors.muted} gap={4} numberOfLines={1} style={s.muted} text={[hoodLabel(x.hood), x.city ? cityName(x.city, lang) : t('allMr')].filter(Boolean).join(' · ')} />
                  <Text style={[s.status, al, { color: on ? colors.primaryDark : colors.muted }]}>
                    {!on ? t('off') : n ? t('newN', { n: n > 50 ? '50+' : n }) : t('none')}
                  </Text>
                </Pressable>
                <View style={{ alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  {on && n > 0 ? <View style={s.badge}><Text style={s.badgeTxt}>{n > 50 ? '50+' : n}</Text></View> : <View />}
                  <Pressable onPress={() => setMenu(x)} hitSlop={10} style={s.more}><Ic as={EllipsisVertical} size={20} color={colors.muted} /></Pressable>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Menu ⋮ : modifier, renommer, supprimer (comme sur Leboncoin) */}
      <Modal visible={!!menu} transparent animationType="slide" onRequestClose={() => setMenu(null)}>
        <Pressable style={s.sheetBg} onPress={() => setMenu(null)} />
        <View style={[s.sheet, { paddingBottom: 16 + safeBottom }]}>
          <View style={s.handle} />
          <Text style={[s.sheetT, al]}>{t('menuT')}</Text>
          {!!menu && <Text style={[s.sheetSub, al]} numberOfLines={1}>{menu.name || menu.q || ((groupById(menu.cat) || catById(menu.cat))?.[lang]) || t('all')}</Text>}
          <Pressable style={[s.sheetRow, row]} onPress={() => modify(menu)}><IconText icon={Pencil} rtl={rtl} size={19} gap={12} iconColor={colors.text} text={t('edit')} style={s.sheetTxt} /></Pressable>
          <Pressable style={[s.sheetRow, row]} onPress={() => askRename(menu)}><IconText icon={Tag} rtl={rtl} size={19} gap={12} iconColor={colors.text} text={t('rename')} style={s.sheetTxt} /></Pressable>
          <Pressable style={[s.sheetRow, row]} onPress={() => askDelete(menu)}><IconText icon={Trash2} rtl={rtl} size={19} gap={12} text={t('delS')} style={[s.sheetTxt, s.danger]} /></Pressable>
          <Pressable style={s.sheetClose} onPress={() => setMenu(null)}><Text style={s.sheetCloseTxt}>{t('cancel')}</Text></Pressable>
        </View>
      </Modal>

      {/* Renommer */}
      <Modal visible={!!renaming} transparent animationType="fade" onRequestClose={() => setRenaming(null)}>
        <KeyboardAvoidingView style={[s.renameBg, Platform.OS === 'android' && kbA > 0 && { paddingBottom: kbA + 24 }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setRenaming(null)} />
          <View style={s.renameBox}>
            <Text style={[s.sheetT, al]}>{t('renameT')}</Text>
            <TextInput returnKeyType="done" style={[s.nameInput, al]} value={nameTxt} onChangeText={setNameTxt} placeholder={t('namePh')} maxLength={40} autoFocus />
            <View style={[s.renameBtns, row]}>
              <Pressable style={s.renameCancel} onPress={() => setRenaming(null)}><Text style={s.sheetCloseTxt}>{t('cancel')}</Text></Pressable>
              <Pressable style={s.renameOk} onPress={saveName}><Text style={s.renameOkTxt}>{t('save')}</Text></Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  create: { backgroundColor: colors.primaryDark, borderRadius: 24, paddingVertical: 14, alignItems: 'center', marginBottom: 4 },
  createTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  card: { backgroundColor: colors.white, borderRadius: radius.m, padding: 12, gap: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  bellOn: { backgroundColor: '#EEF5F0' },
  cat: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 16, fontWeight: '800', color: colors.text },
  status: { fontSize: 13, fontWeight: '700' },
  muted: { fontSize: 13, color: colors.muted },
  badge: { minWidth: 28, height: 28, borderRadius: 14, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeTxt: { color: '#fff', fontWeight: '800' },
  more: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  moreTxt: { fontSize: 24, color: colors.muted, fontWeight: '800' },
  sheetBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 18, paddingBottom: 34 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 14 },
  sheetT: { fontSize: 18, fontWeight: '800', color: colors.text },
  sheetSub: { fontSize: 15, color: colors.muted, marginTop: 2, marginBottom: 6 },
  sheetRow: { alignItems: 'center', paddingVertical: 15, borderBottomWidth: 1, borderColor: colors.border },
  sheetTxt: { fontSize: 16, fontWeight: '700', color: colors.text, flex: 1 },
  danger: { color: colors.danger },
  sheetClose: { marginTop: 14, backgroundColor: '#EEF5F0', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  sheetCloseTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 16 },
  renameBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'center', padding: 24 },
  renameBox: { backgroundColor: colors.white, borderRadius: 18, padding: 18, gap: 14 },
  nameInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, padding: 12, fontSize: 16, backgroundColor: colors.bg, color: colors.text },
  renameBtns: { gap: 10 },
  renameCancel: { flex: 1, backgroundColor: '#EEF5F0', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  renameOk: { flex: 1, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  renameOkTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  tip: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 6 },
  center: { alignItems: 'center', padding: 30, gap: 12, marginTop: 30 },
  emptyT: { fontSize: 17, fontWeight: '700', color: colors.text },
  main: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 13, paddingHorizontal: 20 },
  mainTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
