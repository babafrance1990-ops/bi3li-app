// Rangée de catégories qui défile (comme sur l'accueil du site).
// grid : deux lignes qui défilent horizontalement + bouton « Toutes les catégories » (accueil).
import { useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES } from '../categories';
import { GROUPS, groupOf, groupById } from '../catGroups';
import { useLang } from '../i18n';
import { colors } from '../theme';
import { ChevronLeft, ChevronRight, LayoutGrid, Store, X } from 'lucide-react-native';
import { Ic } from './Icon';
import { GroupArt } from './Art';
import { PHOTO_GROUPS } from '../catPhotos';

// onShops (facultatif) : tuile « Boutiques » qui ouvre la liste des boutiques (ce n'est pas une catégorie)
// Clé de la photo : « الكل » (id null) et « المتاجر » ont aussi leur photo
const phKey = (id) => (id == null ? 'all' : id === '__shops' ? 'shops' : id);

// big : grandes photos (onglet Recherche, pour reconnaître les catégories d'un coup d'œil)
export default function CategoryBar({ value, onChange, grid = false, onShops, big = false }) {
  const PH = big ? 52 : 36;
  const bottomInset = useSafeAreaInsets().bottom; // Android/iPhone : au-dessus des boutons du téléphone
  const { lang, t, rtl } = useLang();
  const [all, setAll] = useState(false);
  // Position de défilement de la grille, pour la barre qui montre qu'il y a d'autres catégories
  const [bar, setBar] = useState({ view: 0, content: 0, x: 0, track: 0 });
  const thumbW = bar.content > 0 ? Math.max(30, bar.track * Math.min(1, bar.view / bar.content)) : 0;
  const room = Math.max(1, bar.track - thumbW);
  const max = Math.max(1, bar.content - bar.view);
  const prog = Math.min(1, Math.max(0, bar.x / max));
  // Liste inversée en arabe : on part de la droite
  const thumbLeft = rtl ? (1 - prog) * room : prog * room;
  const shopItem = { id: '__shops', fr: 'Boutiques', ar: 'المتاجر', icon: '🏬', I: Store, c: colors.primary };
  // La tuile « Boutiques » se place juste avant « Animaux »
  // 10 grandes catégories (voir src/catGroups.js) ; la tuile « Boutiques » se place juste avant « Animaux »
  const iAnim = GROUPS.findIndex((c) => c.id === 'anim');
  const cats = onShops && iAnim >= 0 ? [...GROUPS.slice(0, iAnim), shopItem, ...GROUPS.slice(iAnim)] : [...GROUPS, ...(onShops ? [shopItem] : [])];
  // Grande catégorie sélectionnée (la valeur peut être une catégorie d'origine : 'phone', 'menager'…)
  const selG = value ? (groupById(value) || groupOf(value)) : null;
  const items = [{ id: null, fr: t('all'), ar: t('all'), icon: '🗂️', I: LayoutGrid, c: colors.primary }, ...cats];

  const pick = (id) => { if (id === '__more') { setAll(true); return; } if (id === '__shops') { setAll(false); onShops(); return; } onChange(id); setAll(false); };
  // Puce « كل الفئات › » : même forme que les autres catégories, alignée dans la grille
  const moreChip = (extra) => (
    <Pressable key="__more" onPress={() => setAll(true)} style={[s.chip, s.moreChip, extra]}>
      <Text style={s.moreTxt} numberOfLines={1}>{lang === 'ar' ? 'كل الفئات' : 'Toutes'}</Text>
      <Ic as={rtl ? ChevronLeft : ChevronRight} size={17} color={colors.primary} />
    </Pressable>
  );
  const chip = (item, extra) => {
    if (item.id === '__more') return moreChip(extra);
    const on = value === item.id || (!!selG && selG.id === item.id);
    return (
      <Pressable key={String(item.id)} onPress={() => pick(item.id)} style={[s.chip, big && { borderRadius: 32, gap: 9 }, extra, on && { backgroundColor: item.c, borderColor: item.c }]}>
        {PHOTO_GROUPS[phKey(item.id)] ? <GroupArt group={phKey(item.id)} size={PH} round /> : (
          // Même rond de 36 px que les photos : toutes les puces ont la même hauteur
          <View style={[s.icRound, { width: PH, height: PH, borderRadius: PH / 2, backgroundColor: on ? 'rgba(255,255,255,0.18)' : item.c + '14' }]}><Ic as={item.I} size={20} color={on ? '#fff' : item.c} /></View>
        )}
        <Text style={[s.label, big && { fontSize: 15 }, on && { color: '#fff' }]} numberOfLines={1}>{item[lang]}</Text>
      </Pressable>
    );
  };

  if (!grid) {
    return (
      <FlatList
        horizontal
        inverted={rtl}
        data={items}
        keyExtractor={(c) => String(c.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 8, paddingVertical: 10 }}
        renderItem={({ item }) => chip(item, { marginHorizontal: 4 })}
      />
    );
  }

  // Deux catégories par colonne : la grille défile horizontalement, ligne 1 et ligne 2
  const columns = [];
  for (let i = 0; i < items.length; i += 2) columns.push(items.slice(i, i + 2));
  // Nombre impair : « كل الفئات » prend la place vide sous la dernière catégorie ; sinon, colonne à part de la hauteur des deux lignes
  const moreInGrid = columns.length > 0 && columns[columns.length - 1].length === 1;
  if (moreInGrid) columns[columns.length - 1].push({ id: '__more' });

  return (
    <View style={s.frame}>
      <FlatList
        horizontal
        inverted={rtl}
        data={columns}
        keyExtractor={(col) => String(col[0].id)}
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => setBar((b) => ({ ...b, x: e.nativeEvent.contentOffset.x }))}
        scrollEventThrottle={16}
        onLayout={(e) => setBar((b) => ({ ...b, view: e.nativeEvent.layout.width }))}
        onContentSizeChange={(w) => setBar((b) => ({ ...b, content: w }))}
        contentContainerStyle={{ paddingHorizontal: 8, paddingVertical: 6 }}
        renderItem={({ item: col }) => (
          // Les 2 puces d'une colonne ont la même largeur (celle de la plus longue)
          <View style={[s.column, { alignItems: 'stretch' }]}>
            {col.map((c) => chip(c, { marginVertical: 3, justifyContent: 'center' }))}
          </View>
        )}
        ListFooterComponentStyle={{ alignSelf: 'stretch' }}
        ListFooterComponent={moreInGrid ? null : (
          <View style={[s.column, { flex: 1, alignItems: 'stretch' }]}>
            {moreChip({ flex: 1, marginVertical: 3, justifyContent: 'center' })}
          </View>
        )}
      />

      {/* Barre sous la grille : la partie claire montre ce qui est visible, le reste se trouve en glissant */}
      <View style={s.track} onLayout={(e) => setBar((b) => ({ ...b, track: e.nativeEvent.layout.width }))}>
        {bar.content > bar.view && bar.track > 0 && (
          <View style={[s.thumb, { width: thumbW, left: thumbLeft }]} />
        )}
      </View>

      {/* Grande catégorie qui en regroupe plusieurs : 2e rangée pour préciser (ex. هواتف | إلكترونيات) */}
      {!!selG && selG.cats.length > 1 && (
        <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', flexWrap: 'wrap', paddingHorizontal: 10, paddingTop: 8, gap: 6 }}>
          {[{ id: selG.id, fr: 'Tout', ar: 'الكل' }, ...selG.cats.map((id) => CATEGORIES.find((c) => c.id === id)).filter(Boolean)].map((c) => {
            const on = value === c.id;
            return (
              <Pressable key={c.id} onPress={() => onChange(c.id)} style={[s.sub, on && { backgroundColor: selG.c, borderColor: selG.c }]}>
                <Text style={[s.subTxt, on && { color: '#fff' }]}>{c[lang]}</Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <Modal visible={all} animationType="slide" transparent onRequestClose={() => setAll(false)}>
        <Pressable style={s.backdrop} onPress={() => setAll(false)} />
        <View style={[s.sheet, { paddingBottom: 16 + bottomInset }]}>
          <View style={s.sheetHead}>
            <Text style={s.sheetTitle}>{lang === 'ar' ? 'كل الفئات' : 'Toutes les catégories'}</Text>
            <Pressable onPress={() => setAll(false)} hitSlop={10}><Ic as={X} size={22} color={colors.muted} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={s.wrap}>
            {items.map((c) => {
              const on = value === c.id || (!!selG && selG.id === c.id);
              return (
                <Pressable key={String(c.id)} onPress={() => pick(c.id)} style={[s.tile, on && { backgroundColor: c.c, borderColor: c.c }]}>
                  {PHOTO_GROUPS[phKey(c.id)] ? <GroupArt group={phKey(c.id)} size={44} /> : <Ic as={c.I} size={26} color={on ? '#fff' : c.c} />}
                  <Text style={[s.tileTxt, on && { color: '#fff' }]} numberOfLines={2}>{c[lang]}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  frame: { marginHorizontal: 8, marginTop: 8, backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border, paddingBottom: 8, overflow: 'hidden' },
  sub: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.bg },
  subTxt: { fontSize: 13, fontWeight: '700', color: colors.text },
  track: { height: 4, marginHorizontal: 16, marginTop: 2, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
  thumb: { position: 'absolute', top: 0, bottom: 0, borderRadius: 2, backgroundColor: colors.primary },
  icRound: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 6, paddingVertical: 4, paddingEnd: 12, borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, maxWidth: 200 },
  column: { marginHorizontal: 3, justifyContent: 'flex-start' }, // largeur selon le nom le plus long de la colonne
  icon: { fontSize: 16 },
  label: { fontSize: 13.5, fontWeight: '600', color: colors.text, flexShrink: 1 },
  more: { justifyContent: 'center', alignItems: 'center', marginHorizontal: 6, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.white },
  moreChip: { borderColor: colors.primary, justifyContent: 'center', gap: 2 },
  moreTxt: { fontSize: 13.5, fontWeight: '700', color: colors.primary },
  moreArrow: { fontSize: 18, fontWeight: '700', color: colors.primary },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, maxHeight: '75%' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  close: { fontSize: 18, color: colors.muted },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 24 },
  tile: { width: '31%', minHeight: 92, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 6, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  tileTxt: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
});
