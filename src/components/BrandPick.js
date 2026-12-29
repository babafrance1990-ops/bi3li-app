// Marque de voiture en une ligne : logo + nom ; l'écran de choix montre les 6 premières, le reste derrière « Voir plus »
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Tag from 'lucide-react-native/icons/tag';
import { Ionicons } from './Ion';
import { BRAND_HEX, BRAND_IMG, BRAND_LOGO } from '../brandLogos';
import { colors } from '../theme';

const FIRST = 6;   // marques visibles avant « Voir plus »

// items : [{ id, label }] ; id '__other' = « Autre » (saisie libre)
function Logo({ id, img, size = 28 }) {
  if (img) return <Image source={img} style={{ width: size, height: size }} resizeMode="contain" />;
  if (BRAND_IMG[id]) return <Image source={BRAND_IMG[id]} style={{ width: size, height: size }} resizeMode="contain" />;
  if (BRAND_LOGO[id]) {
    const c = BRAND_HEX[id] || colors.muted;
    return <SvgXml width={size - 2} height={size - 2} xml={'<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="' + c + '" d="' + BRAND_LOGO[id] + '"/></svg>'} />;
  }
  return <Tag size={size - 8} color={colors.muted} />;
}

export default function BrandPick({ value, items, onPick, rtl, ar, label, placeholder }) {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const bottomInset = useSafeAreaInsets().bottom;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const al = rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null;
  const cur = items.find((it) => it.id === value);
  const shown = more ? items : items.slice(0, FIRST);
  const pick = (id) => { setOpen(false); setMore(false); onPick(id); };
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={[s.btn, row, value && s.btnOn]}>
        {cur ? <View style={s.dot}><Logo id={cur.id} img={cur.img} /></View> : null}
        <Text style={[s.txt, !cur && { color: colors.muted }, al]} numberOfLines={1}>{cur ? cur.label : placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.primary} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.bg} onPress={() => setOpen(false)} />
        <View style={[s.sheet, { paddingBottom: 16 + bottomInset }]}>
          <View style={[s.head, row]}>
            <Text style={[s.title, al]}>{label}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={10}><Text style={s.close}>✕</Text></Pressable>
          </View>
          <ScrollView>
            <View style={[s.grid, row]}>
              {shown.map((it) => {
                const on = it.id === value;
                const big = !!(it.img || BRAND_IMG[it.id] || BRAND_LOGO[it.id]);
                return (
                  <Pressable key={it.id} onPress={() => pick(it.id)} style={[s.tile, on && s.tileOn]}>
                    <View style={[s.dot, big && s.dotBig]}><Logo id={it.id} img={it.img} size={big ? 54 : 28} /></View>
                    <Text style={[s.name, on && { color: colors.primary, fontWeight: '800' }]} numberOfLines={1}>{it.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {items.length > FIRST && (
              <Pressable onPress={() => setMore(!more)} style={s.more}>
                <Text style={s.moreTxt}>{more ? (ar ? 'عرض أقل' : 'Voir moins') : (ar ? `عرض المزيد (${items.length - FIRST})` : `Voir plus (${items.length - FIRST})`)}</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  btn: { alignItems: 'center', gap: 10, height: 60, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 14, paddingHorizontal: 12, backgroundColor: colors.white },
  btnOn: { borderColor: colors.primary },
  dot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  dotBig: { width: 66, height: 66, borderRadius: 33 },
  txt: { flex: 1, fontSize: 16, color: colors.text, fontWeight: '700' },
  bg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, maxHeight: '80%' },
  head: { alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontSize: 17, fontWeight: '800', color: colors.text, flex: 1 },
  close: { fontSize: 18, color: colors.muted, paddingHorizontal: 4 },
  grid: { flexWrap: 'wrap', gap: 8 },
  tile: { width: '31.5%', alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  tileOn: { borderColor: colors.primary, borderWidth: 1.5, backgroundColor: '#EEF5F0' },
  name: { fontSize: 13, color: colors.text, fontWeight: '600' },
  more: { marginTop: 12, paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', backgroundColor: '#EEF5F0' },
  moreTxt: { color: colors.primary, fontWeight: '700', fontSize: 15 },
});
