// Diaporama (style TikTok) : aperçu animé, grille de vignettes (glisser pour réordonner, croix pour retirer, + pour ajouter), outils.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Animated, Dimensions, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import ImagePlus from 'lucide-react-native/icons/image-plus';
import Music from 'lucide-react-native/icons/music';
import Pause from 'lucide-react-native/icons/pause';
import Pencil from 'lucide-react-native/icons/pencil';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import RotateCw from 'lucide-react-native/icons/rotate-cw';
import Type from 'lucide-react-native/icons/type';
import Undo2 from 'lucide-react-native/icons/undo-2';
import X from 'lucide-react-native/icons/x';
import { useAudioPlayer } from 'expo-audio';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MusicSheet from '../src/components/MusicSheet';
import { mediaUrl } from '../src/api';
import { uploadPhoto } from '../src/photos';
import ReelPublishSheet from '../src/components/ReelPublishSheet';
import { setMusic } from '../src/reelDraft';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { pickStickerImage, StickerView, StrokesLayer } from '../src/overlays';
import { TextModeBar, TEXT_BAR_H, textStyleOf, useKeyboardHeight } from '../src/textMode';
import { useLang } from '../src/i18n';
import BackButton from '../src/components/BackButton';
import { colors, radius } from '../src/theme';

const DURS = [2, 3, 4, 6];
const DRAW_COLORS = ['#ffffff', '#000000', '#e11d48', '#f59e0b', '#22c55e', '#3b82f6'];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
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

const DEF_TPOS = { x: 0.5, y: 0.38, s: 1 };
// Texte de la photo : centré par défaut, déplaçable, agrandissable, supprimable
function TextOverlay({ text, ts, tpos, box, selected, onSelect, onMove, onResize, onRotate, onDelete }) {
  const latest = useRef(tpos);
  latest.current = tpos;
  const boxRef = useRef(box);
  boxRef.current = box;
  const cb = useRef({});
  cb.current = { onSelect, onMove, onResize, onRotate };
  const origin = useRef(tpos);
  const sOrigin = useRef(tpos.s);
  const rOrigin = useRef(tpos.r || 0);
  // Poignée du haut : glisser à droite ou à gauche pour pivoter le texte
  const rotate = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { rOrigin.current = latest.current.r || 0; },
    onPanResponderMove: (_, g) => { cb.current.onRotate(Math.round(rOrigin.current + g.dx * 0.5)); },
  })).current;
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { origin.current = latest.current; cb.current.onSelect(); },
    onPanResponderMove: (_, g) => {
      const b = boxRef.current;
      if (!b.w || !b.h) return;
      cb.current.onMove({ x: clamp01(origin.current.x + g.dx / b.w), y: clamp01(origin.current.y + g.dy / b.h) });
    },
  })).current;
  const resize = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { sOrigin.current = latest.current.s; },
    onPanResponderMove: (_, g) => {
      cb.current.onResize(Math.min(3, Math.max(0.6, sOrigin.current * (1 + (g.dx + g.dy) / 2 / 150))));
    },
  })).current;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, width: box.w, top: tpos.y * box.h, alignItems: 'center', transform: [{ translateX: (tpos.x - 0.5) * box.w }] }}>
      <View {...pan.panHandlers} style={{ paddingHorizontal: 10, paddingVertical: 4, maxWidth: box.w * 0.9, borderWidth: selected ? 1 : 0, borderStyle: 'dashed', borderColor: '#fff', borderRadius: 6, transform: [{ rotate: (tpos.r || 0) + 'deg' }] }}>
        <Text style={textStyleOf(ts.tfont, 20 * tpos.s, ts.tcolor, ts.talign, ts.tbg)}>{text}</Text>
        {selected && (
          <View {...rotate.panHandlers} hitSlop={10} style={{ position: 'absolute', top: -38, left: '50%', marginLeft: -13, width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 2, borderColor: '#2f7d4f', alignItems: 'center', justifyContent: 'center' }}>
            <RotateCw size={14} color="#2f7d4f" />
          </View>
        )}
        {selected && (
          <Pressable onPress={onDelete} hitSlop={8} style={{ position: 'absolute', top: -12, right: -12, width: 24, height: 24, borderRadius: 12, backgroundColor: '#e11d48', alignItems: 'center', justifyContent: 'center' }}>
            <X size={14} color="#fff" />
          </Pressable>
        )}
        {selected && (
          <View {...resize.panHandlers} hitSlop={10} style={{ position: 'absolute', bottom: -12, right: -12, width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 2, borderColor: '#2f7d4f' }} />
        )}
      </View>
    </View>
  );
}

