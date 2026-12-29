// Rangée de catégories qui défile (comme sur l'accueil du site).
// grid : deux lignes qui défilent horizontalement + bouton « Toutes les catégories » (accueil).
import { useEffect, useRef, useState } from 'react';
import { Animated, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CATEGORIES } from '../categories';
import { GROUPS, groupOf, groupById } from '../catGroups';
import { useLang } from '../i18n';
import { colors } from '../theme';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Store from 'lucide-react-native/icons/store';
import X from 'lucide-react-native/icons/x';
import { Ic } from './Icon';
import { GroupArt, KindArt, SubArt } from './Art';
import { subsOf } from '../subcategories';
import { KIND_L } from '../kindArt';
// Trait vert sous une rangée qui défile : la partie claire montre ce qui est visible
function ScrollTrack({ st, rtl, onTrack }) {
  const thumbW = st.content > 0 ? Math.max(30, st.track * Math.min(1, st.view / st.content)) : 0;
  const room = Math.max(1, st.track - thumbW);
  const max = Math.max(1, st.content - st.view);
  const prog = Math.min(1, Math.max(0, st.x / max));
  const thumbLeft = rtl ? (1 - prog) * room : prog * room;
  return (
    <View style={s.subTrack} onLayout={(e) => onTrack(e.nativeEvent.layout.width)}>
      {st.content > st.view && st.track > 0 && <View style={[s.thumb, { width: thumbW, left: thumbLeft }]} />}
    </View>
  );
}

// Types de biens par transaction : mêmes listes que le formulaire d'annonce
const IMMO_KINDS = {
  sale: ['house', 'villa', 'duplex', 'land', 'apt', 'building', 'shop', 'farm'],
  rent: ['apt', 'house', 'villa', 'duplex', 'room', 'shop', 'office', 'warehouse', 'land'],
};
import { PHOTO_GROUPS } from '../catPhotos';

// onShops (facultatif) : tuile « Boutiques » qui ouvre la liste des boutiques (ce n'est pas une catégorie)
// Clé de la photo : « الكل » (id null) et « المتاجر » ont aussi leur photo
const phKey = (id) => (id == null ? 'all' : id === '__shops' ? 'shops' : id);

