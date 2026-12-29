// Éléments posés sur une vidéo ou un diaporama, partagés entre l'éditeur vidéo et le diaporama :
// images (autocollants) glissables et redimensionnables, et tracés au doigt (dessin).
import { useRef } from 'react';
import { Alert, PanResponder, Pressable, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Path } from 'react-native-svg';
import X from 'lucide-react-native/icons/x';
import { preparePhoto } from './photos';
import { api, mediaUrl } from './api';

// Image posée : glissable, sélectionnable (croix pour la retirer, poignée pour la taille)
export function StickerView({ st, box, selected, onSelect, onMove, onResize, onRemove }) {
  const latest = useRef(st);
  latest.current = st;
  const boxRef = useRef(box);
  boxRef.current = box;
  const origin = useRef({ x: st.x, y: st.y });
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { origin.current = { x: latest.current.x, y: latest.current.y }; onSelect(latest.current.id); },
    onPanResponderMove: (_, g) => {
      const b = boxRef.current;
      if (!b.w || !b.h) return;
      const c = (v) => Math.min(1, Math.max(0, v));
      onMove(latest.current.id, { x: c(origin.current.x + g.dx / b.w), y: c(origin.current.y + g.dy / b.h) });
    },
  })).current;
  const sOrigin = useRef(st.s);
  const resize = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { sOrigin.current = latest.current.s; },
    onPanResponderMove: (_, g) => {
      const b = boxRef.current;
      if (!b.w) return;
      onResize(latest.current.id, Math.min(0.8, Math.max(0.1, sOrigin.current + (g.dx + g.dy) / 2 / b.w)));
    },
  })).current;
  const w = box.w * st.s;
  return (
    <View {...pan.panHandlers} style={{ position: 'absolute', left: st.x * box.w - w / 2, top: st.y * box.h - w / 2, width: w, height: w, borderWidth: selected ? 1 : 0, borderColor: '#fff', borderRadius: 6 }}>
      <Image source={{ uri: mediaUrl(st.u) }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
      {selected && (
        <Pressable onPress={() => onRemove(st.id)} hitSlop={8} style={{ position: 'absolute', top: -10, right: -10, width: 24, height: 24, borderRadius: 12, backgroundColor: '#e11d48', alignItems: 'center', justifyContent: 'center' }}>
          <X size={14} color="#fff" />
        </Pressable>
      )}
      {selected && (
        <View {...resize.panHandlers} hitSlop={10} style={{ position: 'absolute', bottom: -12, right: -12, width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 2, borderColor: '#2f7d4f' }} />
      )}
    </View>
  );
}

// Tracés au doigt : coordonnées normalisées (0..1) sur la zone de lecture
export function StrokesLayer({ strokes }) {
  if (!strokes || !strokes.length) return null;
  return (
    <Svg style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} viewBox="0 0 1 1" preserveAspectRatio="none" pointerEvents="none">
      {strokes.map((st, i) => (
        <Path key={i} d={st.p.map((q, j) => (j ? 'L' : 'M') + q[0] + ' ' + q[1]).join(' ')} stroke={st.c} strokeWidth={st.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}

// Choisit une image dans la galerie, la allège et l'envoie : renvoie son adresse (ou null)
export async function pickStickerImage(ar) {
  try {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, preferredAssetRepresentationMode: 'compatible' });
    if (r.canceled || !r.assets?.[0]) return null;
    const data = await preparePhoto(r.assets[0], 720, 0.7);
    const up = await api.uploadMedia(data);
    if (!up?.url) throw new Error('no url');
    return up.url;
  } catch {
    Alert.alert(ar ? 'تعذّر إضافة الصورة' : "Impossible d'ajouter l'image");
    return null;
  }
}