export default function ReelPhotos() {
  const { photos: raw } = useLocalSearchParams();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const initial = (() => { try { return JSON.parse(String(raw || '[]')); } catch (e) { return []; } })();
  const [items, setItems] = useState(() => initial.map((p, i) => ({ ...p, id: 'p' + i, text: '', dur: 3, draw: [], stickers: [] })));
  const [pubData, setPubData] = useState(null); // fenêtre de publication ouverte par « Suivant »
  const [drawing, setDrawing] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 }); // zone de l'aperçu plein écran, mesurée
  const insets = useSafeAreaInsets();
  const kb = useKeyboardHeight();
  const inputRef = useRef(null);
  const [music, setMusicState] = useState(null); // { uri, name, id } : morceau de la bibliothèque
  const [libOpen, setLibOpen] = useState(false);
  const musicPlayer = useAudioPlayer(music ? music.uri : null);
  useEffect(() => { setMusic(null); }, []);
  useEffect(() => {
    if (!musicPlayer) return;
    try { musicPlayer.loop = true; if (playing && music) musicPlayer.play(); else musicPlayer.pause(); } catch {}
  }, [musicPlayer, playing, music]);
  const [color, setColor] = useState(DRAW_COLORS[2]);
  const [selSticker, setSelSticker] = useState(null);
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showText, setShowText] = useState(false);
  const [textSel, setTextSel] = useState(false);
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
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: left, quality: 1, preferredAssetRepresentationMode: 'compatible' });
      if (r.canceled || !r.assets?.length) return;
      const add = r.assets.map((a) => ({ id: 'n' + (nextId.current++), uri: a.uri, width: a.width, height: a.height, text: '', dur: 3, draw: [], stickers: [] }));
      setItems((l) => [...l, ...add]);
      setPlaying(false);
      setCur(n);
    } catch (e) {
      Alert.alert(ar ? 'تعذّر تحميل الصور' : 'Photos non chargées', ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.');
    }
  }

  function pickTrack(t) {
    const m = t.local ? { uri: t.uri, name: t.title, data: t.data } : { uri: mediaUrl(t.url), name: t.title, id: t.id };
    setMusicState(m);
    setMusic(m);
    setLibOpen(false);
  }
  function removeMusic() { setMusicState(null); setMusic(null); }
  // En quittant l'éditeur (vers l'aperçu ou en arrière), la lecture et la musique s'arrêtent
  useFocusEffect(useCallback(() => () => { setPlaying(false); try { musicPlayer.pause(); } catch {} }, [musicPlayer]));
  function next() {
    // La musique de l'éditeur s'arrête avant la publication, pour qu'une seule voix reste
    try { musicPlayer.pause(); } catch {}
    const list = items.map((p) => ({ uri: p.uri, width: p.width, height: p.height }));
    // Même fenêtre de publication que pour la vidéo : description, durée, audience, annonce
    setPubData({
      photos: true,
      overlays: items.map((p) => p.text.trim()),
      durations: items.map((p) => p.dur),
      photoDraw: items.map((p) => p.draw),
      photoStickers: items.map((p) => p.stickers),
      photoTstyles: items.map((p) => ({ tpos: p.tpos || { x: 0.5, y: 0.38, s: 1 }, tfont: p.tfont, tcolor: p.tcolor, talign: p.talign, tbg: p.tbg || false })),
      sendPhotos: async (onPct) => {
        const urls = [];
        for (let i = 0; i < list.length; i++) {
          urls.push(await uploadPhoto(list[i]));
          onPct(Math.round(((i + 1) / list.length) * 100));
        }
        return urls;
      },
    });
  }

  // Dessin au doigt sur l'aperçu de la photo choisie
  const idxRef = useRef(idx); idxRef.current = idx;
  const colorRef = useRef(color); colorRef.current = color;
  const curStroke = useRef(null);
  const boxRef = useRef(box); boxRef.current = box;
  const norm = (e) => [clamp01(e.nativeEvent.locationX / Math.max(1, boxRef.current.w)), clamp01(e.nativeEvent.locationY / Math.max(1, boxRef.current.h))];
  const drawPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      const st = { c: colorRef.current, w: 0.012, p: [norm(e)] };
      curStroke.current = st;
      setItems((l) => l.map((x, i) => (i === idxRef.current ? { ...x, draw: [...x.draw, st] } : x)));
    },
    onPanResponderMove: (e) => {
      if (!curStroke.current) return;
      const st = { ...curStroke.current, p: [...curStroke.current.p, norm(e)] };
      curStroke.current = st;
      setItems((l) => l.map((x, i) => (i === idxRef.current ? { ...x, draw: [...x.draw.slice(0, -1), st] } : x)));
    },
    onPanResponderRelease: () => { curStroke.current = null; },
    onPanResponderTerminate: () => { curStroke.current = null; },
  })).current;
  function undoStroke() {
    setItems((l) => l.map((x, i) => (i === idx ? { ...x, draw: x.draw.slice(0, -1) } : x)));
  }
  function toggleDraw() {
    setDrawing((d) => !d);
    setPlaying(false);
    setSelSticker(null);
  }
  async function addSticker() {
    if (!item) return;
    if (item.stickers.length >= 5) return Alert.alert(ar ? 'الحد الأقصى' : 'Maximum atteint', ar ? '5 صور مرسومة كحد أقصى.' : '5 autocollants maximum.');
    const u = await pickStickerImage(ar);
    if (!u) return;
    setItems((l) => l.map((x, i) => (i === idx ? { ...x, stickers: [...x.stickers, { id: 's' + Date.now(), u, x: 0.5, y: 0.5, s: 0.35 }] } : x)));
    setSelSticker(null);
  }
  const moveSticker = useCallback((id, p) => setItems((l) => l.map((x) => ({ ...x, stickers: x.stickers.map((t) => (t.id === id ? { ...t, x: p.x, y: p.y } : t)) }))), []);
  const resizeSticker = useCallback((id, sz) => setItems((l) => l.map((x) => ({ ...x, stickers: x.stickers.map((t) => (t.id === id ? { ...t, s: sz } : t)) }))), []);
  const removeSticker = useCallback((id) => { setItems((l) => l.map((x) => ({ ...x, stickers: x.stickers.filter((t) => t.id !== id) }))); setSelSticker(null); }, []);

  const rows = Math.max(1, Math.ceil((n + (n < PHOTO_MAX ? 1 : 0)) / COLS));
  const dragStart = drag ? pos(drag.start) : null;
  const tp = (item && item.tpos) || DEF_TPOS;

  return (
    <View style={s.root}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Retour : pastille par-dessus la photo, à droite en arabe */}
      <View style={[s.back, showText && { display: 'none' }, ar ? { right: 12, top: insets.top + 8 } : { left: 12, top: insets.top + 8 }]}>
        <BackButton small />
      </View>

      {/* Aperçu animé */}
      <View style={s.previewWrap}>
        {/* Toucher la photo hors du texte enlève la sélection (croix et poignée) ; le texte garde son propre geste */}
        <View style={s.preview} onStartShouldSetResponder={() => true} onResponderRelease={() => setTextSel(false)} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {item ? (
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
              <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              <StrokesLayer strokes={item.draw} />
              {!!item.text.trim() && !showText && (
                <TextOverlay
                  text={item.text.trim()}
                  ts={item}
                  tpos={tp}
                  box={box}
                  selected={textSel}
                  onSelect={() => setTextSel(true)}
                  onMove={(p) => patch({ tpos: { ...tp, ...p } })}
                  onResize={(sz) => patch({ tpos: { ...tp, s: sz } })}
                  onRotate={(r) => patch({ tpos: { ...tp, r } })}
                  onDelete={() => { patch({ text: '' }); setTextSel(false); setShowText(false); }}
                />
              )}
            </Animated.View>
          ) : (
            <Text style={s.empty}>{ar ? 'لا توجد صور' : 'Aucune photo'}</Text>
          )}
          {n > 0 && (
            <Pressable style={[s.playBtn, { top: insets.top + 12 }]} onPress={() => setPlaying((p) => !p)} accessibilityLabel={playing ? (ar ? 'إيقاف' : 'Pause') : (ar ? 'تشغيل' : 'Lecture')}>
              {playing ? <Pause size={18} color="#fff" /> : <Play size={18} color="#fff" />}
            </Pressable>
          )}
          {n > 0 && <Text style={[s.counter, { bottom: 92 + insets.bottom + rows * ROW }]}>{idx + 1}/{n}</Text>}
          {item && !drawing && item.stickers.map((st) => (
            <StickerView key={st.id} st={st} box={box} selected={selSticker === st.id} onSelect={setSelSticker} onMove={moveSticker} onResize={resizeSticker} onRemove={removeSticker} />
          ))}
          {drawing && <View style={StyleSheet.absoluteFill} {...drawPan.panHandlers} />}
          {item && showText && (
            <TextInput
              ref={inputRef}
              style={[s.textEdit, { bottom: kb + TEXT_BAR_H + 12, maxHeight: box.h - kb - TEXT_BAR_H - insets.top - 16 }, textStyleOf(item.tfont, 20 * tp.s, item.tcolor, item.talign, item.tbg)]}
              value={item.text}
              onChangeText={(v) => patch({ text: v })}
              onFocus={() => setPlaying(false)}
              maxLength={120}
              multiline
              autoFocus
              placeholderTextColor="rgba(255,255,255,0.6)"
              placeholder={ar ? 'اكتب هنا' : 'Écris ici'}
            />
          )}
          {item && showText && (
            <TextModeBar
              ar={ar} top={insets.top + 8} kb={kb} inputRef={inputRef}
              font={item.tfont || 'classic'} onFont={(v) => patch({ tfont: v })}
              color={item.tcolor || '#ffffff'} onColor={(v) => patch({ tcolor: v })}
              align={item.talign || 'center'} onAlign={(v) => patch({ talign: v })}
              bg={item.tbg || false} onBg={(v) => patch({ tbg: v })}
              size={tp.s} onSize={(v) => patch({ tpos: { ...tp, s: v } })}
              onDone={() => { setShowText(false); setTextSel(false); }}
            />
          )}
          {n > 0 && !showText && (
            <View style={[s.rail, { top: insets.top + 64 }]}>
              <Pressable style={[s.railBtn, showText && s.railOn]} onPress={() => { setShowText((v) => !v); setTextSel(true); setPlaying(false); }} accessibilityLabel={ar ? 'نص' : 'Texte'}>
                <Type size={24} color="#fff" strokeWidth={2.6} />
              </Pressable>
              <Pressable style={[s.railBtn, music && s.railOn]} onPress={() => setLibOpen(true)} accessibilityLabel={ar ? 'موسيقى' : 'Musique'}>
                <Music size={24} color="#fff" strokeWidth={2.6} />
              </Pressable>
              <Pressable style={s.railBtn} onPress={addSticker} accessibilityLabel={ar ? 'صورة' : 'Autocollant'}>
                <ImagePlus size={24} color="#fff" strokeWidth={2.6} />
              </Pressable>
              <Pressable style={[s.railBtn, drawing && s.railOn]} onPress={toggleDraw} accessibilityLabel={ar ? 'رسم' : 'Dessin'}>
                <Pencil size={24} color="#fff" strokeWidth={2.6} />
              </Pressable>
              <Pressable style={[s.railBtn, rotBusy && s.railOff]} onPress={rotate} disabled={rotBusy} accessibilityLabel={ar ? 'تدوير' : 'Rotation'}>
                <RotateCw size={24} color="#fff" strokeWidth={2.6} />
              </Pressable>
              <Pressable style={s.railBtn} onPress={() => patch({ dur: DURS[(DURS.indexOf(item.dur) + 1) % DURS.length] })} accessibilityLabel={ar ? 'مدة' : 'Durée'}>
                <Text style={s.railDur}>{item.dur}s</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {drawing && (
        <View style={[s.drawBar, { bottom: 110 + insets.bottom + rows * ROW }]}>
          {DRAW_COLORS.map((c) => (
            <Pressable key={c} onPress={() => setColor(c)} style={[s.swatch, { backgroundColor: c }, color === c && s.swatchOn]} />
          ))}
          <Pressable style={s.railBtn} onPress={undoStroke} accessibilityLabel={ar ? 'تراجع' : 'Annuler le trait'}>
            <Undo2 size={24} color="#fff" strokeWidth={2.6} />
          </Pressable>
          <Pressable style={s.okBtn} onPress={toggleDraw}><Text style={s.okTxt}>{ar ? 'تم' : 'OK'}</Text></Pressable>
        </View>
      )}


      {music && (
        <View style={[s.musicChip, { top: insets.top + 56 }]}>
          <Music size={16} color={colors.primaryDark} />
          <Text style={s.musicTxt} numberOfLines={1}>{music.name}</Text>
          <Pressable onPress={removeMusic} hitSlop={10} accessibilityLabel={ar ? 'retirer la musique' : 'Retirer la musique'}>
            <X size={16} color={colors.muted} />
          </Pressable>
        </View>
      )}

      {/* Grille de vignettes : glisser pour réordonner */}
      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 84 + insets.bottom, height: rows * ROW, display: showText ? 'none' : 'flex' }}>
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

      <MusicSheet visible={libOpen} onClose={() => setLibOpen(false)} onPick={pickTrack} ar={ar} />

      <ReelPublishSheet data={pubData} player={null} onClose={() => setPubData(null)} />

      <Pressable style={[s.btn, { bottom: insets.bottom + 12 }, !n && { opacity: 0.5 }, showText && { display: 'none' }]} onPress={next} disabled={!n}>
        <Text style={s.btnTxt}>{ar ? 'التالي' : 'Suivant'}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  previewWrap: { flex: 1 },
  preview: { flex: 1, overflow: 'hidden', backgroundColor: '#000' },
  empty: { color: '#fff', textAlign: 'center', marginTop: 200 },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 12 },
  overlayTxt: { color: '#fff', fontWeight: '800', fontSize: 20, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4 },
  back: { position: 'absolute', zIndex: 20 },
  playBtn: { position: 'absolute', left: '50%', marginLeft: -18, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  rail: { position: 'absolute', right: 10, top: 12, gap: 10, alignItems: 'center' },
  railBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  railOn: { backgroundColor: colors.primary },
  railOff: { opacity: 0.35 },
  railDur: { color: '#fff', fontWeight: '900', fontSize: 15, textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4 },
  drawBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 10 },
  swatch: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.primaryDark },
  okBtn: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  okTxt: { color: '#fff', fontWeight: '800' },
  musicChip: { position: 'absolute', top: 14, flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'center', maxWidth: '90%', backgroundColor: colors.white, borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingVertical: 7, paddingHorizontal: 14 },
  musicTxt: { color: colors.text, fontWeight: '700', fontSize: 13, flexShrink: 1 },
  counter: { position: 'absolute', right: 16, color: '#fff', fontSize: 12, fontWeight: '700' },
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
  textEdit: { position: 'absolute', left: 16, right: 16, color: '#fff', fontWeight: '800', textAlign: 'center', backgroundColor: 'transparent', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4, padding: 0 },
  btn: { position: 'absolute', left: 16, right: 16, backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