// big : grandes photos (onglet Recherche, pour reconnaître les catégories d'un coup d'œil)
// sub / onSub (facultatifs) : sous-catégorie choisie, et rangée des sous-catégories de la catégorie choisie (ex. téléphone)
// deal / kind / onImmo (facultatifs) : immobilier — transaction (vente, location) puis type de bien
export default function CategoryBar({ value, onChange, grid = false, oneRow = false, onShops, big = false, sub = null, onSub, deal = null, kind = null, onImmo }) {
  // oneRow : une seule rangée compacte (accueil), pour montrer plus d'annonces au premier écran
  const PH = big ? 52 : oneRow ? 40 : 44;
  const bottomInset = useSafeAreaInsets().bottom; // Android/iPhone : au-dessus des boutons du téléphone
  const { lang, t, rtl } = useLang();
  const [all, setAll] = useState(false);
  // Position de défilement de la grille, pour la barre qui montre qu'il y a d'autres catégories
  const [bar, setBar] = useState({ view: 0, content: 0, x: 0, track: 0 });
  // Même principe pour la rangée des sous-catégories (ou des types de bien)
  const [sb, setSb] = useState({ view: 0, content: 0, x: 0, track: 0 });
  const subScroll = {
    onScroll: (e) => setSb((b) => ({ ...b, x: e.nativeEvent.contentOffset.x })),
    scrollEventThrottle: 16,
    onLayout: (e) => setSb((b) => ({ ...b, view: e.nativeEvent.layout.width })),
    onContentSizeChange: (w) => setSb((b) => ({ ...b, content: w })),
  };
  const thumbW = bar.content > 0 ? Math.max(30, bar.track * Math.min(1, bar.view / bar.content)) : 0;
  const room = Math.max(1, bar.track - thumbW);
  const max = Math.max(1, bar.content - bar.view);
  const prog = Math.min(1, Math.max(0, bar.x / max));
  // Liste inversée en arabe : on part de la droite
  const thumbLeft = rtl ? (1 - prog) * room : prog * room;
  // Trait de défilement piloté sans redessiner l'écran à chaque mouvement
  const thumbX = useRef(new Animated.Value(0)).current;
  const lastBX = useRef(0);
  const geoB = useRef({}); geoB.current = { room, rtl, view: bar.view, content: bar.content, max };
  const placeB = (x) => { const g = geoB.current; const p = Math.min(1, Math.max(0, x / g.max)); thumbX.setValue(g.rtl ? (1 - p) * g.room : p * g.room); };
  useEffect(() => { placeB(lastBX.current); }, [bar.view, bar.content, bar.track, rtl]);
  const shopItem = { id: '__shops', fr: 'Boutiques', ar: 'المتاجر', icon: '🏬', I: Store, c: colors.primary };
  // La tuile « Boutiques » se place juste avant « Animaux »
  // 10 grandes catégories (voir src/catGroups.js) ; la tuile « Boutiques » se place juste avant « Animaux »
  const iAnim = GROUPS.findIndex((c) => c.id === 'anim');
  const cats = onShops && iAnim >= 0 ? [...GROUPS.slice(0, iAnim), shopItem, ...GROUPS.slice(iAnim)] : [...GROUPS, ...(onShops ? [shopItem] : [])];
  // Grande catégorie sélectionnée (la valeur peut être une catégorie d'origine : 'phone', 'menager'…)
  const selG = value ? (groupById(value) || groupOf(value)) : null;
  // Catégorie choisie (pas une grande catégorie) qui a des sous-catégories
  // Catégorie seule (une grande catégorie qui n'en a qu'une, comme Véhicules, ou la catégorie elle-même)
  const g0 = value ? groupById(value) : null;
  const single = !value ? null : g0 ? (g0.cats.length === 1 ? g0.cats[0] : null) : value;
  const subCat = single && single !== 'immo' && subsOf(single).length > 0 ? single : null;
  const immoOn = single === 'immo' && !!onImmo;
  const subColor = (single && groupOf(single)?.c) || colors.primary;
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
        <Text style={[s.label, big && { fontSize: 15 }, oneRow && { fontSize: 14 }, on && { color: '#fff' }]} numberOfLines={1}>{item[lang]}</Text>
      </Pressable>
    );
  };

  if (!grid) {
    return (
      <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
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
  const perCol = oneRow ? 1 : 2;
  for (let i = 0; i < items.length; i += perCol) columns.push(items.slice(i, i + perCol));
  // Nombre impair : « كل الفئات » prend la place vide sous la dernière catégorie ; sinon, colonne à part de la hauteur des deux lignes
  const moreInGrid = perCol === 2 && columns.length > 0 && columns[columns.length - 1].length === 1;
  if (moreInGrid) columns[columns.length - 1].push({ id: '__more' });

  return (
    <View style={s.frame}>
      <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
        horizontal
        inverted={rtl}
        data={columns}
        keyExtractor={(col) => String(col[0].id)}
        showsHorizontalScrollIndicator={false}
        onScroll={(e) => { lastBX.current = e.nativeEvent.contentOffset.x; placeB(lastBX.current); }}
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
          <Animated.View style={[s.thumb, { width: thumbW, transform: [{ translateX: thumbX }] }]} />
        )}
      </View>

      {/* Grande catégorie qui en regroupe plusieurs : 2e rangée pour préciser (ex. هواتف | إلكترونيات) */}
      {/* Trois niveaux affichés (ex. téléphone → smartphone…) : on masque la rangée des grandes catégories */}
      {!!selG && selG.cats.length > 1 && !subCat && (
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

      {/* Immobilier : d'abord la transaction (tout, vente, location), puis le type de bien */}
      {immoOn && (
        <>
          {/* Transaction choisie : cette rangée disparaît, comme les autres niveaux (on revient en touchant « عقارات ») */}
          {!deal && (
          <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', flexWrap: 'wrap', paddingHorizontal: 10, paddingTop: 8, gap: 6 }}>
            {[null, 'sale', 'rent'].map((d) => {
              const on = (deal || null) === d;
              const label = d === null ? (lang === 'ar' ? 'الكل' : 'Tout') : lang === 'ar' ? (d === 'rent' ? 'إيجار' : 'بيع') : (d === 'rent' ? 'Location' : 'Vente');
              return (
                <Pressable key={String(d)} onPress={() => onImmo({ deal: d, kind: null })} style={[s.sub, on && { backgroundColor: subColor, borderColor: subColor }]}>
                  <Text style={[s.subTxt, on && { color: '#fff' }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          )}
          {!!deal && (
            <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8} horizontal inverted={rtl} showsHorizontalScrollIndicator={false}
              {...subScroll}
              data={[null, ...IMMO_KINDS[deal]]}
              keyExtractor={(k) => String(k)}
              contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 8, paddingBottom: 4 }}
              ItemSeparatorComponent={() => <View style={{ width: 8 }} />}
              renderItem={({ item: k }) => {
                const on = (kind || null) === k;
                return (
                  <Pressable onPress={() => onImmo({ deal, kind: k })} style={[s.subCard, on && { borderColor: subColor, backgroundColor: subColor + '14' }]}>
                    {k ? <KindArt kind={k} size={44} /> : (
                      <View style={[s.icRound, { width: 44, height: 44, borderRadius: 22, backgroundColor: subColor + '14' }]}><Ic as={LayoutGrid} size={20} color={subColor} /></View>
                    )}
                    <Text style={[s.subCardTxt, on && { color: subColor }]} numberOfLines={2}>{k ? KIND_L[k]?.[lang === 'ar' ? 1 : 0] : (lang === 'ar' ? 'الكل' : 'Tout')}</Text>
                  </Pressable>
                );
              }}
            />
          )}
        </>
      )}

      {/* Catégorie qui a des sous-catégories (ex. téléphone) : rangée horizontale d'images, comme la recherche */}
      {!!subCat && !!onSub && (
        // FlatList inversée en arabe (comme la rangée du haut) : elle part du bon côté et on voit tout le début
        <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8} horizontal inverted={rtl} showsHorizontalScrollIndicator={false}
          {...subScroll}
          data={[{ id: null, fr: 'Tout', ar: 'الكل' }, ...subsOf(subCat)]}
          keyExtractor={(x) => String(x.id)}
          contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 8, paddingBottom: 4 }}
          ItemSeparatorComponent={() => <View style={{ width: 8 }} />}
          renderItem={({ item: x }) => {
            const on = (sub || null) === x.id;
            return (
              <Pressable onPress={() => onSub(x.id)} style={[s.subCard, on && { borderColor: subColor, backgroundColor: subColor + '14' }]}>
                {x.id ? <SubArt cat={subCat} sub={x.id} size={44} /> : (
                  <View style={[s.icRound, { width: 44, height: 44, borderRadius: 22, backgroundColor: subColor + '14' }]}><Ic as={LayoutGrid} size={20} color={subColor} /></View>
                )}
                <Text style={[s.subCardTxt, on && { color: subColor }]} numberOfLines={2}>{x[lang]}</Text>
              </Pressable>
            );
          }}
        />
      )}

      {((!!subCat && !!onSub) || (immoOn && !!deal)) && (
        <ScrollTrack st={sb} rtl={rtl} onTrack={(w) => setSb((b) => ({ ...b, track: w }))} />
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
  subCard: { width: 100, alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  subCardTxt: { fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'center' },
  subTxt: { fontSize: 13, fontWeight: '700', color: colors.text },
  track: { height: 4, marginHorizontal: 16, marginTop: 2, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
  subTrack: { height: 4, marginHorizontal: 16, marginTop: 8, marginBottom: 4, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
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
