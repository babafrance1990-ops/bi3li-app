// Reels : vidéos courtes en plein écran, à faire défiler vers le haut ou le bas.
// Chaque reel ne joue que sa partie choisie (start / dur), puis revient au début de cette partie.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { ActivityIndicator, Alert, Animated, AppState, BackHandler, FlatList, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, Keyboard, Share, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useAudioPlayer } from 'expo-audio';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import ShareArrow from './ShareArrow';
import CommentIcon from './CommentIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Bookmark from 'lucide-react-native/icons/bookmark';
import Camera from 'lucide-react-native/icons/camera';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import Film from 'lucide-react-native/icons/film';
import Flag from 'lucide-react-native/icons/flag';
import Heart from 'lucide-react-native/icons/heart';
import MessageCircleMore from 'lucide-react-native/icons/message-circle-more';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import Pencil from 'lucide-react-native/icons/pencil';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import Search from 'lucide-react-native/icons/search';
import Tag from 'lucide-react-native/icons/tag';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Volume2 from 'lucide-react-native/icons/volume-2';
import VolumeX from 'lucide-react-native/icons/volume-x';
import X from 'lucide-react-native/icons/x';
import { api, mediaUrl } from '../api';
import KbAvoid from './KbAvoid';
import { getAllAds } from '../store';
import { rotStyle } from '../reelRot';
import { useAuth } from '../auth';
import { takeStale } from '../reelsFresh';
import { textStyleOf } from '../textMode';
import { takePrefetchedReels, takeWarmPlayer, warmFirst } from '../reelsPrefetch';
import { useLang } from '../i18n';
import BackButton from './BackButton';
import { colors } from '../theme';
import { addSearch, loadSearches, removeSearch } from '../searchHistory';

const REPORT_REASONS = ['Contenu inapproprié', 'Arnaque ou fausse annonce', 'Spam', 'Autre'];

