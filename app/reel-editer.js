// Reel, étape 2 : vidéo plein écran. Outils : montage (début et fin), texte à glisser, dessin, rotation.
// Barre du haut comme WhatsApp : fermer à gauche ; tourner, dessiner et texte à droite. Envoi à l'étape suivante.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Keyboard, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { preparePhoto } from '../src/photos';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ImagePlus from 'lucide-react-native/icons/image-plus';
import Music from 'lucide-react-native/icons/music';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import Search from 'lucide-react-native/icons/search';
import Pencil from 'lucide-react-native/icons/pencil';
import Repeat from 'lucide-react-native/icons/repeat';
import RotateCw from 'lucide-react-native/icons/rotate-cw';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Type from 'lucide-react-native/icons/type';
import Undo2 from 'lucide-react-native/icons/undo-2';
import Volume2 from 'lucide-react-native/icons/volume-2';
import VolumeX from 'lucide-react-native/icons/volume-x';
import X from 'lucide-react-native/icons/x';
import { rotStyle } from '../src/reelRot';
import { musicDataUrl, uploadVideo, lastStep, clearStep, makePoster } from '../src/media';
import { clearDraft, getDraft, setMusic } from '../src/reelDraft';
import BackButton from '../src/components/BackButton';
import * as DocumentPicker from 'expo-document-picker';
import { useAudioPlayer } from 'expo-audio';
import { api, mediaUrl } from '../src/api';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useLang } from '../src/i18n';
import { colors } from '../src/theme';
import { StickerView } from '../src/overlays';
import { mark, getMarks, SHOW_TIMING } from '../src/timing';
import { TextModeBar, TEXT_BAR_H, textStyleOf, useKeyboardHeight } from '../src/textMode';
import ReelPublishSheet from '../src/components/ReelPublishSheet';

const MIN_SEC = 1;
const MAX_SEC = 60; // durée maximale d'un reel, poignées comprises
const COLORS = ['#ffffff', '#e11d48', '#facc15', '#22c55e', '#3b82f6'];
const TEXT_COLORS = ['#ffffff', '#000000', '#e11d48', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];
const clamp = (v) => Math.min(0.95, Math.max(0.05, v));
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const fmt = (s) => { const x = Math.round(s); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); };

