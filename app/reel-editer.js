// Reel, étape 2 : aperçu de la vidéo et texte par-dessus (optionnel).
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { RotateCw } from 'lucide-react-native';
import { rotStyle } from '../src/reelRot';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useLang } from '../src/i18n';
import { colors, radius } from '../src/theme';

export default function ReelEditer() {
  const { uri, dur } = useLocalSearchParams();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const [overlay, setOverlay] = useState('');
  const [rot, setRot] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const player = useVideoPlayer(uri ? String(uri) : null, (p) => { p.loop = true; p.muted = false; p.play(); });

  function next() {
    router.push({ pathname: '/reel-finaliser', params: { uri: String(uri), dur: String(dur), overlay: overlay.trim(), rotate: String(rot) } });
  }

  return (
    <View style={s.root}>
      <Stack.Screen options={{ title: ar ? 'تحرير' : 'Éditer' }} />
      <View style={s.preview} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {box.w > 0 && <VideoView player={player} style={rotStyle(rot, box.w, box.h)} contentFit="contain" nativeControls={false} />}
        <Pressable style={s.rotBtn} onPress={() => setRot((r) => (r + 90) % 360)} accessibilityLabel={ar ? 'تدوير' : 'Tourner'}>
          <RotateCw size={22} color="#fff" />
        </Pressable>
        {!!overlay.trim() && (
          <View style={s.overlayWrap} pointerEvents="none"><Text style={s.overlay}>{overlay}</Text></View>
        )}
      </View>
      <Text style={s.label}>{ar ? 'نص فوق الفيديو (اختياري)' : 'Texte sur la vidéo (facultatif)'}</Text>
      <TextInput style={s.input} value={overlay} onChangeText={setOverlay} maxLength={120}
        placeholder={ar ? 'مثال: 500 أوقية فقط' : 'Ex. : 500 MRU seulement'} />
      <Pressable style={s.btn} onPress={next}>
        <Text style={s.btnTxt}>{ar ? 'التالي' : 'Suivant'}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: 16, gap: 12 },
  preview: { flex: 1, backgroundColor: '#000', borderRadius: radius.l, overflow: 'hidden' },
  overlayWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 20 },
  rotBtn: { position: 'absolute', top: 12, right: 12, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  overlay: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6 },
  label: { fontWeight: '700', color: colors.text },
  input: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, fontSize: 16 },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
