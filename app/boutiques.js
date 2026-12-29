// Les boutiques : tous les vendeurs qui ont une boutique, avec recherche (comme le site).
// Regroupement fait à partir des annonces en ligne (même logique que le site : une boutique = un vendeur).
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router, Stack, useFocusEffect } from 'expo-router';
import { mediaUrl } from '../src/api';
import { useAuth } from '../src/auth';
import { useLang } from '../src/i18n';
import { cityName } from '../src/places';
import { norm } from '../src/search';
import { getAllAds } from '../src/store';
import { colors, radius } from '../src/theme';
import { SHOP_TYPES, typeInfo, typeOf } from '../src/shopTypes';

const T = {
  fr: {
    title: 'Boutiques', search: 'Chercher une boutique', none: 'Aucune boutique pour le moment. Soyez le premier !',
    ctaT: 'Vous êtes commerçant ?', ctaP: 'Ouvrez votre boutique sur Bi3li : une page avec tous vos produits, le badge « Boutique vérifiée » et l’ajout de plusieurs produits d’un coup.',
    filters: 'Filtres', fTitle: 'Filtrer les boutiques', fCity: 'Ville', fAll: 'Toutes', fVerif: 'Vérifiées seulement', fSort: 'Trier par',
    sVerif: 'Vérifiées d’abord', sAds: 'Plus d’annonces', sRecent: 'Plus récentes', fShow: 'Voir les boutiques', fReset: 'Réinitialiser', fClose: 'Fermer',
    ctaB: 'Ouvrir ma boutique', myB: 'Ma boutique', n: '{n} produits', n1: '1 produit', verified: 'Boutique vérifiée ✓', agency: 'Agence immobilière',
  },
  ar: {
    title: 'المتاجر', search: 'ابحث عن متجر', none: 'لا توجد متاجر حالياً. كن الأول!',
    ctaT: 'أنت تاجر؟', ctaP: 'افتح متجرك على بيعلي: صفحة فيها كل منتجاتك، وشارة «متجر موثّق»، وإضافة عدة منتجات دفعة واحدة.',
    filters: 'تصفية', fTitle: 'تصفية المتاجر', fCity: 'المدينة', fAll: 'الكل', fVerif: 'موثّقة فقط', fSort: 'ترتيب حسب',
    sVerif: 'الموثّقة أولاً', sAds: 'أكثر إعلانات', sRecent: 'الأحدث', fShow: 'عرض المتاجر', fReset: 'إعادة الضبط', fClose: 'إغلاق',
    ctaB: 'افتح متجري', myB: 'متجري', n: '{n} منتجات', n1: 'منتج واحد', verified: 'متجر موثّق ✓', agency: 'وكالة عقارية',
  },
};

