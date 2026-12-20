import KeyboardScroll from '../src/components/KeyboardScroll';
// Diaporama (style TikTok) : aperçu animé, grille de vignettes (glisser pour réordonner, croix pour retirer, + pour ajouter), outils.
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Dimensions, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pause, Play, Plus, RotateCw, Trash2, Type, X } from 'lucide-react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useLang } from '../src/i18n';
import { backOnlyHeader } from '../src/components/BackButton';
import { colors, radius } from '../src/theme';

const DURS = [2, 3, 4, 6];
const PHOTO_MAX = 10;
const SCREEN_W = Dimensions.get('window').width;
const PREV_W = Math.min(SCREEN_W - 32, 300);
const PREV_H = Math.round(PREV_W * 16 / 9 * 0.8);
const GRID_W = SCREEN_W - 32;
const COLS = 6;
const SLOT = Math.floor(GRID_W / COLS);
const TILE_W = SLOT - 8;
const TILE_H = 74;
const ROW = TILE_H + 8;
const pos = (i) => ({ x: (i % COLS) * SLOT, y: Math.floor(i / COLS) * ROW });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Une vignette : appui-glisse pour la déplacer, petit appui pour la sélectionner
function Thumb({ id, uri, dur, x, y, tx, ty, dragging, onGrab, onMove, onRelease, onTap, onRemove }) {
  const cb = useRef({});
  cb.current = { id, onGrab, onMove, onRelease, onTap };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => cb.current.onGrab(cb.current.id),
    onPanResponderMove: (_, g) => cb.current.onMove(cb.current.id, g.dx, g.dy),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6) cb.current.onTap(cb.current.id);
      cb.current.onRelease(cb.current.id);
    },
    onPanResponderTerminate: () => cb.current.onRelease(cb.current.id),
  })).current;
  return (
    <View {...pan.panHandlers} style={[s.tile, { left: x, top: y, transform: [{ translateX: tx }, { translateY: ty }], zIndex: dragging ? 10 : 1, opacity: dragging ? 0.85 : 1 }]}>
      <Image source={{ uri }} style={s.thumb} contentFit="cover" />
      <View style={s.thumbDur}><Text style={s.thumbDurTxt}>{dur}s</Text></View>
      <Pressable style={s.thumbX} onPress={onRemove} hitSlop={8}>
        <X size={12} color="#fff" strokeWidth={3} />
      </Pressable>
    </View>
  );
}

