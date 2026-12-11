// Fenêtre « إخفاء اللوحة » : le vendeur pose un rectangle sur la plaque d'immatriculation
// (glisser pour dessiner, glisser dedans pour déplacer, coin en bas pour agrandir), puis « تطبيق ».
import { useRef, useState } from 'react';
import { ActivityIndicator, Modal, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { STICKER_URI } from '../plateSticker';

const TX = {
  ar: { t: 'إخفاء لوحة الترقيم', help: 'اسحب بإصبعك في أي مكان من الصورة لتحريك الشريط الأخضر فوق اللوحة، واستعمل − و + لتغيير حجمه.', ok: 'تطبيق', cancel: 'إلغاء', busy: 'جارٍ التطبيق…', err: 'تعذّر إخفاء اللوحة. أعد المحاولة.' },
  fr: { t: 'Cacher la plaque', help: 'Glissez le doigt n’importe où sur la photo pour déplacer la bande verte sur la plaque, et utilisez − et + pour changer sa taille.', ok: 'Appliquer', cancel: 'Annuler', busy: 'Application…', err: 'Impossible de cacher la plaque. Réessayez.' },
};
const HANDLE = 48; // zone du coin (agrandir) : large pour le doigt

export default function PlateEditor({ photo, rtl, onApply, onClose }) {
  const L = rtl ? TX.ar : TX.fr;
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  // taille de l'image affichée (contenue dans l'écran)
  const pw = photo.width || 4, ph = photo.height || 3;
  const maxW = win.width - 24, maxH = win.height - insets.top - insets.bottom - 290;
  const k = Math.min(maxW / pw, maxH / ph);
  const W = Math.round(pw * k), H = Math.round(ph * k);
  // rectangle de départ : au milieu, vers le bas (là où est souvent la plaque)
  const [rc, setRc] = useState({ x: W * 0.3, y: H * 0.62, w: W * 0.4, h: Math.max(28, W * 0.4 * 0.27) });
  const rcRef = useRef(rc); rcRef.current = rc;
  const g = useRef({ mode: '', sx: 0, sy: 0, start: null });

  const clamp = (r) => {
    const w = Math.max(24, Math.min(r.w, W)), h = Math.max(16, Math.min(r.h, H));
    return { x: Math.max(0, Math.min(r.x, W - w)), y: Math.max(0, Math.min(r.y, H - h)), w, h };
  };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      const { locationX: x, locationY: y } = e.nativeEvent, r = rcRef.current;
      const inCorner = Math.abs(x - (r.x + r.w)) < HANDLE && Math.abs(y - (r.y + r.h)) < HANDLE;
      const inside = x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
      // n'importe où = déplacer la bande (plus besoin de viser dedans) ; près du coin = agrandir
      g.current = { mode: inCorner ? 'size' : 'move', sx: x, sy: y, start: r };
      void inside;
    },
    onPanResponderMove: (e, gs) => {
      const s = g.current, r0 = s.start;
      if (s.mode === 'move') setRc(clamp({ ...r0, x: r0.x + gs.dx, y: r0.y + gs.dy }));
      else if (s.mode === 'size') setRc(clamp({ ...r0, w: r0.w + gs.dx, h: r0.h + gs.dy }));
    },
  })).current;

  // − / + : taille de la bande, en gardant son centre et ses proportions
  const zoom = (f) => setRc((r) => {
    const w = Math.max(24, Math.min(W, r.w * f)), h = Math.max(16, Math.min(H, r.h * f));
    return clamp({ x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h });
  });

  async function apply() {
    setBusy(true); setErr('');
    // laisse l'écran afficher « جارٍ التطبيق… » avant le calcul (quelques secondes)
    await new Promise((r) => setTimeout(r, 60));
    try { await onApply({ x: rc.x / W, y: rc.y / H, w: rc.w / W, h: rc.h / H }); }
    catch { setErr(L.err); }
    finally { setBusy(false); }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={[s.wrap, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 12 }]}>
        <Text style={s.title}>{L.t}</Text>
        <Text style={[s.help, rtl && { textAlign: 'right' }]}>{L.help}</Text>
        <View style={{ width: W, height: H, alignSelf: 'center' }} {...pan.panHandlers}>
          <Image source={photo.uri} style={{ width: W, height: H }} contentFit="fill" pointerEvents="none" />
          <View pointerEvents="none" style={[s.box, { left: rc.x, top: rc.y, width: rc.w, height: rc.h }]}>
            <Image source={STICKER_URI} style={{ width: '100%', height: '100%' }} contentFit="contain" />
            <View style={s.handle} />
          </View>
        </View>
        <View style={s.zoomRow}>
          <Pressable style={s.zoomBtn} hitSlop={6} onPress={() => zoom(0.85)} accessibilityLabel="−"><Text style={s.zoomTxt}>−</Text></Pressable>
          <Pressable style={s.zoomBtn} hitSlop={6} onPress={() => zoom(1.18)} accessibilityLabel="+"><Text style={s.zoomTxt}>+</Text></Pressable>
        </View>
        {!!err && <Text style={s.err}>{err}</Text>}
        <View style={[s.btns, rtl && { flexDirection: 'row-reverse' }]}>
          <Pressable disabled={busy} style={[s.btn, s.on, busy && { opacity: 0.7 }]} onPress={apply}>
            {busy ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><ActivityIndicator color="#fff" /><Text style={s.onTxt}>{L.busy}</Text></View> : <Text style={s.onTxt}>{L.ok}</Text>}
          </Pressable>
          <Pressable disabled={busy} style={s.btn} onPress={onClose}><Text style={s.btnTxt}>{L.cancel}</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#111', paddingHorizontal: 12, gap: 12 },
  title: { color: '#fff', fontSize: 19, fontWeight: '800', textAlign: 'center' },
  help: { color: '#ddd', fontSize: 14, lineHeight: 21 },
  box: { position: 'absolute', backgroundColor: '#0B6B3A', borderWidth: 2, borderColor: '#fff', borderRadius: 4, overflow: 'visible' },
  handle: { position: 'absolute', right: -12, bottom: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', borderWidth: 2, borderColor: '#0B6B3A' },
  zoomRow: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  zoomBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  zoomTxt: { fontSize: 30, fontWeight: '800', color: '#0B6B3A', lineHeight: 34 },
  err: { color: '#FCA5A5', fontSize: 15, textAlign: 'center' },
  btns: { flexDirection: 'row', gap: 10, marginTop: 'auto' },
  btn: { flex: 1, height: 50, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  on: { backgroundColor: colors.primary },
  onTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  btnTxt: { color: colors.text, fontSize: 17, fontWeight: '700' },
});