export default function Boutiques() {
  const bottomInset = useSafeAreaInsets().bottom; // fin de liste au-dessus des boutons du téléphone
  const { lang, rtl } = useLang();
  const { user } = useAuth();
  const t = (k, v = {}) => Object.entries(v).reduce((x, [a, b]) => x.replace('{' + a + '}', b), T[lang][k] ?? k);
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const [all, setAll] = useState(null);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all'); // filtre par type de boutique ; 'all' = tous
  // filtres de la feuille : ville, vérifiées seulement, tri (valeurs par défaut = la maquette)
  const [fOpen, setFOpen] = useState(false);
  const [city, setCity] = useState('all');
  const [verifOnly, setVerifOnly] = useState(false);
  const [sort, setSort] = useState('verif'); // verif | ads | recent
  const [draft, setDraft] = useState({ city: 'all', verifOnly: false, sort: 'verif' });
  const cities = useMemo(() => [...new Set((all || []).map((a) => a.shop?.name && a.city).filter(Boolean))], [all]);
  const activeF = (city !== 'all' ? 1 : 0) + (verifOnly ? 1 : 0) + (sort !== 'verif' ? 1 : 0);
  const openF = () => { setDraft({ city, verifOnly, sort }); setFOpen(true); };
  const applyF = () => { setCity(draft.city); setVerifOnly(draft.verifOnly); setSort(draft.sort); setFOpen(false); };
  const resetF = () => setDraft({ city: 'all', verifOnly: false, sort: 'verif' });

  const load = useCallback(() => { getAllAds().then(setAll).catch(() => setAll([])); }, []);
  useFocusEffect(load);

  const shops = useMemo(() => {
    const m = {};
    (all || []).forEach((a) => {
      if (!a.shop?.name || a.status === 'sold' || a.status === 'deleted') return;
      const k = a.owner || a.shop.name;
      const x = m[k] || (m[k] = { owner: a.owner || '', name: a.shop.name, avatar: a.shop.avatar || '', market: a.shop.market || '', verified: !!a.shop.verified, type: typeOf(a.shop), city: a.city, ads: [], t: 0 });
      if (!x.avatar && a.shop.avatar) x.avatar = a.shop.avatar;
      x.ads.push(a);
      if (a.t > x.t) x.t = a.t;
    });
    return Object.values(m).sort((x, y) => y.t - x.t);
  }, [all]);

  const nq = norm(q);
  const list = shops
    .filter((x) => (kind === 'all' || x.type === kind) && (city === 'all' || x.city === city) && (!verifOnly || x.verified))
    .filter((x) => !nq || norm(x.name + ' ' + x.market + ' ' + (x.city || '')).indexOf(nq) > -1)
    .sort((x, y) => sort === 'verif' ? ((y.verified - x.verified) || (y.ads.length - x.ads.length))
      : sort === 'ads' ? (y.ads.length - x.ads.length) : (y.t - x.t));
  const typeName = (v) => (lang === 'ar' ? typeInfo(v).ar : typeInfo(v).fr);
  const mine = user?.shop ? user : null;

  const Cta = () => (
    mine ? (
      <View style={[s.cta, { flexDirection: 'column' }]}>
        <Text style={[s.ctaName, al]}>{mine.shop.name}</Text>
        <Pressable style={s.btn} onPress={() => router.push('/vendeur/' + user.id)}>
          <Text style={s.btnTxt}>{t('myB')}</Text>
        </Pressable>
      </View>
    ) : (
      <View style={s.cta}>
        <Text style={[s.ctaT, al]}>{t('ctaT')}</Text>
        <Text style={[s.p, al]}>{t('ctaP')}</Text>
        <Pressable style={s.btn} onPress={() => router.push('/boutique')}>
          <Text style={s.btnTxt}>{t('ctaB')}</Text>
        </Pressable>
      </View>
    )
  );

  const Row = ({ x }) => {
    // Logo = photo de la boutique (pas la photo d'une annonce)
    return (
      <Pressable style={[s.row, row]} onPress={() => router.push('/vendeur/' + x.owner)}>
        <View style={s.thumb}>
          {x.avatar ? <Image source={mediaUrl(x.avatar)} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Text style={s.thumbTxt}>{x.name.charAt(0).toUpperCase()}</Text>}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[s.name, al]} numberOfLines={1}>{x.name}</Text>
          <Text style={[s.badge, al]}>{typeName(x.type)}{x.verified && typeInfo(x.type).badge ? ' · ' + (lang === 'ar' ? typeInfo(x.type).badge.ar : typeInfo(x.type).badge.fr) + ' ✓' : ''}</Text>
          <Text style={[s.meta, al]} numberOfLines={1}>
            {x.ads.length === 1 ? t('n1') : t('n', { n: x.ads.length })}
            {x.market ? ' · ' + x.market : ''}{x.city ? ' · ' + cityName(x.city, lang) : ''}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: t('title') }} />
      {all === null ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
          data={list}
          keyExtractor={(x) => x.owner || x.name}
          renderItem={({ item }) => <Row x={item} />}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          contentContainerStyle={{ padding: 14, paddingBottom: 40 + bottomInset }}
          ListHeaderComponent={
            <View style={{ gap: 12, marginBottom: 12 }}>
              <Cta />
              {shops.length > 3 && (
                <TextInput returnKeyType="done" value={q} onChangeText={setQ} placeholder={t('search')} placeholderTextColor={colors.muted} style={[s.input, al]} />
              )}
              <View style={[s.kinds, rtl && { flexDirection: 'row-reverse' }]}>
                {[{ v: 'all', fr: 'Tous', ar: 'الكل' }, ...SHOP_TYPES].map((x) => {
                  const on = kind === x.v;
                  return (
                    <Pressable key={x.v} onPress={() => setKind(x.v)} style={[s.kind, on && s.kindOn]}>
                      <Text style={[s.kindTxt, on && s.kindTxtOn]}>{lang === 'ar' ? x.ar : x.fr}</Text>
                    </Pressable>
                  );
                })}
                <Pressable onPress={openF} style={[s.kind, activeF > 0 && s.kindOn, { flexDirection: 'row', alignItems: 'center', gap: 5 }]}>
                  <SlidersHorizontal size={14} color={activeF > 0 ? colors.primaryDark : colors.text} strokeWidth={2} />
                  <Text style={[s.kindTxt, activeF > 0 && s.kindTxtOn]}>{t('filters')}{activeF > 0 ? ' (' + activeF + ')' : ''}</Text>
                </Pressable>
              </View>
            </View>
          }
          ListEmptyComponent={<Text style={[s.empty]}>{t('none')}</Text>}
        />
      )}

      <Modal visible={fOpen} transparent animationType="fade" onRequestClose={() => setFOpen(false)}>
        <Pressable style={s.overlay} onPress={() => setFOpen(false)}>
          <Pressable style={s.sheet} onPress={() => {}}>
            <Text style={[s.sheetT, al]}>{t('fTitle')}</Text>
            <Text style={[s.lbl, al]}>{t('fCity')}</Text>
            <View style={[s.kinds, rtl && { flexDirection: 'row-reverse' }]}>
              {[{ v: 'all', n: t('fAll') }, ...cities.map((c) => ({ v: c, n: cityName(c, lang) }))].map((c) => {
                const on = draft.city === c.v;
                return (
                  <Pressable key={c.v} onPress={() => setDraft({ ...draft, city: c.v })} style={[s.kind, on && s.kindOn]}>
                    <Text style={[s.kindTxt, on && s.kindTxtOn]}>{c.n}</Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={[s.switchRow, row]}>
              <Text style={[s.kindTxt, { flex: 1 }, al]}>{t('fVerif')}</Text>
              <Switch value={draft.verifOnly} onValueChange={(v) => setDraft({ ...draft, verifOnly: v })} trackColor={{ true: colors.primary }} />
            </View>
            <Text style={[s.lbl, al]}>{t('fSort')}</Text>
            {[{ v: 'verif', l: t('sVerif') }, { v: 'ads', l: t('sAds') }, { v: 'recent', l: t('sRecent') }].map((o) => (
              <Pressable key={o.v} onPress={() => setDraft({ ...draft, sort: o.v })} style={[s.switchRow, row]}>
                <View style={[s.radio, draft.sort === o.v && s.radioOn]} />
                <Text style={[s.kindTxt, { flex: 1 }, al]}>{o.l}</Text>
              </Pressable>
            ))}
            <Pressable style={s.btn} onPress={applyF}><Text style={s.btnTxt}>{t('fShow')}</Text></Pressable>
            <Pressable style={[s.btn, s.btnLight]} onPress={resetF}><Text style={[s.btnTxt, { color: colors.primaryDark }]}>{t('fReset')}</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  cta: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 8 },
  ctaT: { fontSize: 17, fontWeight: '800', color: colors.text },
  ctaName: { fontSize: 17, fontWeight: '800', color: colors.text },
  p: { fontSize: 14, color: colors.text, lineHeight: 21 },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 12, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
  input: { backgroundColor: colors.white, borderRadius: 24, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, paddingVertical: 11, fontSize: 15, color: colors.text },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kind: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: colors.white },
  kindOn: { borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  kindTxt: { fontSize: 13, fontWeight: '700', color: colors.text },
  kindTxtOn: { color: colors.primaryDark },
  row: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 12, alignItems: 'center' },
  thumb: { width: 56, height: 56, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  thumbTxt: { color: '#fff', fontSize: 22, fontWeight: '800' },
  name: { fontSize: 16, fontWeight: '800', color: colors.text },
  badge: { fontSize: 12, fontWeight: '700', color: colors.primary, marginTop: 2 },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40, fontSize: 15 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, padding: 18, gap: 12 },
  sheetT: { fontSize: 18, fontWeight: '800', color: colors.text },
  lbl: { fontSize: 13, color: colors.muted, fontWeight: '700', marginTop: 4 },
  switchRow: { alignItems: 'center', gap: 12, paddingVertical: 6 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border },
  radioOn: { borderColor: colors.primary, backgroundColor: colors.primary },
  btnLight: { backgroundColor: '#EEF5F0' },
});