export default function ReelPhotos() {
  const { photos: raw } = useLocalSearchParams();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const initial = (() => { try { return JSON.parse(String(raw || '[]')); } catch (e) { return []; } })();
  const [items, setItems] = useState(() => initial.map((p, i) => ({ ...p, id: 'p' + i, text: '', dur: 3 })));
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showText, setShowText] = useState(false);
  const [rotBusy, setRotBusy] = useState(false);
  const [drag, setDrag] = useState(null); // { id, start, dx, dy }
  const fade = useRef(new Animated.Value(1)).current;
  const nextId = useRef(0);
  const n = items.length;
  const idx = n ? Math.min(cur, n - 1) : 0;
  const item = items[idx];

  // Lecture : chaque photo reste sa durée, puis passe à la suivante
  useEffect(() => {
    if (!playing || n < 2) return undefined;
    const t = setTimeout(() => setCur((c) => (c + 1) % n), (item?.dur || 3) * 1000);
    return () => clearTimeout(t);
  }, [playing, idx, n, item && item.dur]);

  // Fondu à chaque changement de photo
  useEffect(() => {
    fade.setValue(0.35);
    Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [idx]);

  function removeAt(i) {
    if (n <= 1) return Alert.alert(ar ? 'صورة واحدة على الأقل' : 'Il faut garder une photo', ar ? 'أضف صورة أخرى قبل الحذف.' : 'Ajoutez une autre photo avant de supprimer celle-ci.');
    setItems((l) => l.filter((_, k) => k !== i));
    setCur((c) => (i < c ? c - 1 : Math.min(c, n - 2)));
  }
  // Rotation de 90° : la photo est réenregistrée dans le sens voulu
  async function rotate() {
    if (!item || rotBusy) return;
    setRotBusy(true);
    try {
      const ctx = ImageManipulator.manipulate(item.uri).rotate(90);
      const img = await ctx.renderAsync();
      const r = await img.saveAsync({ compress: 1, format: SaveFormat.JPEG });
      setItems((l) => l.map((x, i) => (i === idx ? { ...x, uri: r.uri, width: r.width, height: r.height } : x)));
    } catch (e) {
      Alert.alert(ar ? 'تعذّر التدوير' : 'Rotation impossible', ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.');
    } finally { setRotBusy(false); }
  }
  function patch(fields) {
    setItems((l) => l.map((x, i) => (i === idx ? { ...x, ...fields } : x)));
  }

  // Glisser-déposer dans la grille
  function onGrab(id) {
    const start = items.findIndex((x) => x.id === id);
    setPlaying(false);
    setDrag({ id, start, dx: 0, dy: 0 });
  }
  function onMove(id, dx, dy) {
    if (!drag || drag.id !== id) return;
    const from = items.findIndex((x) => x.id === id);
    const p0 = pos(drag.start);
    const cx = p0.x + TILE_W / 2 + dx;
    const cy = p0.y + TILE_H / 2 + dy;
    const tc = clamp(Math.round((cx - TILE_W / 2) / SLOT), 0, COLS - 1);
    const tr = clamp(Math.floor(cy / ROW), 0, Math.floor((n - 1) / COLS));
    const t = clamp(tr * COLS + tc, 0, n - 1);
    if (t !== from) {
      setItems((l) => { const c = [...l]; const [m] = c.splice(from, 1); c.splice(t, 0, m); return c; });
      setCur(t);
    }
    setDrag((d) => (d && d.id === id ? { ...d, dx, dy } : d));
  }
  function onRelease() { setDrag(null); }
  function onTap(id) {
    const i = items.findIndex((x) => x.id === id);
    if (i >= 0) { setPlaying(false); setCur(i); }
  }

  async function addPhotos() {
    const left = PHOTO_MAX - n;
    if (left <= 0) return Alert.alert(ar ? 'الحد الأقصى' : 'Maximum atteint', ar ? `${PHOTO_MAX} صور كحد أقصى.` : `${PHOTO_MAX} photos maximum.`);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(ar ? 'الإذن مرفوض' : 'Accès refusé', ar ? 'اسمح بالوصول إلى الصور.' : 'Autorisez l’accès aux photos dans les réglages.');
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: left, quality: 1 });
      if (r.canceled || !r.assets?.length) return;
      const add = r.assets.map((a) => ({ id: 'n' + (nextId.current++), uri: a.uri, width: a.width, height: a.height, text: '', dur: 3 }));
      setItems((l) => [...l, ...add]);
      setPlaying(false);
      setCur(n);
    } catch (e) {
      Alert.alert(ar ? 'تعذّر تحميل الصور' : 'Photos non chargées', ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.');
    }
  }

  function next() {
    router.push({
      pathname: '/reel-finaliser',
      params: {
        kind: 'photos',
        photos: JSON.stringify(items.map((p) => ({ uri: p.uri, width: p.width, height: p.height }))),
        overlays: JSON.stringify(items.map((p) => p.text.trim())),
        durations: JSON.stringify(items.map((p) => p.dur)),
      },
    });
  }

  const rows = Math.max(1, Math.ceil((n + (n < PHOTO_MAX ? 1 : 0)) / COLS));
  const dragStart = drag ? pos(drag.start) : null;

  return (
    <KeyboardScroll style={s.root} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Stack.Screen options={{ title: ar ? 'الصور' : 'Photos', ...backOnlyHeader(ar) }} />

      {/* Aperçu animé */}
      <View style={s.previewWrap}>
        <View style={s.preview}>
          {item ? (
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
              <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              {!!item.text.trim() && (
                <View style={s.overlay} pointerEvents="none"><Text style={s.overlayTxt}>{item.text.trim()}</Text></View>
              )}
            </Animated.View>
          ) : (
            <Text style={s.empty}>{ar ? 'لا توجد صور' : 'Aucune photo'}</Text>
          )}
          {n > 0 && (
            <Pressable style={s.playBtn} onPress={() => setPlaying((p) => !p)} accessibilityLabel={playing ? (ar ? 'إيقاف' : 'Pause') : (ar ? 'تشغيل' : 'Lecture')}>
              {playing ? <Pause size={18} color="#fff" /> : <Play size={18} color="#fff" />}
            </Pressable>
          )}
          {n > 0 && <Text style={s.counter}>{idx + 1}/{n}</Text>}
          {n > 0 && (
            <View style={s.rail}>
              <Pressable style={[s.railBtn, showText && s.railOn]} onPress={() => { setShowText((v) => !v); setPlaying(false); }} accessibilityLabel={ar ? 'نص' : 'Texte'}>
                <Type size={20} color="#fff" />
              </Pressable>
              <Pressable style={[s.railBtn, n <= 1 && s.railOff]} onPress={() => removeAt(idx)} disabled={n <= 1} accessibilityLabel={ar ? 'حذف' : 'Supprimer'}>
                <Trash2 size={20} color="#fff" />
              </Pressable>
              <Pressable style={[s.railBtn, rotBusy && s.railOff]} onPress={rotate} disabled={rotBusy} accessibilityLabel={ar ? 'تدوير' : 'Rotation'}>
                <RotateCw size={20} color="#fff" />
              </Pressable>
              <Pressable style={s.railBtn} onPress={() => patch({ dur: DURS[(DURS.indexOf(item.dur) + 1) % DURS.length] })} accessibilityLabel={ar ? 'مدة' : 'Durée'}>
                <Text style={s.railDur}>{item.dur}s</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {n > 0 && showText && (
        <TextInput
          style={s.input}
          value={item ? item.text : ''}
          onChangeText={(v) => patch({ text: v })}
          onFocus={() => setPlaying(false)}
          maxLength={120}
          autoFocus
          placeholder={ar ? 'نص على هذه الصورة (اختياري)' : 'Texte sur cette photo (facultatif)'}
        />
      )}

      {/* Grille de vignettes : glisser pour réordonner */}
      <View style={{ width: GRID_W, height: rows * ROW, alignSelf: 'center' }}>
        {items.map((p, i) => {
          const here = pos(i);
          const tx = drag && drag.id === p.id && dragStart ? drag.dx - (here.x - dragStart.x) : 0;
          const ty = drag && drag.id === p.id && dragStart ? drag.dy - (here.y - dragStart.y) : 0;
          return (
            <Thumb
              key={p.id}
              id={p.id}
              uri={p.uri}
              dur={p.dur}
              x={here.x}
              y={here.y}
              tx={tx}
              ty={ty}
              dragging={!!drag && drag.id === p.id}
              onGrab={onGrab}
              onMove={onMove}
              onRelease={onRelease}
              onTap={onTap}
              onRemove={() => removeAt(i)}
            />
          );
        })}
        {n < PHOTO_MAX && (
          <Pressable style={[s.addTile, { left: pos(n).x, top: pos(n).y }]} onPress={addPhotos} accessibilityLabel={ar ? 'إضافة صور' : 'Ajouter des photos'}>
            <Plus size={24} color={colors.primary} />
          </Pressable>
        )}
      </View>

      <Pressable style={[s.btn, !n && { opacity: 0.5 }]} onPress={next} disabled={!n}>
        <Text style={s.btnTxt}>{ar ? 'التالي' : 'Suivant'}</Text>
      </Pressable>
    </KeyboardScroll>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  previewWrap: { alignItems: 'center' },
  preview: { width: PREV_W, height: PREV_H, borderRadius: radius.l, overflow: 'hidden', backgroundColor: '#000' },
  empty: { color: '#fff', textAlign: 'center', marginTop: PREV_H / 2 },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 12 },
  overlayTxt: { color: '#fff', fontWeight: '800', fontSize: 20, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4 },
  playBtn: { position: 'absolute', left: 10, bottom: 10, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  rail: { position: 'absolute', right: 10, top: 12, gap: 10, alignItems: 'center' },
  railBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  railOn: { backgroundColor: colors.primary },
  railOff: { opacity: 0.35 },
  railDur: { color: '#fff', fontWeight: '800', fontSize: 13 },
  counter: { position: 'absolute', right: 12, bottom: 14, color: '#fff', fontSize: 12, fontWeight: '700' },
  tile: { position: 'absolute', width: TILE_W, height: TILE_H, borderRadius: 8, overflow: 'hidden', backgroundColor: '#000' },
  thumb: { width: '100%', height: '100%' },
  thumbDur: { position: 'absolute', left: 3, bottom: 3, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  thumbDurTxt: { color: '#fff', fontSize: 10, fontWeight: '700' },
  thumbX: { position: 'absolute', right: 3, top: 3, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', justifyContent: 'center' },
  addTile: { position: 'absolute', width: TILE_W, height: TILE_H, borderRadius: 8, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  tools: { gap: 10, backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 12 },
  toolRow: { flexDirection: 'row', gap: 6 },
  tool: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.bg },
  toolOn: { backgroundColor: colors.primary },
  toolOff: { opacity: 0.35 },
  toolTxt: { color: colors.text, fontSize: 12, fontWeight: '600' },
  toolTxtOn: { color: '#fff' },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  seg: { flexDirection: 'row', borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 3 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: colors.primary },
  segTxt: { color: colors.text, fontWeight: '600', fontSize: 13 },
  segTxtOn: { color: '#fff' },
  input: { backgroundColor: colors.bg, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, fontSize: 15, minHeight: 46 },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
