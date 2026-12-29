// Liste déroulante avec volet (comme sur le dépôt d'une annonce) : villes, quartiers…
import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from './Ion';
import { colors } from '../theme';
import { Ic } from './Icon';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';

const alignOf = (rtl) => (rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null);

// open / onOpenChange : ouverture pilotée de l'extérieur ; hideTrigger : pas de bouton (ouvert depuis un autre élément)
export default function PickSheet({ value, options, placeholder, title, onPick, rtl, ar, extra, open: openProp, onOpenChange, hideTrigger }) {
  const bottomInset = useSafeAreaInsets().bottom; // Android/iPhone : au-dessus des boutons du téléphone
  const [openInt, setOpenInt] = useState(false);
  const open = openProp !== undefined ? openProp : openInt;
  const setOpen = (v) => { if (onOpenChange) onOpenChange(v); if (openProp === undefined) setOpenInt(v); };
  const cur = options.find((o) => o.v === value);
  const al = alignOf(rtl);
  const hasIcons = options.some((o) => o.I);
  const hasImg = options.some((o) => o.img);
  return (
    <>
      {!hideTrigger && <Pressable onPress={() => setOpen(true)} style={[s.pickBtn, value && s.pickBtnOn]}>
        <Text style={[s.pickTxt, !value && { color: colors.muted }, al]} numberOfLines={1}>
          {cur ? (ar ? cur.ar : cur.fr) : placeholder}
        </Text>
        <Text style={s.pickArrow}>▾</Text>
      </Pressable>}
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.sheetBg} onPress={() => setOpen(false)} />
        <View style={[s.sheet, { paddingBottom: 16 + bottomInset }]}>
          <View style={[s.sheetHead, rtl && { flexDirection: 'row-reverse' }]}>
            <Text style={[s.sheetTitle, al, { flex: 1 }]}>{title}</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={12} accessibilityRole="button" accessibilityLabel={ar ? 'إغلاق' : 'Fermer'} style={s.sheetX}>
              <Text style={s.sheetXTxt}>✕</Text>
            </Pressable>
          </View>
          <ScrollView>
            {options.map((o) => {
              const on = o.v === value;
              return (
                <Pressable key={o.v} onPress={() => { onPick(o.v); setOpen(false); }} style={[s.sheetRow, rtl && { flexDirection: 'row-reverse' }, on && s.sheetRowOn]}>
                  {hasImg && !!o.img && <Image source={o.img} style={s.hiImg} resizeMode="contain" />}
                  {hasIcons && !o.img && (
                    // Icône colorée de la catégorie (comme sur l'accueil) pour reconnaître chaque choix d'un coup d'œil
                    <View style={[s.icWrap, { backgroundColor: (o.c || colors.primary) + '1A' }]}>
                      <Ic as={o.I || LayoutGrid} size={20} color={o.c || colors.primary} />
                    </View>
                  )}
                  <Text style={[s.sheetTxt, on && { color: colors.primary, fontWeight: '800' }, al]}>{ar ? o.ar : o.fr}</Text>
                  {on && <Ionicons name="checkmark" size={20} color={colors.primary} />}
                </Pressable>
              );
            })}
            {extra}
          </ScrollView>
          <Pressable onPress={() => setOpen(false)} style={s.sheetClose}>
            <Text style={s.sheetCloseTxt}>{ar ? 'إغلاق' : 'Fermer'}</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  pickBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.primary, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 14 },
  pickBtnOn: { borderColor: colors.primary },
  pickTxt: { fontSize: 16, color: colors.text, fontWeight: '600', flex: 1 },
  pickArrow: { fontSize: 16, color: colors.primary, marginLeft: 8 },
  sheetBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, maxHeight: '70%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  sheetX: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: '#EEF5F0' },
  sheetXTxt: { fontSize: 16, color: colors.primaryDark, fontWeight: '700' },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  sheetRowOn: { backgroundColor: colors.primary + '12' },
  hiImg: { width: 44, height: 44, marginHorizontal: 6 },
  icWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginHorizontal: 10 },
  sheetTxt: { fontSize: 16, color: colors.text, flex: 1 },
  sheetClose: { marginTop: 12, backgroundColor: '#EEF5F0', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  sheetCloseTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 16 },
});
