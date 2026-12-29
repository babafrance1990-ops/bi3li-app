// Grille de marques : logo et nom dans chaque case (filtres et dépôt d'annonce)
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Tag from 'lucide-react-native/icons/tag';
import { BRAND_HEX, BRAND_IMG, BRAND_LOGO } from '../brandLogos';
import { colors } from '../theme';
import { useLang } from '../i18n';

const PER_ROW = 4;   // 4 cases par ligne
const ROWS = 2;      // 2 lignes visibles, le reste sous « Voir plus »

// items : [{ id, label }] ; allLabel : ajoute une case « Toutes » (filtres) ; Fallback : icône si pas de logo
export default function BrandGrid({ value, onPick, items, allLabel, rtl, Fallback = Tag }) {
  const { lang } = useLang();
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const list = allLabel ? [{ id: '', label: allLabel }, ...items] : items;
  const max = PER_ROW * ROWS;
  // Une marque choisie cachée reste visible : la grille s'ouvre automatiquement
  const hiddenPick = list.findIndex((it) => it.id === (value || '')) >= max;
  const [open, setOpen] = useState(hiddenPick);
  const shown = open ? list : list.slice(0, max);
  const more = list.length > max;
  return (
    <View>
    <View style={[s.grid, row]}>
      {shown.map((it) => {
        const on = (value || '') === it.id;
        const c = BRAND_HEX[it.id] || colors.muted;
        return (
          <Pressable key={it.id || 'all'} onPress={() => onPick(it.id)} style={[s.tile, on && s.tileOn]}>
            <View style={s.dot}>
              {!it.id ? <LayoutGrid size={20} color={colors.primary} />
                : BRAND_IMG[it.id] ? <Image source={BRAND_IMG[it.id]} style={{ width: 28, height: 28 }} resizeMode="contain" />
                : BRAND_LOGO[it.id] ? <SvgXml width={26} height={26} xml={'<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="' + c + '" d="' + BRAND_LOGO[it.id] + '"/></svg>'} />
                : <Fallback size={20} color={colors.muted} />}
            </View>
            <Text style={[s.name, on && { color: colors.primary, fontWeight: '800' }]} numberOfLines={1}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
    {more && (
      <Pressable onPress={() => setOpen(!open)} style={s.more}>
        <Text style={s.moreTxt}>{open ? (lang === 'ar' ? 'عرض أقل' : 'Voir moins') : (lang === 'ar' ? 'عرض المزيد' : 'Voir plus')}</Text>
      </Pressable>
    )}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { flexWrap: 'wrap', gap: 8 },
  tile: { width: '23%', alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white },
  tileOn: { borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  dot: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border },
  name: { fontSize: 11.5, color: colors.text, fontWeight: '600' },
  more: { marginTop: 8, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', backgroundColor: '#EEF5F0' },
  moreTxt: { color: colors.primary, fontWeight: '700', fontSize: 14 },
});