export default function ReelEditer() {
  const { uri, dur, full } = useLocalSearchParams();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const insets = useSafeAreaInsets();
  const total = Math.max(MIN_SEC, Math.round(Number(dur) || 60));

  const [overlay, setOverlay] = useState('');
  const [textSize, setTextSize] = useState(1); // taille du texte (× 28 px)
  const [editing, setEditing] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [color, setColor] = useState(COLORS[0]);
  const [textColor, setTextColor] = useState('#ffffff'); // couleur du texte
  const [textFont, setTextFont] = useState('classic');
  const [textAlign, setTextAlign] = useState('center');
  const [textBg, setTextBg] = useState(false);
  const kb = useKeyboardHeight();
  const inputRef = useRef(null);
  const [strokes, setStrokes] = useState([]);
  const [pos, setPos] = useState({ x: 0.5, y: 0.5 }); // texte, en fraction de l'écran
  const [dragging, setDragging] = useState(false); // texte en train d'être déplacé : corbeille visible
  const [rot, setRot] = useState(0);
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(true);
  const pausedRef = useRef(false); // pause demandée par l'utilisateur : la boucle ne relance pas la vidéo
  const focusedRef = useRef(true); // écran visible : hors écran (aperçu), la boucle ne relance plus rien
  const [speed, setSpeed] = useState(1);
  const [repeat, setRepeat] = useState(true);
  const [stickers, setStickers] = useState([]); // images posées : { id, u, x, y, s }
  const [stkSel, setStkSel] = useState(null);
  const [pendingMusic, setPendingMusic] = useState(null); // { uri, name, data } : à écouter avant de choisir
  const [previewOn, setPreviewOn] = useState(false);
  const [libOpen, setLibOpen] = useState(false);
  // Feuille de musique : se ferme en glissant la poignée ou l'en-tête vers le bas (comme la feuille des photos)
  const libTy = useRef(new Animated.Value(0)).current;
  const libCloseRef = useRef(null);
  const libDrag = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (g.dy > 0) libTy.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 120 || g.vy > 0.9) {
        Animated.timing(libTy, { toValue: 800, duration: 180, useNativeDriver: true }).start(() => { libTy.setValue(0); if (libCloseRef.current) libCloseRef.current(); });
      } else {
        Animated.spring(libTy, { toValue: 0, useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => { Animated.spring(libTy, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;
  const [libQ, setLibQ] = useState('');
  const [lib, setLib] = useState(null); // morceaux de la bibliothèque
  const [playingId, setPlayingId] = useState(null);
  const shown = (lib || []).filter((t) => !libQ.trim() || (t.title + ' ' + t.artist).toLowerCase().includes(libQ.trim().toLowerCase()));
  const [music, setMusicState] = useState(null); // { uri, name } ; le fichier est gardé dans le brouillon
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [range, setRange] = useState({ start: 0, end: Math.min(total, MAX_SEC) }); // montage, en secondes (60 s au plus)
  const [tlW, setTlW] = useState(0);
  // Curseur blanc : point où la lecture commence, à l'intérieur de la zone jaune
  const [cue, setCue] = useState(0);
  const cueC = Math.min(Math.max(range.start, cue), Math.max(range.start, range.end - MIN_SEC));

  // L'aperçu se lit dans le fichier du téléphone ; la minute choisie n'est envoyée qu'au bouton « Suivant »
  const [sending, setSending] = useState(false);
  // Si l'appli s'est fermée pendant un envoi, on affiche la dernière étape atteinte (diagnostic)
  useEffect(() => {
    lastStep().then((st) => {
      if (!st || Date.now() - st.at > 30 * 60 * 1000) return;
      Alert.alert('Envoi précédent interrompu', 'Dernière étape atteinte : ' + st.s);
      clearStep();
    });
  }, []);
  const [upPct, setUpPct] = useState(0);
  const player = useVideoPlayer(uri ? String(uri) : null, (p) => { p.loop = false; p.muted = false; p.play(); });
  useEffect(() => { try { player.muted = muted; } catch {} }, [player, muted]);
  useEffect(() => { try { player.playbackRate = speed; } catch {} }, [player, speed]);
  useEffect(() => {
    const sub = player.addListener('playingChange', ({ isPlaying }) => setPlaying(isPlaying));
    return () => sub.remove();
  }, [player]);
  function togglePlay() {
    try {
      if (playing) { pausedRef.current = true; player.pause(); setPlaying(false); try { musicPlayer && musicPlayer.pause(); } catch {} }
      else { pausedRef.current = false; player.play(); setPlaying(true); try { if (music && musicPlayer && musicOn) { musicPlayer.seekTo(musicStartRef.current); musicPlayer.play(); } } catch {} }
    } catch {}
  }
  const musicPlayer = useAudioPlayer(music ? music.uri : null);
  const musicPlayerRef = useRef(musicPlayer); musicPlayerRef.current = musicPlayer;
  // Réglages audio : musique coupée ou non, volume, portion choisie (début et fin, en secondes)
  const [musicOn, setMusicOn] = useState(true);
  const [musicVol, setMusicVol] = useState(1);
  const [musicStart, setMusicStart] = useState(0);
  // La portion dure autant que la vidéo recadrée : la boucle du fil reste propre
  const musicLen = Math.max(0, range.end - range.start);
  const musicEnd = music && musicLen > 0 ? musicStart + musicLen : 0;
  const [musicDur, setMusicDur] = useState(0);
  const musicStartRef = useRef(0); musicStartRef.current = musicStart;
  const musicEndRef = useRef(0); musicEndRef.current = musicEnd;
  const musicOnRef = useRef(true); musicOnRef.current = musicOn;
  useEffect(() => { try { if (musicPlayer) musicPlayer.volume = musicOn ? musicVol : 0; } catch {} }, [musicPlayer, musicOn, musicVol]);
  // Fin de la portion : on revient au début ; la durée du morceau sert aux réglages
  useEffect(() => {
    if (!musicPlayer || !music) return undefined;
    const sub = musicPlayer.addListener('playbackStatusUpdate', (st) => {
      if (st && st.duration) setMusicDur(st.duration);
      if (st && st.playing && musicEndRef.current > 0 && st.currentTime >= musicEndRef.current) { try { musicPlayer.seekTo(musicStartRef.current); } catch {} }
    });
    return () => sub.remove();
  }, [musicPlayer, music]);
  // Les réglages vont dans le brouillon : l'aperçu final les envoie avec le reel
  useEffect(() => {
    if (!music) return;
    setMusic({ ...getDraft().music, start: musicStart, end: musicEnd, vol: musicOn ? musicVol : 0 });
  }, [music, musicStart, musicEnd, musicVol, musicOn]);
  function resetMusicCtl() { setMusicOn(true); setMusicVol(1); setMusicStart(0); setMuted(true); }
  // Changer le début : la musique repart de ce passage si elle joue
  useEffect(() => { try { if (musicPlayer && music && playing && musicOnRef.current) musicPlayer.seekTo(musicStart); } catch {} }, [musicStart]);
  // La musique suit l'écran et la vidéo : elle s'arrête quand on passe à l'aperçu, et ne repart au retour que si la vidéo tournait
  useFocusEffect(useCallback(() => {
    if (!musicPlayer || !music) return undefined;
    try { musicPlayer.loop = true; if (player.playing && !pausedRef.current && musicOnRef.current) { musicPlayer.seekTo(musicStartRef.current); musicPlayer.play(); } } catch {}
    return () => { try { musicPlayer.pause(); } catch {} };
  }, [musicPlayer, music, player]));
  useEffect(() => { clearDraft(); }, []);
  const previewPlayer = useAudioPlayer(pendingMusic ? pendingMusic.uri : null);
  useEffect(() => {
    setPreviewOn(false);
    return () => { try { previewPlayer.pause(); } catch {} };
  }, [previewPlayer, pendingMusic]);
  function togglePreview() {
    try {
      if (previewOn) { previewPlayer.pause(); setPreviewOn(false); } else { previewPlayer.loop = true; previewPlayer.play(); setPreviewOn(true); }
    } catch {}
  }
  // Quitter l'éditeur (étape suivante, retour) : la vidéo s'arrête, sinon elle continue en arrière-plan
  useFocusEffect(useCallback(() => {
    focusedRef.current = true;
    return () => { focusedRef.current = false; try { player.pause(); } catch {} };
  }, [player]));
  // Aperçu noir : on n'affiche la vidéo qu'une fois le fichier prêt (le son marchait déjà), et on la remonte à chaque nouvelle vidéo
  const [videoReady, setVideoReady] = useState(false);
  // Bande jaune : quelques images de la vidéo, générées en local et affichées au fur et à mesure
  const [thumbs, setThumbs] = useState([]);
  useEffect(() => {
    setThumbs([]);
    if (!videoReady || !uri || !total) return undefined;
    let alive = true;
    (async () => {
      try {
        const n = 8;
        const times = Array.from({ length: n }, (_, i) => (total * (i + 0.5)) / n);
        const list = await player.generateThumbnailsAsync(times);
        for (const t of list) {
          if (!alive) return;
          const img = await ImageManipulator.manipulate(t).resize({ width: 160 }).renderAsync();
          const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.6 });
          if (alive) setThumbs((cur) => [...cur, out.uri]);
        }
      } catch {}
    })();
    return () => { alive = false; };
  }, [videoReady, uri]);
  const [frameReady, setFrameReady] = useState(false); // première image affichée
  useEffect(() => { setFrameReady(false); }, [uri]);
  useEffect(() => { mark('éditeur monté'); }, []);
  useEffect(() => { if (videoReady) mark('lecteur prêt'); }, [videoReady]);
  useEffect(() => { if (frameReady) mark('première image'); }, [frameReady]);
  useEffect(() => { if (thumbs.length === 8) mark('miniatures prêtes'); }, [thumbs.length]);
  useEffect(() => {
    setVideoReady(false);
    const ok = () => setVideoReady(true);
    if (player.status === 'readyToPlay') ok();
    const sub = player.addListener('statusChange', ({ status }) => { if (status === 'readyToPlay' || status === 'error') ok(); });
    const t = setTimeout(ok, 1500); // secours si l'événement ne vient pas
    return () => { sub.remove(); clearTimeout(t); };
  }, [player, uri]);

  // Lecture seulement sur le montage choisi : on revient au début quand on sort de la plage
  const playerRef = useRef(player); playerRef.current = player;
  const rRef = useRef(range); rRef.current = range;
  const cueRef = useRef(cueC); cueRef.current = cueC;
  // Curseur : suit la position du lecteur (événement timeUpdate), déplacement lissé
  const headFrac = useRef(new Animated.Value(0)).current;
  function showHead(sec, smooth) {
    const v = Math.min(1, Math.max(0, sec / total));
    if (smooth) Animated.timing(headFrac, { toValue: v, duration: 120, useNativeDriver: false }).start();
    else headFrac.setValue(v);
  }
  useEffect(() => { showHead(cueC); }, [cueC]);
  const headX = headFrac.interpolate({ inputRange: [0, 1], outputRange: [0, Math.max(1, tlW)] });
  // Fin du fichier ou arrêt inattendu : on revient au curseur et on repart (la pause volontaire reste respectée)
  useEffect(() => {
    const sub = player.addListener('playToEnd', () => {
      if (pausedRef.current || !focusedRef.current) return;
      try { player.currentTime = cueRef.current; player.play(); } catch {}
      try { if (musicOnRef.current && musicPlayerRef.current) musicPlayerRef.current.seekTo(musicStartRef.current); } catch {}
    });
    return () => sub.remove();
  }, [player]);
  useEffect(() => {
    try { player.timeUpdateEventInterval = 0.1; } catch {}
    const sub = player.addListener('timeUpdate', (ev) => { if (focusedRef.current && player.playing) showHead(ev.currentTime, true); });
    return () => sub.remove();
  }, [player]);
  useEffect(() => {
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p || pausedRef.current || !focusedRef.current) return;
      const r = rRef.current;
      const c = cueRef.current;
      const stopped = p.status === 'readyToPlay' && !p.playing;
      if (p.currentTime >= r.end - 0.1 || p.currentTime < c - 0.3 || stopped) {
        p.currentTime = c;
        p.play();
      }
    }, 150);
    return () => clearInterval(id);
  }, []);

  // Poignées du montage : on part de la plage courante et on ajoute le glissement
  const grab = useRef(null);
  const tlRef = useRef(0); tlRef.current = tlW;
  function handle(which) {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => { grab.current = { ...rRef.current }; },
      onPanResponderMove: (_, g) => {
        if (!tlRef.current) return;
        const d = (g.dx / tlRef.current) * total;
        const g0 = grab.current;
        if (!g0) return;
        setRange(which === 'start'
          ? { start: Math.min(Math.max(0, g0.start + d, g0.end - MAX_SEC), g0.end - MIN_SEC), end: g0.end }
          : { start: g0.start, end: Math.max(Math.min(total, g0.end + d, g0.start + MAX_SEC), g0.start + MIN_SEC) });
      },
    });
  }
  const startPan = useMemo(() => handle('start'), [total]);
  const endPan = useMemo(() => handle('end'), [total]);
  // Zone jaune au milieu : on la déplace entière, sans changer sa durée (les poignées restent pour couper)
  const midGrab = useRef(null);
  const midPan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { midGrab.current = { ...rRef.current }; },
    onPanResponderMove: (_, g) => {
      const g0 = midGrab.current;
      if (!g0 || !tlRef.current) return;
      const len = g0.end - g0.start;
      const st = Math.min(Math.max(0, g0.start + (g.dx / tlRef.current) * total), total - len);
      setRange({ start: st, end: st + len });
    },
    onPanResponderRelease: () => { try { playerRef.current.currentTime = cueRef.current; } catch { /* lecteur pas prêt */ } },
  }), [total]);

  // Curseur : on choisit le point de départ de la lecture dans la zone jaune
  const cueGrab = useRef(0);
  const cuePan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { cueGrab.current = cueRef.current; },
    onPanResponderMove: (_, g) => {
      if (!tlRef.current) return;
      const r = rRef.current;
      const c = Math.min(Math.max(r.start, cueGrab.current + (g.dx / tlRef.current) * total), r.end - MIN_SEC);
      setCue(c);
      showHead(c);
      try { playerRef.current.currentTime = c; } catch { /* lecteur pas prêt */ }
    },
  }), [total]);

  // Texte à glisser sur l'écran
  const textStart = useRef(pos);
  const posRef = useRef(pos); posRef.current = pos; // lu au moment du geste : le geste garde le même gestionnaire
  const boxRef = useRef(box); boxRef.current = box;
  const textPan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { textStart.current = posRef.current; setDragging(true); },
    onPanResponderMove: (_, g) => {
      const b = boxRef.current;
      if (!b.w || !b.h) return;
      setPos({ x: clamp(textStart.current.x + g.dx / b.w), y: clamp(textStart.current.y + g.dy / b.h) });
    },
    onPanResponderRelease: (_, g) => {
      setDragging(false);
      const b = boxRef.current;
      // lâché sur la corbeille (bas, au centre) : le texte est supprimé
      const cx = (textStart.current.x * b.w) + g.dx;
      const cy = (textStart.current.y * b.h) + g.dy;
      if (b.h && Math.hypot(cx - b.w / 2, cy - (b.h - 262)) < 90) { setOverlay(''); setEditing(false); }
    },
    onPanResponderTerminate: () => setDragging(false),
  }), []);

  // Dessin au doigt : coordonnées normalisées (0..1) sur l'écran
  const colorRef = useRef(color); colorRef.current = color;
  const current = useRef(null);
  const norm = (e) => [clamp01(e.nativeEvent.locationX / boxRef.current.w), clamp01(e.nativeEvent.locationY / boxRef.current.h)];
  const drawPan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      current.current = { c: colorRef.current, w: 0.012, p: [norm(e)] };
      setStrokes((a) => [...a, current.current]);
    },
    onPanResponderMove: (e) => {
      if (!current.current) return;
      current.current = { ...current.current, p: [...current.current.p, norm(e)] };
      const next = current.current;
      setStrokes((a) => [...a.slice(0, -1), next]);
    },
    onPanResponderRelease: () => { current.current = null; },
  }), []);

  async function addMusic() {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
      if (r.canceled || !r.assets?.[0]) return;
      const a = r.assets[0];
      const data = await musicDataUrl(a.uri, a.mimeType);
      setPendingMusic({ uri: a.uri, name: a.name || 'Musique', data });
    } catch (e) {
      Alert.alert(ar ? 'تعذّر إضافة الموسيقى' : 'Musique impossible à ajouter', ar ? 'اختر ملفاً أقصر (حوالي دقيقة).' : 'Choisis un fichier plus court (environ une minute).');
    }
  }
  function closeLib() { setLibOpen(false); setPlayingId(null); }
  libCloseRef.current = closeLib;
  function openLib() {
    setLibOpen(true);
    setPlayingId(null);
    libTy.setValue(0);
    if (!lib) api.musicList().then((d) => setLib(d.tracks || [])).catch(() => setLib([]));
  }
  function pickTrack(t) {
    setMusic({ uri: mediaUrl(t.url), name: t.title, id: t.id });
    setMusicState({ uri: mediaUrl(t.url), name: t.title });
    resetMusicCtl();
    setLibOpen(false);
    setPlayingId(null);
  }
  function removeMusic() { setMusic(null); setMusicState(null); }
  function confirmMusic() {
    if (!pendingMusic) return;
    setMusic({ uri: pendingMusic.uri, data: pendingMusic.data });
    setMusicState({ uri: pendingMusic.uri, name: pendingMusic.name });
    resetMusicCtl();
    setPendingMusic(null);
  }
  function cancelMusic() { setPendingMusic(null); }
  const moveSticker = useCallback((id, p) => setStickers((l) => l.map((x) => (x.id === id ? { ...x, x: p.x, y: p.y } : x))), []);
  const resizeSticker = useCallback((id, sz) => setStickers((l) => l.map((x) => (x.id === id ? { ...x, s: sz } : x))), []);
  const removeSticker = (id) => { setStickers((l) => l.filter((x) => x.id !== id)); setStkSel(null); };
  async function addImage() {
    if (stickers.length >= 5) return;
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (r.canceled || !r.assets?.[0]) return;
      const data = await preparePhoto(r.assets[0], 720, 0.7);
      const up = await api.uploadMedia(data);
      if (!up?.url) throw new Error('no url');
      setStickers((l) => [...l, { id: 's' + Date.now(), u: up.url, x: 0.5, y: 0.5, s: 0.35 }]);
    } catch { Alert.alert(ar ? 'تعذّر إضافة الصورة' : "Impossible d'ajouter l'image"); }
  }

  // Envoi de la minute choisie (avec 3 essais) ; renvoie l'adresse /api/videos/ID
  async function sendClip(src, s, e, onPct = (p) => setUpPct(p)) {
    for (let tries = 1; ; tries++) {
      try { return await uploadVideo(src, onPct, Number(full) || total, { start: s, end: e }); }
      catch (err) {
        if (err.code === 'big' || tries >= 3) throw err;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }

  // Feuille de publication (vidéo déjà envoyée) : ouverte dans l'éditeur, sans changer d'écran
  const [pubData, setPubData] = useState(null);

  async function next() {
    if (sending) return;
    const wStart = Math.round(range.start), wEnd = Math.round(range.end);
    const start = Math.max(0, Math.round(cueC - wStart)); // position du début du reel dans la minute envoyée
    const len = Math.max(MIN_SEC, Math.round(range.end - cueC));
    // Rien n'est envoyé ici : la feuille s'ouvre tout de suite, l'envoi part au bouton « Publier »
    pausedRef.current = true;
    try { player.pause(); } catch {}
    try { musicPlayer && musicPlayer.pause(); } catch {}
    const draw = strokes.map((st) => ({ c: st.c, w: st.w, p: st.p.map((q) => [Math.round(q[0] * 1000) / 1000, Math.round(q[1] * 1000) / 1000]) }));
    setPubData({
      uri: String(uri), remote: null, previewStart: wStart, previewEnd: wEnd,
      upload: (onPct) => sendClip(String(uri), wStart, wEnd, onPct),
      // aperçu pris dans la vidéo envoyée, au point de départ enregistré : même image que la lecture
      makePoster: (remote) => (remote ? makePoster(mediaUrl(String(remote)), start) : makePoster(String(uri), cueC)).catch(() => ''),
      dur: len, start,
      overlay: overlay.trim(), overlayPos: pos, overlaySize: textSize, overlayColor: textColor, rotate: rot,
      draw, muted: !!muted, speed, repeat: !!repeat,
      stickers: stickers.map((t) => ({ u: t.u, x: Math.round(t.x * 1000) / 1000, y: Math.round(t.y * 1000) / 1000, s: t.s })),
    });
  }

  const hasText = !!overlay.trim();
  const dw = range.end - range.start;
  const left = total ? (range.start / total) * tlW : 0;
  const width = total ? (dw / total) * tlW : 0;

  return (
    <View style={s.root}>
      {/* Pas de glissement « retour » d'iPhone sur cet écran : il entrait en conflit avec la découpe et le déplacement du texte */}
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />

      {/* Vidéo plein écran, dessin et texte par-dessus */}
      <View style={s.preview} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {box.w > 0 && videoReady && !sending && <VideoView key={String(uri)} player={player} style={rotStyle(rot, box.w, box.h)} contentFit="cover" nativeControls={false} onFirstFrameRender={() => setFrameReady(true)} />}
        {box.w > 0 && !frameReady && <View style={[StyleSheet.absoluteFill, s.loadBg]} pointerEvents="none"><ActivityIndicator color="#0b0f0d" /></View>}
        {sending && <View style={s.upWait} pointerEvents="none"><Text style={s.upWaitTxt}>{ar ? `جارٍ تحضير الفيديو ${upPct}%` : `Préparation de la vidéo ${upPct}%`}</Text></View>}

        {strokes.length > 0 && (
          <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1 1" preserveAspectRatio="none" pointerEvents="none">
            {strokes.map((st, i) => (
              <Path key={i} d={st.p.map((q, j) => (j ? 'L' : 'M') + q[0] + ' ' + q[1]).join(' ')} stroke={st.c} strokeWidth={st.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </Svg>
        )}

        {drawing && <View style={StyleSheet.absoluteFill} {...drawPan.panHandlers} />}

        {dragging && (
          <View pointerEvents="none" style={s.trash}>
            <Trash2 size={28} color="#fff" />
          </View>
        )}

        {box.w > 0 && !drawing && stickers.map((st) => (
          <StickerView key={st.id} st={st} box={box} selected={stkSel === st.id} onSelect={setStkSel} onMove={moveSticker} onResize={resizeSticker} onRemove={removeSticker} />
        ))}

        {hasText && box.w > 0 && !drawing && (
          <View {...textPan.panHandlers} style={[s.textBox, { width: box.w * 0.8, left: pos.x * box.w - box.w * 0.4, top: pos.y * box.h - 28 }]}>
            <Text style={textStyleOf(textFont, 28 * textSize, textColor, textAlign, textBg)}>{overlay}</Text>
          </View>
        )}
      </View>

      {/* Barre du haut */}
      <View style={[s.topBar, editing && { display: 'none' }, { top: insets.top + 8, justifyContent: ar ? 'flex-end' : 'flex-start' }]} pointerEvents="box-none">
        <BackButton small />
        {SHOW_TIMING ? <Text pointerEvents="none" style={s.timingTxt}>{getMarks()}</Text> : null}
      </View>

      <Modal visible={libOpen} transparent animationType="slide" onRequestClose={closeLib}>
        <View style={s.libBackdrop}>
          <Pressable style={s.libScrimFill} onPress={closeLib} />
          <Animated.View style={[s.libSheet, { transform: [{ translateY: libTy }] }]}>
            <View {...libDrag.panHandlers}>
            <View style={s.libHandle} />
            <View style={s.libHead}>
              <Text style={s.libTitle}>{ar ? 'إضافة موسيقى' : 'Ajouter de la musique'}</Text>
              <Pressable style={s.libClose} onPress={closeLib} hitSlop={12} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'}>
                <X size={20} color="#1d2b24" />
              </Pressable>
            </View>
            </View>
            <View style={s.libSearch}>
              <Search size={18} color="#6b7a72" />
              <TextInput style={s.libSearchIn} placeholder={ar ? 'بحث' : 'Rechercher…'} placeholderTextColor="#6b7a72" value={libQ} onChangeText={setLibQ} />
            </View>
            <View style={s.libTabs}>
              <View style={s.libTab}>
                <Text style={[s.libTabTxt, s.libTabOn]}>{ar ? 'المكتبة' : 'Bibliothèque'}</Text>
                <View style={s.libTabLine} />
              </View>
              <Pressable style={s.libTab} onPress={() => { closeLib(); setTimeout(addMusic, 500); }}>
                <Text style={s.libTabTxt}>{ar ? 'من الجهاز' : "Depuis l'appareil"}</Text>
              </Pressable>
            </View>
            <Text style={s.libSection}>{ar ? 'رائج' : 'Tendance'}</Text>
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 30 }}>
              {lib === null ? <ActivityIndicator color={colors.primary} /> : !shown.length ? <View style={s.libEmptyWrap}><Music size={30} color="#9aa79f" /><Text style={s.libEmpty}>{ar ? 'لا توجد موسيقى' : 'Aucun morceau trouvé'}</Text></View> : shown.map((t) => (
                <TrackRow key={t.id} t={t} ar={ar} playing={playingId === t.id} onPlay={() => setPlayingId(playingId === t.id ? null : t.id)} onUse={() => pickTrack(t)} />
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {pendingMusic && (
        <View style={[s.previewBar, { top: insets.top + 110 }]}>
          <Text style={s.musicTxt} numberOfLines={1}>{pendingMusic.name}</Text>
          <View style={s.previewRow}>
            <Pressable style={s.round} onPress={togglePreview} accessibilityLabel={ar ? 'استماع' : 'Écouter'}>
              {previewOn ? <Pause size={24} color="#fff" strokeWidth={2.6} /> : <Play size={24} color="#fff" strokeWidth={2.6} />}
            </Pressable>
            <Pressable style={s.previewBtn} onPress={cancelMusic}><Text style={s.previewTxt}>{ar ? 'إلغاء' : 'Annuler'}</Text></Pressable>
            <Pressable style={[s.previewBtn, s.previewOk]} onPress={confirmMusic}><Text style={s.previewTxt}>{ar ? 'استخدام' : 'Utiliser'}</Text></Pressable>
          </View>
        </View>
      )}

      {music && !libOpen && !pendingMusic && !editing && !drawing && (
        <Pressable style={[s.musicChip, { top: insets.top + 64 }]} onPress={openLib} accessibilityLabel={ar ? 'إضافة موسيقى' : 'Ajouter de la musique'}>
          <Music size={15} color="#fff" />
          <Text style={s.musicTxt} numberOfLines={1}>{music ? music.name : (ar ? 'إضافة موسيقى' : 'Ajouter de la musique')}</Text>
          {!!music && (
            <Pressable onPress={removeMusic} hitSlop={10} accessibilityLabel={ar ? 'إزالة الموسيقى' : 'Retirer la musique'}>
              <X size={15} color="#fff" />
            </Pressable>
          )}
        </Pressable>
      )}

      {/* Outils latéraux (style Snap) */}
      {!editing && !drawing && (
        <View style={[s.sideTools, { top: insets.top + 72 }]} pointerEvents="box-none">
          <Pressable style={s.sideBtn} onPress={() => setRot((r) => (r + 90) % 360)} accessibilityLabel={ar ? 'تدوير' : 'Tourner'}>
            <RotateCw size={24} color="#fff" strokeWidth={2.6} />
          </Pressable>
          <Pressable style={[s.sideBtn, drawing && s.roundOn]} onPress={() => { setDrawing((d) => !d); setEditing(false); }} accessibilityLabel={ar ? 'رسم' : 'Dessiner'}>
            <Pencil size={24} color="#fff" strokeWidth={2.6} />
          </Pressable>
          <Pressable style={[s.sideBtn, editing && s.roundOn]} onPress={() => { setEditing((e) => !e); setDrawing(false); }} accessibilityLabel={ar ? 'نص' : 'Texte'}>
            <Type size={22} color="#fff" />
          </Pressable>
          <Pressable style={[s.sideBtn, muted && s.roundOn]} onPress={() => setMuted((m) => !m)} accessibilityLabel={ar ? 'كتم الصوت' : 'Couper le son'}>
            {muted ? <VolumeX size={24} color="#fff" strokeWidth={2.6} /> : <Volume2 size={24} color="#fff" strokeWidth={2.6} />}
          </Pressable>
          <Pressable style={s.sideBtn} onPress={() => setSpeed((v) => (v === 1 ? 0.5 : v === 0.5 ? 2 : 1))} accessibilityLabel={ar ? 'السرعة' : 'Vitesse'}>
            <Text style={s.toolTxt}>{speed}×</Text>
          </Pressable>
          <Pressable style={[s.sideBtn, !repeat && s.roundOn]} onPress={() => setRepeat((v) => !v)} accessibilityLabel={ar ? 'تكرار' : 'Répéter'}>
            <Repeat size={24} color="#fff" strokeWidth={2.6} />
          </Pressable>
          <Pressable style={[s.sideBtn, !!music && s.roundOn]} onPress={openLib} accessibilityLabel={ar ? 'موسيقى' : 'Ajouter de la musique'}>
            <Music size={24} color="#fff" strokeWidth={2.6} />
          </Pressable>
          <Pressable style={s.sideBtn} onPress={addImage} accessibilityLabel={ar ? 'إضافة صورة' : 'Ajouter une image'}>
            <ImagePlus size={24} color="#fff" strokeWidth={2.6} />
          </Pressable>
        </View>
      )}

      {/* Saisie du texte : barre façon TikTok au-dessus du clavier */}
      {editing && (
        <>
          <TextInput
            ref={inputRef}
            style={[s.textEdit, { bottom: kb + TEXT_BAR_H + 12, maxHeight: box.h - kb - TEXT_BAR_H - insets.top - 16 }, textStyleOf(textFont, 28 * textSize, textColor, textAlign, textBg)]}
            value={overlay}
            onChangeText={setOverlay}
            maxLength={120}
            autoFocus
            multiline
            placeholderTextColor="rgba(255,255,255,0.6)"
            placeholder={ar ? 'اكتب النص هنا' : 'Écrivez votre texte'}
          />
          <TextModeBar
            ar={ar} top={insets.top + 8} kb={kb} inputRef={inputRef}
            font={textFont} onFont={setTextFont}
            color={textColor} onColor={setTextColor}
            align={textAlign} onAlign={setTextAlign}
            bg={textBg} onBg={setTextBg}
            size={textSize} onSize={setTextSize}
            onDone={() => setEditing(false)}
          />
        </>
      )}

      {/* Mode dessin : couleurs et annulation */}
      {drawing && (
        <View style={[s.panel, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={s.swatches}>
            {COLORS.map((c) => (
              <Pressable key={c} onPress={() => setColor(c)} style={[s.swatch, { backgroundColor: c }, color === c && s.swatchOn]} />
            ))}
          </View>
          <Pressable style={s.round} onPress={() => setStrokes((a) => a.slice(0, -1))} accessibilityLabel={ar ? 'تراجع' : 'Annuler le trait'}>
            <Undo2 size={24} color="#fff" strokeWidth={2.6} />
          </Pressable>
          <Pressable style={s.ok} onPress={() => setDrawing(false)}><Text style={s.okTxt}>{ar ? 'تم' : 'OK'}</Text></Pressable>
        </View>
      )}

      {/* Bas : montage et envoi */}
      {!editing && !drawing && (
        <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={s.timelineWrap}>
            <View style={s.timeLabels}>
              <Pressable style={s.midPlay} onPress={togglePlay} accessibilityLabel={playing ? (ar ? 'إيقاف مؤقت' : 'Pause') : (ar ? 'تشغيل' : 'Lecture')} hitSlop={10}>
                {playing ? <Pause size={18} color="#fff" fill="#fff" /> : <Play size={18} color="#fff" fill="#fff" />}
              </Pressable>
            </View>
            <View style={s.selLabels}>
              <Text style={[s.selTxt, { left: left + width / 2, width: 70, marginLeft: -35 }]}>{Math.round(dw)}s</Text>
              <Text style={[s.selTxt, { left }]}>{fmt(range.start)}</Text>
              <Text style={[s.selTxt, { left: left + width }]}>{fmt(range.end)}</Text>
            </View>
            <View style={s.timeline} onLayout={(e) => setTlW(e.nativeEvent.layout.width)}>
              <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', borderRadius: 8, overflow: 'hidden' }]} pointerEvents="none">
                {thumbs.map((u) => <Image key={u} source={{ uri: u }} style={{ flex: 1, height: '100%' }} contentFit="cover" />)}
              </View>
              <View style={s.tlDim} />
              <View style={[s.tlSel, { left, width: Math.max(14, width) }]} {...midPan.panHandlers}>
                <View style={s.handle} {...startPan.panHandlers}><Text style={s.chev}>‹</Text></View>
                <View style={[s.handle, s.handleEnd]} {...endPan.panHandlers}><Text style={s.chev}>›</Text></View>
              </View>
              <Animated.View style={[s.cueHit, { transform: [{ translateX: Animated.add(headX, -18) }] }]} {...cuePan.panHandlers}>
                <View style={s.cueLine} />
              </Animated.View>
            </View>
            <View style={s.ruler}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Text key={i} style={[s.rulerTxt, { left: (i / 4) * tlW }]}>{fmt((total * i) / 4)}</Text>
              ))}
            </View>
          </View>
          {!!music && (
            <View style={s.audioBar}>
              <Pressable style={[s.audioOn, !musicOn && s.audioOff]} onPress={() => setMusicOn((v) => !v)} accessibilityLabel={musicOn ? (ar ? 'إيقاف الموسيقى' : 'Couper la musique') : (ar ? 'تشغيل الموسيقى' : 'Remettre la musique')}>
                <Music size={15} color="#fff" />
                <Text style={s.audioOnTxt}>{musicOn ? (ar ? 'الموسيقى' : 'Musique') : (ar ? 'مكتومة' : 'Coupée')}</Text>
              </Pressable>
              <Stepper label={ar ? 'الصوت' : 'Volume'} value={Math.round(musicVol * 100) + '%'} onMinus={() => setMusicVol((v) => Math.max(0, Math.round((v - 0.1) * 10) / 10))} onPlus={() => setMusicVol((v) => Math.min(1, Math.round((v + 0.1) * 10) / 10))} />
              <Stepper label={ar ? 'البداية' : 'Début'} value={fmt(musicStart)} onMinus={() => setMusicStart((v) => Math.max(0, v - 1))} onPlus={() => setMusicStart((v) => (musicDur ? Math.min(Math.max(0, musicDur - musicLen), v + 1) : v + 1))} />
            </View>
          )}
          <View style={s.row}>
            <Text style={s.hint} numberOfLines={2}>
              {hasText ? (ar ? 'اسحب النص لتحديد مكانه' : 'Glissez le texte pour le placer') : (ar ? 'اسحب الطرفين لتقطيع الفيديو' : 'Déplacez le curseur blanc pour choisir où commencer')}
            </Text>
            <Pressable style={s.send} onPress={next} accessibilityLabel={ar ? 'التالي' : 'Suivant'}>
              <ArrowRight size={26} color="#fff" />
            </Pressable>
          </View>
        </View>
      )}
      <ReelPublishSheet data={pubData} player={player} onClose={() => { setPubData(null); pausedRef.current = false; }} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  preview: { flex: 1, backgroundColor: '#fff' }, // hauteur 0 avant (aperçu blanc)
  upWait: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  upWaitTxt: { color: '#111', fontWeight: '700', fontSize: 15 },
  textEdit: { position: 'absolute', left: 16, right: 16, color: '#fff', fontWeight: '800', textAlign: 'center', backgroundColor: 'transparent', padding: 0 },
  textBox: { position: 'absolute', alignItems: 'center', justifyContent: 'center', padding: 16 },
  trash: { position: 'absolute', bottom: 230, left: '50%', marginLeft: -32, width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(225,29,72,0.9)', alignItems: 'center', justifyContent: 'center', zIndex: 30 },
  textPanel: { position: 'absolute', left: 16, right: 16, gap: 10, padding: 12, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.75)' },
  textRow: { flexDirection: 'row' },
  textSwatches: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  textInput: { flex: 1, backgroundColor: '#1f2937', color: '#fff', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 18, textAlign: 'center', maxHeight: 120 },
  sideTools: { position: 'absolute', right: 10, gap: 12, alignItems: 'center' },
  loadBg: { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  audioBar: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  audioOn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: colors.primary },
  audioOff: { backgroundColor: 'rgba(255,255,255,0.2)' },
  audioOnTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },
  stepper: { alignItems: 'center', gap: 2 },
  stepLbl: { color: '#d1d5db', fontSize: 11, fontWeight: '600' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  stepBtnTxt: { color: '#fff', fontSize: 18, fontWeight: '700', lineHeight: 20 },
  stepVal: { color: '#fff', fontSize: 12, fontWeight: '700', minWidth: 44, textAlign: 'center' },
  musicChip: { position: 'absolute', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 18, paddingHorizontal: 14, height: 36, maxWidth: '75%', zIndex: 5 },
  musicTxt: { color: '#fff', fontWeight: '700', fontSize: 13 },
  libHandle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#d6d0c4', marginBottom: 14 },
  libBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  libScrimFill: { flex: 1 },
  libSheet: { height: '74%', backgroundColor: '#faf6ee', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10 },
  libHead: { height: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  libTitle: { fontSize: 19, fontWeight: '800', color: '#1d2b24', textAlign: 'center' },
  libClose: { position: 'absolute', right: 0, top: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: '#ece6d8', alignItems: 'center', justifyContent: 'center' },
  libSearch: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ece6d8', borderRadius: 22, paddingHorizontal: 14, height: 44, marginBottom: 14 },
  libSearchIn: { flex: 1, fontSize: 15, color: '#1d2b24' },
  libTabs: { flexDirection: 'row', justifyContent: 'center', gap: 36, borderBottomWidth: 1, borderBottomColor: '#e2dccd', marginBottom: 6 },
  libTab: { paddingBottom: 10 },
  libTabTxt: { fontSize: 16, fontWeight: '700', color: '#6b7a72', textAlign: 'center' },
  libTabOn: { color: '#1d2b24' },
  libTabLine: { height: 3, width: 40, borderRadius: 2, backgroundColor: colors.primary, marginTop: 8, alignSelf: 'center' },
  libSection: { fontSize: 13, fontWeight: '700', letterSpacing: 1, color: '#6b7a72', marginVertical: 12, textAlign: 'center' },
  libEmptyWrap: { alignItems: 'center', gap: 10, paddingVertical: 36 },
  libEmpty: { color: '#6b7a72', textAlign: 'center', fontSize: 15 },
  trackRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  trackThumb: { width: 54, height: 54, borderRadius: 10, backgroundColor: '#f6e3d8', alignItems: 'center', justifyContent: 'center' },
  trackTitle: { fontSize: 16, fontWeight: '700', color: '#1d2b24' },
  trackSub: { fontSize: 13, color: '#6b7a72', marginTop: 2 },
  trackUse: { paddingHorizontal: 16, height: 34, borderRadius: 17, backgroundColor: '#e7ece8', alignItems: 'center', justifyContent: 'center' },
  trackUseTxt: { fontWeight: '700', color: colors.primary, fontSize: 14 },
  previewBar: { position: 'absolute', alignSelf: 'center', width: '86%', backgroundColor: 'rgba(0,0,0,0.78)', borderRadius: 16, padding: 14, gap: 10, zIndex: 9 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewBtn: { flex: 1, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  previewOk: { backgroundColor: '#2f7d4f' },
  previewTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  textTools: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  toolBtn: { minWidth: 48, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  toolTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  overlay: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 6 },
  timingTxt: { position: 'absolute', top: 110, left: 12, right: 12, zIndex: 6, color: '#fff', fontSize: 11, backgroundColor: 'rgba(0,0,0,0.6)', padding: 6, borderRadius: 6 },
  topBar: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 5 },
  topRight: { flexDirection: 'row', gap: 10 },
  round: { width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(0,0,0,0.25)', alignItems: 'center', justifyContent: 'center' },
  midPlay: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  roundOn: { backgroundColor: colors.primary },
  sideBtn: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }, // colonne de droite : icônes nues, sans cercle (style TikTok)
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 36, paddingTop: 12, gap: 12, backgroundColor: 'rgba(0,0,0,0.35)' },
  timelineWrap: { gap: 4 },
  timeLabels: { flexDirection: 'row', justifyContent: 'center' },
  timeTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  selLabels: { height: 18, marginBottom: 4 },
  selTxt: { position: 'absolute', top: 0, width: 60, marginLeft: -30, textAlign: 'center', color: '#fff', fontSize: 12, fontWeight: '700' },
  ruler: { height: 16, marginTop: 4 },
  rulerTxt: { position: 'absolute', top: 0, width: 44, marginLeft: -22, textAlign: 'center', color: 'rgba(255,255,255,0.7)', fontSize: 11 },
  timeline: { height: 72, borderRadius: 8, backgroundColor: '#1f2937', justifyContent: 'center' }, // pas de overflow hidden : le curseur dépasse la bande
  tlDim: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 8 },
  tlSel: { position: 'absolute', top: 0, bottom: 0, borderWidth: 3, borderColor: '#ffffff', borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.15)' },
  handle: { position: 'absolute', left: -14, top: 0, bottom: 0, width: 28, backgroundColor: '#ffffff', borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  handleEnd: { left: undefined, right: -14 },
  chev: { color: '#4b5563', fontSize: 18, fontWeight: '700' },
  durBadge: { position: 'absolute', top: -24, left: 0, backgroundColor: '#000', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  durTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cueHit: { position: 'absolute', top: -10, bottom: -10, width: 36, alignItems: 'center', justifyContent: 'center' },
  cueLine: { width: 4, height: '100%', backgroundColor: '#fff', borderRadius: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  hint: { flex: 1, color: '#fff', fontSize: 13, fontWeight: '600', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 4 },
  send: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, backgroundColor: 'rgba(0,0,0,0.7)' },
  input: { flex: 1, backgroundColor: '#1f2937', color: '#fff', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16 },
  swatches: { flex: 1, flexDirection: 'row', gap: 10, alignItems: 'center' },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 2, borderColor: 'transparent' },
  swatchOn: { borderColor: '#fff' },
  ok: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12 },
  okTxt: { color: '#fff', fontWeight: '800' },
});

// Morceau de la bibliothèque : vignette, titre, écouter (lecture en boucle) et « Utiliser »
function Stepper({ label, value, onMinus, onPlus }) {
  return (
    <View style={s.stepper}>
      <Text style={s.stepLbl}>{label}</Text>
      <View style={s.stepRow}>
        <Pressable style={s.stepBtn} onPress={onMinus} hitSlop={6}><Text style={s.stepBtnTxt}>−</Text></Pressable>
        <Text style={s.stepVal}>{value}</Text>
        <Pressable style={s.stepBtn} onPress={onPlus} hitSlop={6}><Text style={s.stepBtnTxt}>+</Text></Pressable>
      </View>
    </View>
  );
}

function TrackRow({ t, ar, playing, onPlay, onUse }) {
  const p = useAudioPlayer(mediaUrl(t.url));
  useEffect(() => {
    try { if (playing) { p.loop = true; p.play(); } else p.pause(); } catch {}
  }, [playing, p]);
  return (
    <View style={s.trackRow}>
      <View style={s.trackThumb}><Music size={24} color="#c2785a" /></View>
      <View style={{ flex: 1 }}>
        <Text style={s.trackTitle} numberOfLines={1}>{t.title}</Text>
        <Text style={s.trackSub} numberOfLines={1}>{[t.artist, t.licence].filter(Boolean).join(' · ')}</Text>
      </View>
      <Pressable onPress={onPlay} hitSlop={8} accessibilityLabel={ar ? 'استماع' : 'Écouter'}>
        {playing ? <Pause size={22} color={colors.primary} /> : <Play size={22} color={colors.primary} fill={colors.primary} />}
      </Pressable>
      <Pressable style={s.trackUse} onPress={onUse}>
        <Text style={s.trackUseTxt}>{ar ? 'استخدام' : 'Utiliser'}</Text>
      </Pressable>
    </View>
  );
}