function ReelItem({ reel, height, active, mine, onReport, onDelete, onEdit, onLike, onSave, onFollow, onShare, onComment, onProfile, ar, tabPad = 0, full = false, cmtH = 74 }) {
  const [capOpen, setCapOpen] = useState(false);
  const capLong = (reel.caption || '').length > 80 || (reel.caption || '').includes('\n');
  const { width: winW } = useWindowDimensions();
  const isPhotos = reel.kind === 'photos';
  const [slide, setSlide] = useState(0);
  // Vue comptée une seule fois : le reel doit être affiché au moins 2 secondes
  const counted = useRef(false);
  useEffect(() => {
    if (!active || counted.current) return;
    const t = setTimeout(() => { counted.current = true; api.reelView(reel.id).catch(() => {}); }, 2000);
    return () => clearTimeout(t);
  }, [active, reel.id]);
  // Première vidéo déjà chargée au lancement : on la reprend au lieu d'en créer une nouvelle
  const [warm] = useState(() => (isPhotos ? null : takeWarmPlayer(reel.id)));
  const ownPlayer = useVideoPlayer(isPhotos || warm ? null : mediaUrl(reel.video), (p) => { p.loop = reel.repeat !== false; p.muted = !!reel.muted; p.playbackRate = reel.speed || 1; });
  const player = warm || ownPlayer;
  useEffect(() => {
    if (!warm) return undefined;
    try { warm.loop = reel.repeat !== false; warm.muted = !!reel.muted; warm.playbackRate = reel.speed || 1; } catch {}
    return () => { try { warm.release(); } catch {} };
  }, [warm]);
  // Musique choisie par l'auteur : jouée en boucle avec le reel (le son de la vidéo est coupé)
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(false); }, [reel.id]);
  const music = useAudioPlayer(reel.music ? mediaUrl(reel.music) : null);
  useEffect(() => {
    if (!reel.music || !music) return;
    try { music.loop = true; music.volume = reel.musicVol ?? 1; } catch {}
  }, [music, reel.music, reel.musicVol]);
  useEffect(() => {
    if (!reel.music || !music) return;
    try { if (active) { music.seekTo(reel.musicStart || 0); music.play(); } else music.pause(); } catch {}
  }, [music, active, reel.music, reel.musicStart]);
  // Portion choisie : on revient au début du passage quand on dépasse la fin
  useEffect(() => {
    if (!reel.music || !music || !(reel.musicEnd > 0)) return undefined;
    const sub = music.addListener('playbackStatusUpdate', (st) => { if (st && st.playing && st.currentTime >= reel.musicEnd) { try { music.seekTo(reel.musicStart || 0); } catch {} } });
    return () => sub.remove();
  }, [music, reel.music, reel.musicEnd, reel.musicStart]);
  // Diaporama : chaque photo reste sa durée (6 secondes par défaut pour les anciens reels)
  // Icône de lecture affichée quand la vidéo est en pause
  const [playingNow, setPlayingNow] = useState(false);
  useEffect(() => {
    if (isPhotos) return undefined;
    setPlayingNow(!!player.playing);
    const sub = player.addListener('playingChange', (ev) => setPlayingNow(!!ev.isPlaying));
    return () => sub.remove();
  }, [player, isPhotos]);
  // Son coupé / rétabli depuis le bouton affiché en pause
  const [mutedNow, setMutedNow] = useState(!!reel.muted);
  const toggleMute = () => { const m = !mutedNow; try { player.muted = m; } catch {} setMutedNow(m); };
  // Pause affichée seulement après un appui de l'utilisateur (pas pendant le chargement ni le démarrage)
  const [userPaused, setUserPaused] = useState(false);
  useEffect(() => { if (!active) setUserPaused(false); }, [active]);
  const paused = active && ready && userPaused && !playingNow;
  // En pause : colonne d'icônes et texte remontent au-dessus de la durée
  const lift = paused ? (full ? 40 : 34) : 0;
  const fmtTime = (sec) => { const t = Math.max(0, Math.round(sec)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  // Barre de progression (plein écran) : on lit la position et on peut la déplacer en glissant
  const insets = useSafeAreaInsets();
  const [pos, setPos] = useState(0);
  const seeking = useRef(false);
  const barW = useRef(1);
  const segStart = reel.start || 0;
  const segLen = reel.dur || 60;
  // Position suivie seulement pour le reel affiché, et seulement si elle a bougé (moins de redessins)
  const lastPosRef = useRef(-1);
  useEffect(() => {
    if (isPhotos || !active) return undefined;
    const sub = player.addListener('timeUpdate', (ev) => {
      if (seeking.current) return;
      const p = Math.min(1, Math.max(0, (ev.currentTime - segStart) / segLen));
      if (Math.abs(p - lastPosRef.current) < 0.003) return;
      lastPosRef.current = p;
      setPos(p);
    });
    return () => sub.remove();
  }, [player, isPhotos, active, segStart, segLen]);
  const seekTo = (f) => {
    const c = Math.min(1, Math.max(0, f));
    setPos(c);
    try { player.currentTime = segStart + c * segLen; } catch {}
  };
  // Le rond n'apparaît que pendant qu'on fait glisser la barre
  const [dragging, setDragging] = useState(false);
  const seekPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderGrant: (e) => { seeking.current = true; setDragging(true); setPos(Math.min(1, Math.max(0, e.nativeEvent.locationX / barW.current))); },
    onPanResponderMove: (e) => { setPos(Math.min(1, Math.max(0, e.nativeEvent.locationX / barW.current))); },
    onPanResponderRelease: (e) => { seeking.current = false; setDragging(false); seekTo(e.nativeEvent.locationX / barW.current); },
    onPanResponderTerminate: () => { seeking.current = false; setDragging(false); },
  })).current;
  useEffect(() => { setSlide(0); }, [active, reel.id]);
  useEffect(() => {
    if (!isPhotos || !active || !reel.photos?.length) return undefined;
    const ms = (reel.durations?.[slide] || 6) * 1000;
    const id = setTimeout(() => setSlide((i) => (i + 1) % reel.photos.length), ms);
    return () => clearTimeout(id);
  }, [isPhotos, active, reel.photos, reel.durations, slide]);
  useEffect(() => () => { try { player.pause(); } catch {} }, [player]); // quitter l'écran coupe le son
  useEffect(() => {
    if (isPhotos) return;
    if (!active) { player.pause(); return; }
    const start = reel.start || 0, end = start + (reel.dur || 60);
    if (player.currentTime < start - 0.3 || player.currentTime >= end - 0.2) player.currentTime = start;
    player.play();
    // Bouclage sur la partie choisie
    // événement de lecture au lieu d'une minuterie : moins de travail pour le téléphone
    player.timeUpdateEventInterval = 0.25;
    const sub = player.addListener('timeUpdate', (ev) => { if (ev.currentTime >= end - 0.2) player.currentTime = start; });
    return () => sub.remove();
  }, [active, player, reel.start, reel.dur, isPhotos]);

  return (
    <View style={[s.item, { height }]}>
      {isPhotos ? (
        <>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSlide((i) => (i + 1) % Math.max(1, reel.photos.length))}>
            <Image source={{ uri: mediaUrl(reel.photos[slide]) }} style={StyleSheet.absoluteFill} contentFit="cover" />
          </Pressable>
          {!!reel.photoDraw?.[slide]?.length && <DrawLayer strokes={reel.photoDraw[slide]} />}
          {(reel.photoStickers?.[slide] || []).map((st, i) => (
            <View key={i} pointerEvents="none" style={{ position: 'absolute', left: st.x * winW - (st.s * winW) / 2, top: st.y * height - (st.s * winW) / 2, width: st.s * winW, height: st.s * winW }}>
              <Image source={{ uri: mediaUrl(st.u) }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
            </View>
          ))}
          <View style={s.dots} pointerEvents="none">
            {reel.photos.map((_, i) => <View key={i} style={[s.dot, i === slide && s.dotOn]} />)}
          </View>
          {!!reel.overlays?.[slide] && (() => {
            // Texte de la photo : position, police, couleur, alignement et fond choisis dans l'éditeur
            const ts = reel.photoTstyles?.[slide] || {};
            const tp = ts.tpos || { x: 0.5, y: 0.38, s: 1 };
            const al = ts.talign || 'center';
            return (
              <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: tp.y * height, transform: [{ translateY: -20 }], paddingHorizontal: 24, alignItems: 'center' }}>
                <Text style={[textStyleOf(ts.tfont, 22 * (tp.s || 1), ts.tcolor || '#ffffff', al, !!ts.tbg), { marginLeft: (tp.x - 0.5) * winW, maxWidth: winW - 48 }]}>{reel.overlays[slide]}</Text>
              </View>
            );
          })()}
        </>
      ) : (
        <>
          <VideoView player={player} style={rotStyle(reel.rotate, winW, height)} contentFit="cover" nativeControls={false} onFirstFrameRender={() => setReady(true)} />
          <Pressable style={StyleSheet.absoluteFill} onPress={() => { if (player.playing) { player.pause(); setUserPaused(true); } else { player.play(); setUserPaused(false); } }} />
          {paused && (
            <View pointerEvents="none" style={s.pauseIcon}>
              <Play size={64} color="rgba(255,255,255,0.7)" fill="rgba(255,255,255,0.7)" strokeWidth={0} />
            </View>
          )}
          {paused && (
            <View pointerEvents="box-none" style={[s.pauseInfo, { bottom: full ? cmtH + 30 : 12 }]}>
              <Text style={s.pauseTime}>{fmtTime(pos * segLen)} / {fmtTime(segLen)}</Text>
              <Pressable onPress={toggleMute} hitSlop={10} style={s.muteBtn} accessibilityLabel={mutedNow ? 'Rétablir le son' : 'Couper le son'}>
                {mutedNow ? <VolumeX size={16} color="#fff" /> : <Volume2 size={16} color="#fff" />}
              </Pressable>
            </View>
          )}
          {(
            <View style={[s.seekWrap, { bottom: full ? cmtH - 13 : -13 }]} {...seekPan.panHandlers} onLayout={(e) => { barW.current = e.nativeEvent.layout.width || 1; }}>
              <View style={s.seekTrack}><View style={[s.seekFill, { width: (pos * 100) + '%' }]} /></View>
              {dragging && <View style={[s.seekDot, { left: (pos * 100) + '%' }]} />}
            </View>
          )}
          {!!reel.draw?.length && <DrawLayer strokes={reel.draw} />}
          {!isPhotos && !ready && (reel.poster ? <Image source={{ uri: mediaUrl(reel.poster) }} style={rotStyle(reel.rotate, winW, height)} contentFit="cover" pointerEvents="none" cachePolicy="memory-disk" priority="high" transition={0} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }]} pointerEvents="none"><ActivityIndicator color="#0b0f0d" /></View>)}
          {!!reel.overlay && (reel.overlayPos ? (
            <View pointerEvents="none" style={[s.overlayAt, { left: (reel.overlayPos.x * 100) + '%', top: (reel.overlayPos.y * 100) + '%' }]}>
              <Text style={[s.overlay, { fontSize: 26 * (reel.overlaySize || 1), color: reel.overlayColor || '#fff' }]}>{reel.overlay}</Text>
            </View>
          ) : <View style={s.overlayWrap} pointerEvents="none"><Text style={s.overlay}>{reel.overlay}</Text></View>)}
          {(reel.stickers || []).map((st, i) => (
            <View key={i} pointerEvents="none" style={{ position: 'absolute', left: st.x * winW - (st.s * winW) / 2, top: st.y * height - (st.s * winW) / 2, width: st.s * winW, height: st.s * winW }}>
              <Image source={{ uri: mediaUrl(st.u) }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
            </View>
          ))}
        </>
      )}
      <Svg style={s.shade} viewBox="0 0 1 1" preserveAspectRatio="none" pointerEvents="none">
        <Defs>
          <LinearGradient id="reelShade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000" stopOpacity="0.7" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="1" height="1" fill="url(#reelShade)" />
      </Svg>
      <View style={[s.bottom, ar && { left: 92, right: 16, alignItems: 'stretch' }, { bottom: (full ? cmtH + 48 + tabPad : 14) + lift }]}>
        <Pressable style={[s.sellerRow, ar && { alignSelf: 'stretch', justifyContent: 'flex-end' }]} onPress={() => reel.seller?.id && onProfile(reel.seller.id)} hitSlop={8} accessibilityLabel={ar ? 'عرض الملف' : 'Voir le profil'}>
          <Text style={[s.seller, ar && { textAlign: 'right', alignSelf: 'stretch' }]}>{reel.seller?.name || ''}{reel.seller?.verified ? ' ✓' : ''}</Text>
        </Pressable>
        {!!reel.caption && <Text numberOfLines={capOpen ? undefined : 2} style={[s.caption, ar && { textAlign: 'right', alignSelf: 'stretch' }]}>{reel.caption}</Text>}
        {!!reel.caption && capLong && <Pressable onPress={() => setCapOpen(!capOpen)} hitSlop={8}><Text style={[s.capMore, ar && { textAlign: 'right' }]}>{capOpen ? (ar ? 'أقل' : 'moins') : (ar ? 'المزيد' : 'plus')}</Text></Pressable>}
      </View>
      <View style={[s.rail, ar && { left: 6, right: 'auto' }, { bottom: (full ? cmtH + 48 + tabPad : 14) + lift }]}>
        {!mine && (
          <Pressable style={s.railBtn} onPress={() => reel.seller?.id && onProfile(reel.seller.id)} accessibilityLabel={ar ? 'عرض الملف' : 'Voir le profil'}>
            <View style={[s.avatar, reel.followed && s.avatarOn]}>
              <Text style={s.avatarTxt}>{reel.seller?.name?.[0] || '?'}</Text>
            </View>
            {!reel.followed && (
              <Pressable onPress={() => onFollow(reel)} hitSlop={8} style={s.plus} accessibilityLabel={ar ? 'متابعة' : 'Suivre'}>
                <Plus size={12} color="#fff" />
              </Pressable>
            )}
          </Pressable>
        )}
        <Pressable style={s.railBtn} onPress={() => onLike(reel)}>
          <Heart size={36} color={reel.liked ? '#fe2c55' : '#fff'} fill={reel.liked ? '#fe2c55' : '#fff'} strokeWidth={2} />
          <Text style={s.railTxt}>{reel.likes || 0}</Text>
        </Pressable>
        <Pressable style={s.railBtn} onPress={() => onComment(reel)}>
          <CommentIcon size={36} color="#fff" />
          <Text style={s.railTxt}>{reel.comments || 0}</Text>
        </Pressable>
        <Pressable style={s.railBtn} onPress={() => onSave(reel)}>
          <Bookmark size={36} color={reel.saved ? '#facc15' : '#fff'} fill={reel.saved ? '#facc15' : '#fff'} strokeWidth={2} />
          <Text style={s.railTxt}>{reel.saves || 0}</Text>
        </Pressable>
        <Pressable style={s.railBtn} onPress={() => onShare(reel)}>
          <ShareArrow size={36} color="#fff" />
        </Pressable>
        {!!reel.adId && (
          <Pressable style={s.railBtn} onPress={() => router.push('/annonce/' + reel.adId)} accessibilityLabel={ar ? 'عرض الإعلان' : 'Voir l’annonce'}>
            <Tag size={28} color="#fff" strokeWidth={2} />
            <Text style={s.railTxt}>{ar ? 'إعلان' : 'Annonce'}</Text>
          </Pressable>
        )}
        {mine && (
          <Pressable style={s.railBtn} onPress={() => onEdit(reel)} accessibilityLabel={ar ? 'تعديل' : 'Modifier'}>
            <Pencil size={32} color="#fff" fill="#fff" strokeWidth={2} />
            <Text style={s.railTxt}>{ar ? 'تعديل' : 'Modifier'}</Text>
          </Pressable>
        )}
        {mine ? (
          <Pressable style={s.railBtn} onPress={() => onDelete(reel)} accessibilityLabel={ar ? 'حذف' : 'Supprimer'}>
            <Trash2 size={36} color="#fff" fill="#fff" strokeWidth={2} />
          </Pressable>
        ) : (
          <Pressable style={s.railBtn} onPress={() => onReport(reel)} accessibilityLabel={ar ? 'إبلاغ' : 'Signaler'}>
            <Flag size={36} color="#fff" fill="#fff" strokeWidth={2} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

// Dessin enregistré avec le reel (coordonnées 0..1 de l'écran)
function DrawLayer({ strokes }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1 1" preserveAspectRatio="none" pointerEvents="none">
      {strokes.map((st, i) => (
        <Path key={i} d={st.p.map((q, j) => (j ? 'L' : 'M') + q[0] + ' ' + q[1]).join(' ')} stroke={st.c} strokeWidth={st.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}

// Plus dans un cercle blanc plein, croix verte épaisse
function PlusCircle() {
  return (
    <Svg width={34} height={34} viewBox="0 0 34 34">
      <Circle cx="17" cy="17" r="16" fill="#fff" />
      <Path d="M17 8 V26 M8 17 H26" stroke="#0B6B3A" strokeWidth={5.5} strokeLinecap="round" />
    </Svg>
  );
}

// Loupe pleine et blanche, avec un petit cercle vide au centre (même style que la bulle de commentaire)
function SearchDot() {
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      <Circle cx="10" cy="10" r="6.3" fill="none" stroke="#fff" strokeWidth={3} />
      <Path d="M15 15 L21.5 21.5" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" />
    </Svg>
  );
}

const AnimatedKAV = Animated.createAnimatedComponent(KeyboardAvoidingView); // feuille des commentaires qui suit le doigt

export default function ReelsScreen({ sellerId, startAt = 0, onBack, initialList }) {
  // Publier : ouvre directement les vidéos du téléphone ; l'icône caméra permet de filmer
  const goPublish = (source) => {
    if (!user) return router.push('/connexion');
    router.push({ pathname: '/reel-publier', params: { source } });
  };
  // Onglet Reels : quand on quitte l'écran, la vidéo s'arrête (l'écran reste monté par les onglets)
  const [screenFocus, setScreenFocus] = useState(true);
  useFocusEffect(useCallback(() => { setScreenFocus(true); return () => setScreenFocus(false); }, []));
  // Application en arrière-plan : la vidéo et la musique se mettent en pause (le son ne continue pas)
  const [appActive, setAppActive] = useState(true);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => setAppActive(st === 'active'));
    return () => sub.remove();
  }, []);
  const { user, ready } = useAuth();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const insets = useSafeAreaInsets();
  const [cmtH, setCmtH] = useState(74);
  const navPad = Math.max(insets.bottom, Platform.OS === "android" ? 48 : 24); // hauteur de la zone en bas : boutons système Android inclus
  const { width: winW } = useWindowDimensions();
  // Reel ouvert en plein écran depuis le profil : un glissement vers la droite le ferme (comme TikTok)
  const dragX = useRef(new Animated.Value(0)).current;
  const backRef = useRef(onBack);
  backRef.current = onBack;
  const panResponder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dx > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderMove: (_, g) => { dragX.setValue(Math.max(0, g.dx)); },
    onPanResponderRelease: (_, g) => {
      if (g.dx > winW / 3) Animated.timing(dragX, { toValue: winW, duration: 150, useNativeDriver: true }).start(() => { dragX.setValue(0); if (backRef.current) backRef.current(); });
      else Animated.spring(dragX, { toValue: 0, useNativeDriver: true }).start();
    },
    onPanResponderTerminate: () => { Animated.spring(dragX, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;
  const [tab, setTab] = useState('pour'); // pour | abo | saved
  const tabsRef = useRef(null);
  const tabPos = useRef({});
  const tabsW = useRef(0);
  const centreTab = (k) => {
    const p = tabPos.current[k];
    if (!p || !tabsRef.current || !tabsW.current) return;
    tabsRef.current.scrollTo({ x: Math.max(0, p.x + p.width / 2 - tabsW.current / 2), animated: true });
  };
  useEffect(() => { centreTab(tab); }, [tab]);
  const [list, setList] = useState(() => (Array.isArray(initialList) && initialList.length ? initialList : null)); // liste du profil : affichée tout de suite
  const usedInitial = useRef(Array.isArray(initialList) && initialList.length > 0);
  const [hasMore, setHasMore] = useState(false);
  const [moreBusy, setMoreBusy] = useState(false);
  const [reloadN, setReloadN] = useState(0); // +1 après une publication
  useFocusEffect(useCallback(() => { if (takeStale()) setReloadN((n) => n + 1); }, []));
  const [height, setHeight] = useState(0);
  const [idx, setIdx] = useState(0);
  const [searching, setSearching] = useState(false);
  const [qInput, setQInput] = useState('');
  const [q, setQ] = useState('');
  const [history, setHistory] = useState([]);
  const [grid, setGrid] = useState(false); // true : grille des résultats ; false : fil de reels
  const [openAt, setOpenAt] = useState(null); // position du reel choisi dans la grille
  const [rtab, setRtab] = useState('top'); // onglet des résultats : top, videos, ads, users, shops
  const [usersFound, setUsersFound] = useState([]); // utilisateurs et boutiques trouvés
  const [adsFound, setAdsFound] = useState([]); // annonces trouvées pour la recherche
  useEffect(() => {
    if (!q) return;
    let live = true;
    getAllAds().then((all) => { if (live) setAdsFound(all.filter((a) => a.status !== 'deleted' && (a.title || '').toLowerCase().includes(q.toLowerCase()))); }).catch(() => { if (live) setAdsFound([]); });
    api.searchUsers(q).then((r) => { if (live) setUsersFound(r.users || []); }).catch(() => { if (live) setUsersFound([]); });
    return () => { live = false; };
  }, [q]);
  const feedRef = useRef(null);
  const [viewer, setViewer] = useState(false); // reel ouvert par-dessus la grille des résultats
  const [viewerH, setViewerH] = useState(0); // hauteur réelle de la fenêtre des reels
  const feedH = viewer && viewerH ? viewerH : height;
  // Bouton retour Android : ferme le reel plein écran au lieu de quitter l'écran
  useEffect(() => {
    if (!viewer) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setViewer(false); return true; });
    return () => sub.remove();
  }, [viewer]);
  // Plein écran depuis la recherche (onglet Reels) : masquer la barre de navigation du bas, la rétablir ensuite
  const nav = useNavigation();
  useEffect(() => {
    if (sellerId) return undefined;
    nav.setOptions({ tabBarStyle: viewer ? { display: 'none' } : undefined });
    return undefined;
  }, [viewer, sellerId, nav]);
  useEffect(() => () => { if (!sellerId) nav.setOptions({ tabBarStyle: undefined }); }, [sellerId, nav]);
  // Après un appui dans la grille, le fil se monte puis se place sur le reel choisi (sans index de départ au montage)
  useEffect(() => {
    if (openAt == null || grid) return;
    const t = setTimeout(() => { try { feedRef.current?.scrollToIndex({ index: openAt, animated: false }); } catch {} }, 60);
    return () => clearTimeout(t);
  }, [openAt, grid]);
  useEffect(() => { if (searching) loadSearches().then(setHistory); }, [searching]);
  function runSearch(text) {
    Keyboard.dismiss(); // le clavier se ferme dès que la recherche est validée
    setRtab('top');
    const t = String(text || '').trim();
    setQInput(t);
    setQ(t);
    setOpenAt(null);
    setGrid(!!t);
    if (t) addSearch(t).then((n) => { if (n) setHistory(n); });
  }
  // Fermer la recherche : on remet le fil principal déjà chargé, sans le recharger
  const mainList = useRef(null);
  const restoreMain = useRef(false);
  useEffect(() => { if (!q && list && list.length) mainList.current = list; }, [q, list]);
  // Vider les résultats : on reste dans la recherche, sur l'écran de départ
  function clearQuery() {
    restoreMain.current = false;
    setList(null);
    setQInput(''); setQ(''); setGrid(false); setOpenAt(null); setViewer(false);
  }
  function closeSearch() {
    const noQuery = !q; // déjà sans recherche : rien ne déclenche le rechargement, on le lance ici
    restoreMain.current = false; // on recharge le fil principal, comme pour une recherche vide
    setList(null); // pas de fil intermédiaire avec les résultats (évite le montage/démontage des vidéos)
    setSearching(false); setQInput(''); setQ(''); setGrid(false); setOpenAt(null); setViewer(false);
    if (noQuery) load(tab);
  }

  const load = useCallback((which) => {
    // Première ouverture de « Pour toi » : on utilise la liste déjà chargée au lancement, si elle existe
    const pre = which === 'pour' && !sellerId && !q && reloadN === 0 && user ? takePrefetchedReels(user.id) : null;
    if (pre) { pre.then((r) => { if (r) { setList(r); setHasMore(r.length >= 30); } else { api.reels().then((d) => { const x = d.reels || []; setList(x); setHasMore(x.length >= 30); }).catch(() => setList([])); } }); return; }
    api.reels(which === 'abo' && !sellerId ? 'follow' : which === 'saved' && !sellerId ? 'saved' : undefined, sellerId, q).then((d) => { const r = d.reels || []; setList(r); setHasMore(r.length >= 30); }).catch(() => setList([]));
  }, [sellerId, q, reloadN, user]);
  const loadMore = useCallback(() => {
    if (!hasMore || moreBusy || !list || !list.length || !list[list.length - 1].created) return;
    setMoreBusy(true);
    const last = list[list.length - 1].created;
    api.reels(tab === 'abo' && !sellerId ? 'follow' : tab === 'saved' && !sellerId ? 'saved' : undefined, sellerId, q, last)
      .then((d) => { const r = d.reels || []; setList((l) => [...(l || []), ...r.filter((x) => !(l || []).some((y) => y.id === x.id))]); setHasMore(r.length >= 30); })
      .catch(() => {})
      .finally(() => setMoreBusy(false));
  }, [hasMore, moreBusy, list, tab, sellerId, q]);
  useEffect(() => {
    if (!ready) return;
    if (restoreMain.current && !q && mainList.current) { restoreMain.current = false; setList(mainList.current); return; }
    if (usedInitial.current) { // premier passage : on garde la liste déjà affichée et on la rafraîchit en silence
      usedInitial.current = false;
      api.reels(undefined, sellerId).then((d) => { if (d.reels) setList(d.reels); }).catch(() => {});
      return;
    }
    setList(null); load(tab);
  }, [ready, user, tab, load]);

  const onViewable = useRef(({ viewableItems }) => { if (viewableItems[0]) setIdx(viewableItems[0].index); }).current;

  // Reel suivant préchargé en arrière-plan, une fois le reel affiché stable (pas pendant un défilement)
  useEffect(() => {
    if (!list) return undefined;
    const nx = list[idx + 1];
    if (!nx) return undefined;
    const t = setTimeout(() => warmFirst(nx), 700);
    return () => clearTimeout(t);
  }, [idx, list]);

  // Met à jour un reel dans la liste (sans recharger)
  function patch(id, change) {
    setList((l) => l && l.map((r) => (r.id === id ? { ...r, ...change(r) } : r)));
  }
  function like(reel) {
    const on = !reel.liked;
    patch(reel.id, (r) => ({ liked: on, likes: Math.max(0, (r.likes || 0) + (on ? 1 : -1)) }));
    api.reelLike(reel.id, on).catch(() => patch(reel.id, (r) => ({ liked: !on, likes: Math.max(0, (r.likes || 0) + (on ? -1 : 1)) })));
  }
  function save(reel) {
    const on = !reel.saved;
    patch(reel.id, (r) => ({ saved: on, saves: Math.max(0, (r.saves || 0) + (on ? 1 : -1)) }));
    api.reelSave(reel.id, on).catch(() => patch(reel.id, (r) => ({ saved: !on, saves: Math.max(0, (r.saves || 0) + (on ? -1 : 1)) })));
  }
  function follow(reel) {
    if (!user) return router.push('/connexion');
    const on = !reel.followed;
    patch(reel.id, () => ({ followed: on }));
    api.follow(reel.seller.id, on).catch(() => patch(reel.id, () => ({ followed: !on })));
  }
  // Commentaires : feuille qui affiche la liste et permet d'écrire
  const [open, setOpen] = useState(null);
  const [composer, setComposer] = useState(false); // composeur par-dessus la liste des commentaires
  const inRef = useRef(null);
  // Android : le focus automatique ne suffit pas toujours dans une fenêtre qui s'ouvre ; on donne le focus après l'ouverture
  useEffect(() => {
    if (!composer) return undefined;
    const t = setTimeout(() => inRef.current?.focus(), 250);
    return () => clearTimeout(t);
  }, [composer]);
  const cmtY = useRef(0); // position de défilement de la liste des commentaires
  // La feuille suit le doigt puis se ferme (comme les autres fenêtres), ou revient à sa place
  const cmtTy = useRef(new Animated.Value(0)).current;
  const cmtCloseRef = useRef(null);
  cmtCloseRef.current = () => { setOpen(null); setComposer(false); };
  useEffect(() => { if (open) cmtTy.setValue(0); }, [open]);
  const sheetPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, // comme la fenêtre de musique : l'en-tête répond dès le toucher
    onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (g.dy > 0) cmtTy.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 80 || g.vy > 0.9) {
        Animated.timing(cmtTy, { toValue: 800, duration: 180, useNativeDriver: true }).start(() => { cmtTy.setValue(0); if (cmtCloseRef.current) cmtCloseRef.current(); });
      } else {
        Animated.spring(cmtTy, { toValue: 0, useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => { Animated.spring(cmtTy, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;
  const [editReel, setEditReel] = useState(null); // reel en cours de modification (le propriétaire seulement)   // reel dont on lit les commentaires
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  // Ouvrir le profil depuis un reel : le profil s'affiche par-dessus, et le retour ramène sur le reel
  function openProfile(id) {
    router.push('/vendeur/' + id + '?tab=reels');
  }
  function comment(reel, focus = false) {
    if (!user) return router.push('/connexion');
    setOpen(reel); setComposer(focus); setComments([]); setDraft('');
    api.reelComments(reel.id).then((d) => setComments(d.comments || [])).catch(() => setComments([]));
  }
  function closeComments() { setOpen(null); setComposer(false); }
  function sendComment() {
    const text = draft.trim();
    if (!text || !open || sending) return;
    setSending(true);
    api.reelComment(open.id, text)
      .then((d) => {
        setComments((l) => [{ id: d.id, text, created: Date.now(), mine: true, user: { id: user.id, name: user.name, avatar: user.avatar } }, ...l]);
        patch(open.id, (r) => ({ comments: (r.comments || 0) + 1 }));
        setDraft('');
        setComposer(false);
      })
      .catch(() => Alert.alert(ar ? 'تعذّر الإرسال' : 'Envoi impossible'))
      .finally(() => setSending(false));
  }
  function delComment(c) {
    api.reelCommentDelete(open.id, c.id).then(() => {
      setComments((l) => l.filter((x) => x.id !== c.id));
      patch(open.id, (r) => ({ comments: Math.max(0, (r.comments || 0) - 1) }));
    }).catch(() => {});
  }
  function share(reel) {
    Share.share({ message: (reel.caption || reel.seller?.name || 'Bi3li') + '\nhttps://bi3li.net' }).catch(() => {});
  }
  function report(reel) {
    Alert.alert(ar ? 'إبلاغ عن هذا الريل' : 'Signaler ce reel', ar ? 'اختر السبب' : 'Choisissez la raison', [
      ...REPORT_REASONS.map((r) => ({ text: r, onPress: () => api.reelReport(reel.id, r).then(() => Alert.alert(ar ? 'شكراً' : 'Merci', ar ? 'تم إرسال البلاغ.' : 'Signalement envoyé.')).catch(() => {}) })),
      { text: ar ? 'إلغاء' : 'Annuler', style: 'cancel' },
    ]);
  }
  function remove(reel) {
    Alert.alert(ar ? 'حذف الريل؟' : 'Supprimer ce reel ?', '', [
      { text: ar ? 'إلغاء' : 'Annuler', style: 'cancel' },
      { text: ar ? 'حذف' : 'Supprimer', style: 'destructive', onPress: () => api.reelDelete(reel.id).then(() => setList((l) => l.filter((x) => x.id !== reel.id))).catch(() => {}) },
    ]);
  }

  const feedEl = (
  <FlatList
    ref={feedRef}
    data={list}
    onEndReached={loadMore}
    onEndReachedThreshold={0.6}
    initialScrollIndex={Math.min(openAt != null ? openAt : startAt, Math.max(0, (list || []).length - 1))}
    keyExtractor={(r) => r.id}
    renderItem={({ item, index }) => (
      <ReelItem reel={item} height={feedH} active={screenFocus && appActive && index === idx && feedH > 0} mine={item.mine} tabPad={0} full={viewer || !!sellerId} cmtH={cmtH}
        onReport={report} onDelete={remove} onLike={like} onSave={save} onFollow={follow} onShare={share} onComment={comment} onProfile={openProfile} onEdit={setEditReel} ar={ar} />
    )}
    pagingEnabled
    snapToInterval={feedH}
    snapToAlignment="start"
    decelerationRate="fast"
    showsVerticalScrollIndicator={false}
    getItemLayout={(_, i) => ({ length: feedH, offset: feedH * i, index: i })}
    // Profil seulement : 3 reels rendus (anti-plantage Android bas de gamme). L'onglet Reels garde les réglages d'origine.
    {...{ initialNumToRender: 1, maxToRenderPerBatch: 1, windowSize: 3, removeClippedSubviews: true }}
    viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
    onViewableItemsChanged={onViewable}
  />
  );

  // Résultats : reels et annonces selon l'onglet choisi
  const rItems = rtab === 'videos' ? (list || []).map((r) => ({ ...r, _k: 'r' }))
    : rtab === 'images' ? (list || []).filter((r) => r.kind === 'photos').map((r) => ({ ...r, _k: 'r' }))
    : rtab === 'ads' ? adsFound.map((a) => ({ ...a, _k: 'a' }))
    : [...(list || []).map((r) => ({ ...r, _k: 'r' })), ...adsFound.map((a) => ({ ...a, _k: 'a' }))];
  // Deuxième ligne : tri des résultats (Tous, Plus récents, Plus aimés)
  const [rsort, setRsort] = useState('all');
  const rSorted = rsort === 'new' ? [...rItems].sort((a, b) => (b.created || 0) - (a.created || 0))
    : rsort === 'likes' ? [...rItems].sort((a, b) => (b.likes || 0) - (a.likes || 0))
    : rItems;
  const rSortEl = (
    <View style={[s.rsortRow, ar && { flexDirection: 'row-reverse' }]}>
      {[['all', ar ? 'الكل' : 'Tous'], ['new', ar ? 'الأحدث' : 'Plus récents'], ['likes', ar ? 'الأكثر إعجاباً' : 'Plus aimés']].map(([k, label]) => (
        <Pressable key={k} onPress={() => setRsort(k)} style={[s.rsort, rsort === k && s.rtabOn]}>
          <Text style={[s.rtabTxt, rsort === k && s.rtabTxtOn]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
  const rTabs = [['top', ar ? 'الكل' : 'Top'], ['videos', ar ? 'فيديوهات' : 'Vidéos'], ['users', ar ? 'مستخدمون' : 'Utilisateurs'], ['shops', ar ? 'متاجر' : 'Boutiques'], ['ads', ar ? 'إعلانات' : 'Annonces'], ['images', ar ? 'صور' : 'Images']];
  const rTabsEl = (
    <View style={[s.rtabs, ar && { flexDirection: 'row-reverse' }]}>
      {rTabs.map(([k, label]) => (
        <Pressable key={k} onPress={() => setRtab(k)} style={[s.rtab, rtab === k && s.rtabOn]}>
          <Text style={[s.rtabTxt, rtab === k && s.rtabTxtOn]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
  let body;
  if (searching && !q) body = (
    <View style={[s.histWrap, { paddingTop: insets.top + 70 }]}>
      <Text style={s.histTitle}>{ar ? 'عمليات البحث الأخيرة' : 'Recherches récentes'}</Text>
      {history.length === 0 && <Text style={s.histEmpty}>{ar ? 'لا توجد عمليات بحث بعد' : 'Aucune recherche pour le moment'}</Text>}
      {history.map((h) => (
        <View key={h} style={s.histRow}>
          <Pressable style={s.histTxtBtn} onPress={() => runSearch(h)}>
            <Text style={s.histTxt} numberOfLines={1}>{h}</Text>
          </Pressable>
          <Pressable hitSlop={10} onPress={() => removeSearch(h).then(setHistory)} accessibilityLabel={ar ? 'حذف' : 'Supprimer'}>
            <X size={18} color="#56625A" />
          </Pressable>
        </View>
      ))}
    </View>
  );
  else if (searching && q && grid && (rtab === 'users' || rtab === 'shops')) body = (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top + 70 }}>
      {rTabsEl}
      <FlatList
        data={rtab === 'shops' ? usersFound.filter((u) => u.shop) : usersFound}
        keyExtractor={(u) => u.id}
        ListEmptyComponent={<Text style={s.histEmpty}>{ar ? 'لا توجد نتائج' : 'Aucun résultat'}</Text>}
        renderItem={({ item }) => (
          <Pressable style={s.uRow} onPress={() => router.push('/vendeur/' + item.id)}>
            <View style={s.uAv}>
              {item.avatar ? <Image source={{ uri: mediaUrl(item.avatar) }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Text style={s.uAvTxt}>{(item.name || '?')[0]}</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.uName} numberOfLines={1}>{rtab === 'shops' ? (item.shop?.name || item.name) : item.name}{(rtab === 'shops' ? item.shop?.verified : item.verified) ? ' ✓' : ''}</Text>
              <Text style={s.uSub} numberOfLines={1}>{item.city}</Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
  else if (searching && q && grid && list) body = (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
    <View pointerEvents="none" style={[s.rHeadBg, { height: insets.top + 140 }]} />
    <View style={[s.rtabsFix, { top: insets.top + 52 }]}>{rTabsEl}{rSortEl}</View>
    <FlatList
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      data={rSorted}
      numColumns={2}
      keyExtractor={(r) => r._k + r.id}
      contentContainerStyle={[s.gridWrap, { paddingTop: insets.top + 144 }]}
      ListEmptyComponent={<Text style={s.histEmpty}>{ar ? 'لا توجد نتائج' : 'Aucun résultat'}</Text>}
      renderItem={({ item }) => item._k === 'a' ? (
        <Pressable style={s.gridTile} onPress={() => router.push('/annonce/' + item.id)}>
          {!!item.photos?.[0] && <Image source={mediaUrl(item.photos[0])} style={StyleSheet.absoluteFill} contentFit="cover" />}
          <View style={s.adTag}><Text style={s.adTagTxt} numberOfLines={1}>{item.title}</Text></View>
        </Pressable>
      ) : (
        <Pressable style={s.rCard} onPress={() => { setOpenAt(list.findIndex((r) => r.id === item.id)); setViewer(true); }}>
          <View style={s.rThumb}>
            {!!item.poster && <Image source={mediaUrl(item.poster)} style={StyleSheet.absoluteFill} contentFit="cover" />}
          </View>
          {!!item.caption && <Text style={s.rCap} numberOfLines={2}>{item.caption}</Text>}
          <View style={s.rMeta}>
            <View style={s.rAv}>
              {item.seller?.avatar ? <Image source={{ uri: mediaUrl(item.seller.avatar) }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
            </View>
            <Text style={s.rName} numberOfLines={1}>{item.seller?.name || ''}</Text>
            <Heart size={13} color="#56625A" />
            <Text style={s.rLikes}>{item.likes || 0}</Text>
          </View>
          {!!item.created && <Text style={s.rDate}>{new Date(item.created).toLocaleDateString(ar ? 'ar' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>}
        </Pressable>
      )}
    />
    </View>
  );
  else if (!ready) body = <ActivityIndicator style={{ flex: 1 }} color="#fff" />;
  else if (list === null) body = <ActivityIndicator style={{ flex: 1 }} color="#fff" />;
  else if (!list.length) body = (
    <View style={s.center}>
      <Clapperboard size={48} color="#fff" />
      <Text style={s.empty}>{tab === 'abo' ? (ar ? 'لا توجد ريلز من البائعين الذين تتابعهم' : 'Aucun reel de vendeurs que tu suis') : tab === 'saved' ? (ar ? 'لم تحفظ أي ريل بعد' : 'Aucun reel enregistré pour le moment') : (ar ? 'لا توجد ريلز بعد' : 'Aucun reel pour le moment')}</Text>
    </View>
  );
  else body = feedEl;

  const QUICK_EMOJIS = ['😁', '🥰', '😂', '😳', '😏', '😅', '🥺'];
  // Fenêtre des commentaires : affichée dans la fenêtre plein écran si elle est ouverte (iOS ne montre pas deux fenêtres à la fois)
  const cmtModal = (
      <Modal visible={!!open} transparent animationType="slide" onRequestClose={closeComments}>
        <View style={s.sheetBg}>
          <Pressable style={{ flex: 1 }} onPress={closeComments} />
          <AnimatedKAV behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.sheet, s.sheetTall, { transform: [{ translateY: cmtTy }] }]}>
            <View {...sheetPan.panHandlers} style={s.sheetHead}>
              <Text style={s.sheetTitle}>{ar ? 'التعليقات' : 'Commentaires'} · {comments.length}</Text>
              <Pressable onPress={closeComments} hitSlop={8} style={s.sheetX} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'}><X size={18} color={colors.text} /></Pressable>
            </View>
            <FlatList
              data={comments}
              onScroll={(e) => { cmtY.current = e.nativeEvent.contentOffset.y; }}
              scrollEventThrottle={16}
              keyExtractor={(c) => c.id}
              ListEmptyComponent={<Text style={s.sheetEmpty}>{ar ? 'لا توجد تعليقات بعد' : 'Aucun commentaire pour le moment'}</Text>}
              renderItem={({ item }) => (
                <View style={s.cRow}>
                  <View style={s.cAv}><Text style={s.cAvTxt}>{item.user?.name?.[0] || '?'}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.cName}>{item.user?.name || ''}</Text>
                    <Text style={s.cText}>{item.text}</Text>
                  </View>
                  {item.mine || open?.mine ? (
                    <Pressable onPress={() => delComment(item)} hitSlop={8}><Trash2 size={18} color={colors.muted} /></Pressable>
                  ) : null}
                </View>
              )}
            />
            {!composer && (<>
            <View style={s.cmtEmojis}>
              {QUICK_EMOJIS.map((e) => (
                <Pressable key={e} hitSlop={6} onPress={() => { setDraft((d) => d + e); setComposer(true); }}>
                  <Text style={s.cmtEmoji}>{e}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={[s.cmtOpenBar, { marginBottom: 12 + insets.bottom }]} onPress={() => setComposer(true)}>
              <View style={s.cmtOpenAv}>
                {user?.avatar ? <Image source={{ uri: mediaUrl(user.avatar) }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Text style={s.cmtAvTxt}>{(user?.name || '?')[0]}</Text>}
              </View>
              <Text style={s.cmtOpenTxt}>{ar ? 'أضف تعليقاً…' : 'Ajouter un commentaire…'}</Text>
            </Pressable>
            </>)}
          </AnimatedKAV>
          {composer && (
            <View style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' }]}>
              <Pressable style={{ flex: 1 }} onPress={() => setComposer(false)} />
              <KbAvoid style={[s.sheet, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 48 : 12) }]}>
                <View style={s.cmtEmojis}>
                  {QUICK_EMOJIS.map((e) => (
                    <Pressable key={e} hitSlop={6} onPress={() => setDraft((d) => d + e)}>
                      <Text style={s.cmtEmoji}>{e}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={s.inRow}>
                  <TextInput ref={inRef} style={s.inInput} value={draft} onChangeText={setDraft} maxLength={300} multiline autoFocus
                    placeholder={ar ? 'اكتب تعليقاً' : 'Écrire un commentaire'} />
                  <Pressable style={[s.inBtn, (!draft.trim() || sending) && { opacity: 0.5 }]} onPress={sendComment} disabled={!draft.trim() || sending}>
                    <Text style={s.inBtnTxt}>{ar ? 'إرسال' : 'Envoyer'}</Text>
                  </Pressable>
                </View>
              </KbAvoid>
            </View>
          )}
        </View>
      </Modal>
  );

  return (
    <Animated.View style={[s.root, { transform: [{ translateX: dragX }] }]} {...(sellerId ? panResponder.panHandlers : {})} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && body}
      {viewer && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000', zIndex: 20, elevation: 20 }]} onLayout={(e) => setViewerH(e.nativeEvent.layout.height)}>
          {feedEl}
          {/* barre de commentaire fixe : une seule, en bas du plein écran, pour le reel affiché */}
          {(list || [])[idx] && (
            <Pressable style={[s.cmtBar, { bottom: 0, paddingTop: 10, paddingBottom: navPad }, ar && { flexDirection: 'row-reverse' }]} onLayout={(e) => setCmtH(e.nativeEvent.layout.height)} onPress={() => comment((list || [])[idx], true)} accessibilityLabel={ar ? 'أضف تعليقاً' : 'Ajouter un commentaire'}>
              <View style={s.cmtField}>
                <Text style={[s.cmtBarTxt, ar && { textAlign: 'right' }]}>{ar ? 'أضف تعليقاً…' : 'Ajouter un commentaire…'}</Text>
              </View>
            </Pressable>
          )}
          {cmtModal}
          <Pressable style={{ position: 'absolute', top: insets.top + 6, [ar ? 'right' : 'left']: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3, alignItems: 'center', justifyContent: 'center', zIndex: 10 }}
            onPress={() => setViewer(false)} accessibilityLabel={ar ? 'رجوع' : 'Retour'}>
            {ar ? <ChevronRight size={24} color="#1B3A2B" strokeWidth={2.2} /> : <ChevronLeft size={24} color="#1B3A2B" strokeWidth={2.2} />}
          </Pressable>
        </View>
      )}
      {/* reels d'un profil vendeur : même barre de commentaire fixe, en bas */}
      {!viewer && sellerId && (list || [])[idx] && (
        <Pressable style={[s.cmtBar, { bottom: 0, paddingTop: 10, paddingBottom: navPad }, ar && { flexDirection: 'row-reverse' }]} onLayout={(e) => setCmtH(e.nativeEvent.layout.height)} onPress={() => comment((list || [])[idx], true)} accessibilityLabel={ar ? 'أضف تعليقاً' : 'Ajouter un commentaire'}>
          <View style={s.cmtField}>
            <Text style={[s.cmtBarTxt, ar && { textAlign: 'right' }]}>{ar ? 'أضف تعليقاً…' : 'Ajouter un commentaire…'}</Text>
          </View>
        </Pressable>
      )}
      {!viewer && cmtModal}
      {editReel && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 50, elevation: 50 }]}>
          <EditSheet key={editReel.id} reel={editReel} ar={ar} onClose={() => setEditReel(null)} onSave={(c) => patch(editReel.id, () => c)} />
        </View>
      )}
      <View style={[s.topBar, { top: insets.top + 6 }]}>
        {sellerId && (
          ar ? (
            // En arabe : même bouton retour que dans l'appli, à droite
            <View style={s.backAr}>
              <Pressable onPress={onBack} accessibilityLabel={'رجوع'} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3, alignItems: 'center', justifyContent: 'center', margin: 8 }}>
                <ChevronRight size={24} color="#1B3A2B" strokeWidth={2.2} />
              </Pressable>
            </View>
          ) : (
          <Pressable style={s.back} onPress={onBack} accessibilityLabel={'Retour'}>
            <ChevronLeft size={24} color="#fff" />
          </Pressable>
          )
        )}
        {user && !sellerId && searching && (
          <View style={[s.searchRow, ar && { flexDirection: 'row-reverse' }]}>
            <Pressable style={s.searchBack} onPress={q ? clearQuery : closeSearch} accessibilityLabel={ar ? 'رجوع' : 'Retour'}>
              {ar ? <ChevronRight size={24} color="#111" /> : <ChevronLeft size={24} color="#111" />}
            </Pressable>
            <View style={s.searchInWrap}>
              <TextInput style={s.searchInField} value={qInput} onChangeText={setQInput} autoFocus returnKeyType="search"
                onSubmitEditing={() => runSearch(qInput)} placeholderTextColor="#8e8e93"
                placeholder={ar ? 'ابحث في الريلز' : 'Rechercher dans les reels'} />
              {!!q && (
                <Pressable style={s.searchClear} onPress={clearQuery} hitSlop={8} accessibilityLabel={ar ? 'مسح' : 'Vider la recherche'}>
                  <X size={14} color="#fff" />
                </Pressable>
              )}
            </View>
            {!!q && !grid && list && (
              <Pressable style={s.searchX} onPress={() => { setGrid(true); setOpenAt(null); }} accessibilityLabel={ar ? 'النتائج' : 'Résultats'}>
                <LayoutGrid size={18} color="#111" />
              </Pressable>
            )}
            {!q && (
              <Pressable onPress={() => runSearch(qInput)} hitSlop={8} accessibilityLabel={ar ? 'بحث' : 'Rechercher'}>
                <Text style={s.searchGo}>{ar ? 'بحث' : 'Rechercher'}</Text>
              </Pressable>
            )}
          </View>
        )}
        {user && !sellerId && !searching && (
          <ScrollView ref={tabsRef} horizontal showsHorizontalScrollIndicator={false} style={s.tabsWrap} contentContainerStyle={s.tabs} onLayout={(e) => { tabsW.current = e.nativeEvent.layout.width; centreTab(tab); }}>
            <Pressable onLayout={(e) => { tabPos.current.abo = e.nativeEvent.layout; }} onPress={() => setTab('abo')} hitSlop={8}>
              <Text style={[s.tabTxt, tab === 'abo' ? s.tabOn : s.tabOff]}>{ar ? 'المتابَعون' : 'Abonnements'}</Text>
            </Pressable>
            <Pressable onLayout={(e) => { tabPos.current.pour = e.nativeEvent.layout; if (tab === 'pour') centreTab('pour'); }} onPress={() => setTab('pour')} hitSlop={8}>
              <Text style={[s.tabTxt, tab === 'pour' ? s.tabOn : s.tabOff]}>{ar ? 'لك' : 'Pour toi'}</Text>
            </Pressable>
            <Pressable onLayout={(e) => { tabPos.current.saved = e.nativeEvent.layout; }} onPress={() => setTab('saved')} hitSlop={8}>
              <Text style={[s.tabTxt, tab === 'saved' ? s.tabOn : s.tabOff]}>{ar ? 'المحفوظات' : 'Enregistrés'}</Text>
            </Pressable>
          </ScrollView>
        )}
        {user && !sellerId && !searching && (
          <View style={s.leftGrp}>
            {!searching && (
              <Pressable style={s.leftSearch} onPress={() => setSearching(true)} accessibilityLabel={ar ? 'بحث' : 'Rechercher'}>
                <SearchDot />
              </Pressable>
            )}
            {!searching && <View style={s.pubSep} />}
            <Pressable style={s.leftReels} onPress={() => router.push('/vendeur/' + user.id + '?tab=reels')} accessibilityLabel={ar ? 'ريلز الخاصة بي' : 'Mes reels'}>
              <Film size={26} color="#fff" strokeWidth={2.6} />
            </Pressable>
          </View>
        )}
        {user && !sellerId && !searching && (
          <View style={s.publish}>
            <Pressable style={s.pubCam} onPress={() => goPublish('camera')} hitSlop={6} accessibilityLabel={ar ? 'تصوير' : 'Filmer'}>
              <Camera size={26} color="#fff" strokeWidth={2.6} />
            </Pressable>
            <View style={s.pubSep} />
            <Pressable style={s.pubText} onPress={() => goPublish('library')} accessibilityLabel={ar ? 'نشر' : 'Publier'}>
              <PlusCircle />
            </Pressable>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

// Feuille de modification d'un reel publié : description, annonce liée, durée
function EditSheet({ reel, ar, onClose, onSave }) {
  const [caption, setCaption] = useState(reel.caption || '');
  const [adId, setAdId] = useState(reel.adId || null);
  const [visible, setVisible] = useState(null); // null = on garde la durée actuelle
  const [ads, setAds] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { getAllAds().then((all) => setAds(all.filter((a) => a.owner === reel.seller?.id).slice(0, 40))).catch(() => setAds([])); }, [reel.seller?.id]);
  function save() {
    setBusy(true);
    api.reelUpdate(reel.id, { caption: caption.trim(), ad_id: adId, visible }).then((r) => { onSave({ caption: r.caption, adId: r.adId || null }); onClose(); }).catch(() => { setBusy(false); Alert.alert(ar ? 'تعذر الحفظ' : 'Enregistrement impossible'); });
  }
  const DUR = [['24h', ar ? '24 ساعة' : '24 h'], ['7j', ar ? 'أسبوع' : 'Semaine'], ['toujours', ar ? 'دائماً' : 'Toujours']];
  return (
    <View style={s.sheetBg}>
      <Pressable style={{ flex: 1 }} onPress={onClose} />
      <View style={s.sheet}>
        <View style={s.grab} />
        <View style={s.head}>
          <Text style={s.sheetTitle}>{ar ? 'تعديل الريل' : 'Modifier le reel'}</Text>
          <Pressable onPress={onClose} style={s.close} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'} hitSlop={8}><X size={18} color="#1d2b24" /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }} keyboardShouldPersistTaps="handled">
          <Text style={s.eLabel}>{ar ? 'الوصف' : 'Description'}</Text>
          <TextInput style={s.eInput} value={caption} onChangeText={setCaption} maxLength={200} multiline placeholder={ar ? 'اكتب وصفاً قصيراً' : 'Écris une courte description'} />
          <Text style={s.eLabel}>{ar ? 'ربط بإعلان' : 'Annonce liée'}</Text>
          <View style={s.eRow}>
            <Pressable onPress={() => setAdId(null)} style={[s.eChip, !adId && s.eChipOn]}><Text style={[s.eChipTxt, !adId && s.eChipTxtOn]}>{ar ? 'بدون' : 'Aucune'}</Text></Pressable>
            {ads.map((a) => (
              <Pressable key={a.id} onPress={() => setAdId(a.id)} style={[s.eChip, adId === a.id && s.eChipOn]}><Text numberOfLines={1} style={[s.eChipTxt, adId === a.id && s.eChipTxtOn]}>{a.title || a.id}</Text></Pressable>
            ))}
          </View>
          <Text style={s.eLabel}>{ar ? 'مدة الظهور' : "Durée d'affichage"}</Text>
          <View style={s.eRow}>
            {DUR.map(([k, l]) => (
              <Pressable key={k} onPress={() => setVisible(visible === k ? null : k)} style={[s.eChip, visible === k && s.eChipOn]}><Text style={[s.eChipTxt, visible === k && s.eChipTxtOn]}>{l}</Text></Pressable>
            ))}
          </View>
          <Text style={s.eHint}>{ar ? 'بدون اختيار، تبقى المدة الحالية.' : 'Sans choix, la durée actuelle est gardée.'}</Text>
          <Pressable style={[s.eSave, busy && { opacity: 0.5 }]} onPress={save} disabled={busy} accessibilityRole="button"><Text style={s.eSaveTxt}>{ar ? 'حفظ' : 'Enregistrer'}</Text></Pressable>
        </ScrollView>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  item: { width: '100%', backgroundColor: '#000', overflow: 'hidden' },
  dots: { position: 'absolute', top: 56, left: 16, right: 16, flexDirection: 'row', gap: 4 },
  dot: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  pauseIcon: { position: 'absolute', top: '50%', left: '50%', width: 64, height: 64, marginLeft: -32, marginTop: -32 },
  seekWrap: { position: 'absolute', left: 12, right: 12, height: 28, justifyContent: 'center', zIndex: 6 },
  pauseInfo: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 7 },
  pauseTime: { fontSize: 13, fontWeight: '700', color: '#fff' },
  muteBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  seekTrack: { height: 3, borderRadius: 2, backgroundColor: 'rgba(0,0,0,0.45)', overflow: 'hidden' },
  seekFill: { height: 3, backgroundColor: '#00d26a' },
  seekDot: { position: 'absolute', top: 8.5, width: 11, height: 11, borderRadius: 6, backgroundColor: '#FFFFFF', marginLeft: -5.5 },
  dotOn: { backgroundColor: '#fff' },
  overlayWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 24 },
  overlayAt: { position: 'absolute', width: '80%', marginLeft: '-40%', marginTop: -28, alignItems: 'center' },
  overlay: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 280 },
  bottom: { position: 'absolute', left: 16, right: 92, bottom: 28, gap: 10 },
  seller: { color: '#fff', fontSize: 19, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 6 },
  sellerRow: { alignSelf: 'flex-start' },
  histWrap: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 16 },
  histTitle: { fontSize: 15, fontWeight: '800', color: colors.text, textAlign: 'right', marginBottom: 8 },
  histEmpty: { fontSize: 14, color: colors.muted, textAlign: 'center', padding: 20 },
  histRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  histTxtBtn: { flex: 1, paddingRight: 12 },
  histTxt: { fontSize: 15, color: colors.text, textAlign: 'right' },
  rCard: { flex: 1, margin: 6, paddingBottom: 4 },
  rThumb: { aspectRatio: 3 / 4, borderRadius: 8, overflow: 'hidden', backgroundColor: '#1f2a24' },
  rCap: { fontSize: 13, lineHeight: 18, color: '#111', marginTop: 6 },
  rMeta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  rAv: { width: 20, height: 20, borderRadius: 10, overflow: 'hidden', backgroundColor: '#e5e7eb' },
  rName: { flex: 1, fontSize: 12, color: '#56625A' },
  rLikes: { fontSize: 12, color: '#56625A' },
  rDate: { fontSize: 11, color: '#8a948e', marginTop: 2 },
  gridWrap: { backgroundColor: '#FFFFFF', paddingHorizontal: 4, paddingBottom: 30 },
  gridTile: { flex: 1, aspectRatio: 0.75, margin: 4, borderRadius: 8, overflow: 'hidden', backgroundColor: '#1f2a24', justifyContent: 'flex-end' },
  gridCount: { flexDirection: 'row', alignItems: 'center', gap: 4, margin: 6, alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  gridCountTxt: { fontSize: 11, color: '#fff', fontWeight: '700' },
  rtabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 8, paddingBottom: 8 },
  rHeadBg: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 3, elevation: 3, backgroundColor: '#FFFFFF' },
  rsortRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 8, paddingBottom: 8 },
  rsort: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8, backgroundColor: '#F0F0F2' },
  rtabsFix: { position: 'absolute', left: 0, right: 0, zIndex: 4, elevation: 4, backgroundColor: '#FFFFFF', paddingTop: 2 },
  rtab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: '#F0F0F2' },
  rtabOn: { backgroundColor: '#0B6B3A' },
  rtabTxt: { fontSize: 13, fontWeight: '600', color: '#333' },
  rtabTxtOn: { color: '#fff' },
  uRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eeeeee' },
  uAv: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center' },
  uAvTxt: { fontWeight: '700', color: '#333' },
  uName: { fontWeight: '700', fontSize: 15, color: '#111' },
  uSub: { fontSize: 13, color: '#777' },
  adTag: { position: 'absolute', left: 6, right: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  adTagTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  searchRow: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8, zIndex: 6 },
  searchBack: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  searchInWrap: { flex: 1, height: 40, borderRadius: 20, backgroundColor: '#F0F0F2', flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8 },
  searchInField: { flex: 1, height: 40, color: '#111', fontSize: 15 },
  searchClear: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#C7C7CC', alignItems: 'center', justifyContent: 'center' },
  searchGo: { color: '#0B6B3A', fontSize: 15, fontWeight: '700', paddingHorizontal: 4 },
  searchIn: { flex: 1, height: 40, borderRadius: 20, backgroundColor: '#F0F0F2', color: '#111', paddingHorizontal: 16, fontSize: 15 },
  searchX: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F2', alignItems: 'center', justifyContent: 'center' },
  search: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  caption: { color: '#fff', fontSize: 15, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  capMore: { color: '#fff', fontSize: 14, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  cmtBar: { position: 'absolute', left: 0, right: 0, backgroundColor: '#0B6B3A', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 4, paddingBottom: 4 },
  cmtField: { flex: 1, height: 40, borderRadius: 999, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 18 },
  cmtBarTxt: { color: '#1C2A22', fontSize: 16 },
  rail: { position: 'absolute', right: 6, bottom: 28, alignItems: 'center', gap: 24 },
  railBtn: { width: 60, alignItems: 'center', gap: 2 },
  railTxt: { color: '#fff', fontSize: 13, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 4 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#64748b', borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  avatarOn: { borderColor: colors.primary },
  avatarTxt: { color: '#fff', fontWeight: '800', fontSize: 19 },
  plus: { position: 'absolute', bottom: -6, alignSelf: 'center', width: 18, height: 18, borderRadius: 9, backgroundColor: '#0B6B3A', alignItems: 'center', justifyContent: 'center' },
  topBar: { position: 'absolute', left: 0, right: 0, height: 40, zIndex: 5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  back: { position: 'absolute', left: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  backAr: { position: 'absolute', right: 4, top: 0 },
  tabsWrap: { position: 'absolute', left: 104, right: 120, height: 40, flexGrow: 0 },
  tabs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexGrow: 1, gap: 18, paddingHorizontal: 10 },
  tabTxt: { color: '#fff', fontWeight: '600', fontSize: 14, paddingVertical: 6, textShadowColor: 'rgba(0,0,0,0.75)', textShadowRadius: 4 },
  tabOff: { opacity: 0.7 },
  tabOn: { opacity: 1, fontWeight: '800', borderBottomWidth: 3, borderBottomColor: '#fff', borderRadius: 2 },
  camBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
  leftGrp: { position: 'absolute', left: 12, zIndex: 5, flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent' },
  leftSearch: { paddingLeft: 12, paddingRight: 8, paddingVertical: 8 },
  leftReels: { paddingLeft: 8, paddingRight: 12, paddingVertical: 8 },
  publish: { position: 'absolute', right: 12, zIndex: 5, flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent' },
  pubCam: { paddingLeft: 12, paddingRight: 8, paddingVertical: 8 },
  pubSep: { width: 12, alignSelf: 'stretch', marginVertical: 7, backgroundColor: 'transparent' },
  pubText: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 8, paddingRight: 12, paddingVertical: 8 },
  publishText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  sheetBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  eLabel: { fontSize: 13, fontWeight: '700', color: colors.muted },
  eInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, minHeight: 60, fontSize: 15, color: colors.text, textAlignVertical: 'top' },
  eRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  eChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, maxWidth: 180 },
  eChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  eChipTxt: { fontSize: 13, fontWeight: '600', color: colors.text },
  eChipTxtOn: { color: '#fff' },
  eHint: { fontSize: 12, color: colors.muted },
  eSave: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  eSaveTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: '70%', paddingBottom: 12 },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#d1d5db', marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  close: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#f1efe9', alignItems: 'center', justifyContent: 'center' },
  cmtEmojis: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 10 },
  cmtEmoji: { fontSize: 26 },
  cmtOpenBar: { marginHorizontal: 12, marginTop: 8, marginBottom: 28, height: 60, borderRadius: 999, backgroundColor: '#F2F2F2', flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12 },
  cmtOpenAv: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', backgroundColor: '#4a6b3a', alignItems: 'center', justifyContent: 'center' },
  cmtAv: { width: 28, height: 28, borderRadius: 14, overflow: 'hidden', backgroundColor: '#4a6b3a', alignItems: 'center', justifyContent: 'center' },
  cmtAvTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },
  cmtOpenTxt: { color: '#8e8e93', fontSize: 16 },
  sheetTall: { height: '70%', maxHeight: '70%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 4 },
  sheetX: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F0F0F2', alignItems: 'center', justifyContent: 'center' },
  sheetTitle: { flex: 1, fontWeight: '800', fontSize: 16, color: colors.text, textAlign: 'center' },
  sheetEmpty: { textAlign: 'center', color: colors.muted, padding: 30 },
  cRow: { flexDirection: 'row', gap: 10, padding: 12, alignItems: 'flex-start' },
  cAv: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#64748b', alignItems: 'center', justifyContent: 'center' },
  cAvTxt: { color: '#fff', fontWeight: '700' },
  cName: { fontWeight: '700', color: colors.text, fontSize: 13 },
  cText: { color: colors.text, fontSize: 15, marginTop: 2 },
  inRow: { flexDirection: 'row', gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: colors.border, alignItems: 'flex-end' },
  inInput: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 15, maxHeight: 90 },
  inBtn: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 },
  inBtnTxt: { color: '#fff', fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  empty: { color: '#fff', fontSize: 16, textAlign: 'center' },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10 },
  btnText: { color: '#fff', fontWeight: '700' },
});
