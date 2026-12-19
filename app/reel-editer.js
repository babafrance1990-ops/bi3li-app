// Reel, étape 2 : vidéo plein écran, texte à placer au doigt (glisser), rotation.
// Barre du haut comme WhatsApp : fermer à gauche ; tourner et texte à droite. Envoi à l'étape suivante.
import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, RotateCw, Type, X } from 'lucide-react-native';
import { rotStyle } from '../src/reelRot';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useLang } from '../src/i18n';
import { colors } from '../src/theme';

const clamp = (v) => Math.min(0.95, Math.max(0.05, v));

export default function ReelEditer() {
  const { uri, dur } = useLocalSearchParams();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const insets = useSafeAreaInsets();
  const [overlay, setOverlay] = useState('');
  const [editing, setEditing] = useState(false);
  const [pos, setPos] = useState({ x: 0.5, y: 0.5 }); // position du texte, en fraction de la vidéo
  const [rot, setRot] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const player = useVideoPlayer(uri ? String(uri) : null, (p) => { p.loop = true; p.muted = false; p.play(); });

  // Glisser le texte au doigt : on part de la position courante et on ajoute le déplacement
  const start = useRef(pos);
  const boxRef = useRef(box);
  boxRef.current = box;
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { start.current = pos; },
    onPanResponderMove: (_, g) => {
      const b = boxRef.current;
      if (!b.w || !b.h) return;
      setPos({ x: clamp(start.current.x + g.dx / b.w), y: clamp(start.current.y + g.dy / b.h) });
    },
  }), [pos]);

  function next() {
    router.push({
      pathname: '/reel-finaliser',
      params: { uri: String(uri), dur: String(dur), overlay: overlay.trim(), overlayPos: JSON.stringify(pos), rotate: String(rot) },
    });
  }

  const hasText = !!overlay.trim();

  return (
    <View style={s.root}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Vidéo plein écran */}
      <View style={s.preview} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {box.w > 0 && <VideoView player={player} style={rotStyle(rot, box.w, box.h)} contentFit="contain" nativeControls={false} />}

        {/* Texte déplaçable */}
        {hasText && box.w > 0 && (
          <View
            {...pan.panHandlers}
            style={[s.textBox, { width: box.w * 0.8, left: pos.x * box.w - box.w * 0.4, top: pos.y * box.h - 28 }]}
          >
            <Text style={s.overlay}>{overlay}</Text>
          </View>
        )}
      </View>

      {/* Barre du haut */}
      <View style={[s.topBar, { top: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable style={s.round} onPress={() => router.back()} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'}>
          <X size={22} color="#fff" />
        </Pressable>
        <View style={s.topRight}>
          <Pressable style={s.round} onPress={() => setRot((r) => (r + 90) % 360)} accessibilityLabel={ar ? 'تدوير' : 'Tourner'}>
            <RotateCw size={20} color="#fff" />
          </Pressable>
          <Pressable style={[s.round, editing && s.roundOn]} onPress={() => setEditing((e) => !e)} accessibilityLabel={ar ? 'نص' : 'Texte'}>
            <Type size={22} color="#fff" />
          </Pressable>
        </View>
      </View>

      {/* Saisie du texte */}
      {editing && (
        <View style={[s.textPanel, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TextInput
            style={s.input}
            value={overlay}
            onChangeText={setOverlay}
            maxLength={120}
            autoFocus
            placeholderTextColor="#9ca3af"
            placeholder={ar ? 'اكتب النص هنا' : 'Écrivez votre texte'}
          />
          <Pressable style={s.ok} onPress={() => setEditing(false)}>
            <Text style={s.okTxt}>{ar ? 'تم' : 'OK'}</Text>
          </Pressable>
        </View>
      )}

      {/* Bas : aide et envoi */}
      {!editing && (
        <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Text style={s.hint}>
            {hasText ? (ar ? 'اسحب النص لتحديد مكانه' : 'Glissez le texte pour le placer') : (ar ? 'اضغط على T لإضافة نص' : 'Touchez T pour ajouter un texte')}
          </Text>
          <Pressable style={s.send} onPress={next} accessibilityLabel={ar ? 'التالي' : 'Suivant'}>
            <ArrowRight size={26} color="#fff" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  preview: { ...StyleSheet.absoluteFillObject, backgroundColor: '#000' },
  textBox: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  overlay: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 6 },
  topBar: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 5 },
  topRight: { flexDirection: 'row', gap: 10 },
  round: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  roundOn: { backgroundColor: colors.primary },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  hint: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '600', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4 },
  send: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  textPanel: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: 'rgba(0,0,0,0.7)' },
  input: { flex: 1, backgroundColor: '#1f2937', color: '#fff', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 },
  ok: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12 },
  okTxt: { color: '#fff', fontWeight: '800' },
});
