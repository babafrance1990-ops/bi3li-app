// Mode texte façon TikTok : polices, couleurs, alignement, fond, taille et bouton Terminé. Partagé par le diaporama et la vidéo.
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AlignCenter from 'lucide-react-native/icons/align-center';
import AlignLeft from 'lucide-react-native/icons/align-left';
import AlignRight from 'lucide-react-native/icons/align-right';
import Minus from 'lucide-react-native/icons/minus';
import Plus from 'lucide-react-native/icons/plus';
import Square from 'lucide-react-native/icons/square';
import X from 'lucide-react-native/icons/x';

export const TEXT_FONTS = [
  { key: 'classic', label: 'Classic' },
  { key: 'elegant', label: 'Élégant' },
  { key: 'neon', label: 'Néon' },
  { key: 'retro', label: 'Rétro' },
  { key: 'bold', label: 'Gras' },
];
export const TEXT_COLORS = ['#ffffff', '#000000', '#e11d48', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#a16207', '#94a3b8'];

// Hauteur approximative de la barre d'outils du texte (pour que le champ reste au-dessus)
export const TEXT_BAR_H = 180;

// Style d'un texte selon la police choisie
export function textStyleOf(font = 'classic', size = 20, color = '#ffffff', align = 'center', bg = false) {
  const hasBg = !!bg;
  const bgColor = typeof bg === 'string' ? bg : 'rgba(0,0,0,0.55)';
  const base = {
    fontSize: size, color, textAlign: align, fontWeight: '800',
    paddingHorizontal: hasBg ? 10 : 0, paddingVertical: hasBg ? 4 : 0, borderRadius: hasBg ? 8 : 0,
    backgroundColor: hasBg ? bgColor : 'transparent',
    textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4, textShadowOffset: { width: 0, height: 0 },
  };
  if (font === 'elegant') return { ...base, fontWeight: '400', fontStyle: 'italic', fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' };
  if (font === 'neon') return { ...base, textShadowColor: color, textShadowRadius: 14 };
  if (font === 'retro') return { ...base, fontWeight: '900', fontFamily: Platform.OS === 'ios' ? 'Courier-Bold' : 'monospace', textShadowColor: '#f59e0b', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 };
  if (font === 'bold') return { ...base, fontWeight: '900', letterSpacing: 1 };
  return base;
}

// Hauteur du clavier (0 quand il est fermé)
export function useKeyboardHeight() {
  const [h, setH] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setH(e.endCoordinates.height));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setH(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return h;
}

// Barre d'outils du texte, au-dessus du clavier, et bouton Terminé en haut à droite
export function TextModeBar({ ar, top, kb, inputRef, font, onFont, color, onColor, align, onAlign, bg, onBg, size, onSize, onDone }) {
  const nextAlign = { left: 'center', center: 'right', right: 'left' };
  // Un appui sur un outil ne doit pas fermer le clavier : on redonne le focus au champ
  function keep(fn, v) {
    fn(v);
    const r = inputRef && inputRef.current;
    if (r) setTimeout(() => r.focus(), 0);
  }
  const AlignIcon = align === 'left' ? AlignLeft : align === 'right' ? AlignRight : AlignCenter;
  const [pickBg, setPickBg] = useState(false); // la rangée montre les couleurs de fond au lieu des couleurs du texte
  return (
    <>
      <Pressable style={[s.done, { top }]} onPress={onDone} hitSlop={8}>
        <Text style={s.doneTxt}>{ar ? 'إنهاء' : 'Terminé'}</Text>
      </Pressable>
      <View style={[s.bar, { bottom: kb, paddingBottom: kb ? 8 : 30 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={s.row}>
          {TEXT_FONTS.map((f) => (
            <Pressable key={f.key} onPress={() => keep(onFont, f.key)} style={[s.font, font === f.key && s.fontOn]}>
              <Text style={[textStyleOf(f.key, 16, '#ffffff'), { textShadowRadius: 0 }]}>{f.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        {pickBg ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={s.row}>
            <Pressable onPress={() => keep(onBg, false)} style={[s.sw, s.none, !bg && s.swOn]} accessibilityLabel={ar ? 'بدون خلفية' : 'Sans fond'}>
              <X size={14} color="#fff" />
            </Pressable>
            {TEXT_COLORS.map((c) => (
              <Pressable key={c} onPress={() => keep(onBg, c)} style={[s.sw, { backgroundColor: c }, bg === c && s.swOn]} accessibilityLabel={c} />
            ))}
          </ScrollView>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={s.row}>
            {TEXT_COLORS.map((c) => (
              <Pressable key={c} onPress={() => keep(onColor, c)} style={[s.sw, { backgroundColor: c }, color === c && s.swOn]} accessibilityLabel={c} />
            ))}
          </ScrollView>
        )}
        <View style={s.tools}>
          <Pressable style={s.tool} onPress={() => keep(onAlign, nextAlign[align] || 'center')} accessibilityLabel={ar ? 'محاذاة' : 'Alignement'}>
            <AlignIcon size={22} color="#fff" />
          </Pressable>
          <Pressable style={[s.tool, (pickBg || !!bg) && s.toolOn]} onPress={() => setPickBg((v) => !v)} accessibilityLabel={ar ? 'خلفية' : 'Fond'}>
            <Square size={22} color="#fff" fill={bg ? (typeof bg === 'string' ? bg : '#fff') : 'transparent'} />
          </Pressable>
          <Pressable style={s.tool} onPress={() => keep(onSize, Math.max(0.6, +(size - 0.2).toFixed(1)))} accessibilityLabel={ar ? 'تصغير' : 'Plus petit'}>
            <Minus size={22} color="#fff" />
          </Pressable>
          <Pressable style={s.tool} onPress={() => keep(onSize, Math.min(3, +(size + 0.2).toFixed(1)))} accessibilityLabel={ar ? 'تكبير' : 'Plus grand'}>
            <Plus size={22} color="#fff" />
          </Pressable>
        </View>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  done: { position: 'absolute', right: 14, zIndex: 30, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9 },
  doneTxt: { color: '#111', fontWeight: '800', fontSize: 15 },
  bar: { position: 'absolute', left: 0, right: 0, backgroundColor: 'rgba(15,15,15,0.92)', paddingTop: 12, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  font: { paddingHorizontal: 14, height: 38, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', justifyContent: 'center' },
  fontOn: { backgroundColor: '#fff', borderColor: '#fff' },
  sw: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  none: { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.4)' },
  swOn: { borderColor: '#fff', transform: [{ scale: 1.15 }] },
  tools: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 14 },
  tool: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  toolOn: { backgroundColor: 'rgba(255,255,255,0.4)' },
});
