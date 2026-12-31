// Reel, étape 3 : légende, annonce liée (facultatif), durée de visibilité, puis envoi.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, PanResponder, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useAudioPlayer } from 'expo-audio';
import Svg, { Path } from 'react-native-svg';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import Images from 'lucide-react-native/icons/images';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import Plus from 'lucide-react-native/icons/plus';
import { rotStyle } from '../src/reelRot';
import { api, mediaUrl } from '../src/api';
import { uploadVideo } from '../src/media';
import { uploadPhoto } from '../src/photos';
import { StrokesLayer } from '../src/overlays';
import { textStyleOf } from '../src/textMode';
import { getAllAds } from '../src/store';
import { notify } from '../src/notify';
import { markStale } from '../src/reelsFresh';
import { clearDraft, getDraft } from '../src/reelDraft';
import { useAuth } from '../src/auth';
import BackButton from '../src/components/BackButton';
import { useLang } from '../src/i18n';
import { backOnlyHeader } from '../src/components/BackButton';
import { colors, radius } from '../src/theme';
import KeyboardScroll from '../src/components/KeyboardScroll';

const VISIBILITY = [
  { key: '24h', fr: '24 heures', ar: '24 ساعة' },
  { key: '7j', fr: '1 semaine', ar: 'أسبوع' },
  { key: 'always', fr: 'Toujours', ar: 'دائماً' },
];

export default function ReelFinaliser() {
  const { uri, remote: remoteParam, poster: posterParam, overlaySize, overlayColor, dur, start, overlay, overlayPos, rotate, draw, kind, photos: rawPhotos, overlays: rawOverlays, durations: rawDurations, draws: rawDraws, pstickers: rawPStk, tstyles: rawTStyles, muted, speed, repeat, stickers: rawStickers } = useLocalSearchParams();
  const isPhotos = kind === 'photos';
  const { user } = useAuth();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const [caption, setCaption] = useState('');
  const [visible, setVisible] = useState('7j');
  const [audience, setAudience] = useState('all'); // qui peut voir : tout le monde ou abonnés seulement (comme la vidéo)
  const [ads, setAds] = useState([]);
  const [adId, setAdId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [cur, setCur] = useState(0); // position dans le montage, en secondes
  const [trackW, setTrackW] = useState(0);
  const insets = useSafeAreaInsets();
  // Aperçu lisible : la copie envoyée à l'étape précédente, lue sur la plage choisie (touchez pour lire / pause)
  const videoUrl = !isPhotos && remoteParam ? mediaUrl(String(remoteParam)) : null;
  const player = useVideoPlayer(videoUrl, (p) => { p.loop = false; p.muted = false; });
  // Réglages choisis à l'éditeur, appliqués à l'aperçu comme dans le fil
  const musicUri = getDraft().music && getDraft().music.uri ? getDraft().music.uri : null;
  const dm = getDraft().music || {};
  const musicPlayer = useAudioPlayer(musicUri);
  // En quittant l'aperçu, la musique s'arrête
  useFocusEffect(useCallback(() => () => { try { musicPlayer && musicPlayer.pause(); } catch {} }, [musicPlayer]));
  const previewStickers = useMemo(() => { try { return JSON.parse(String(rawStickers || '[]')); } catch { return []; } }, [rawStickers]);
  useEffect(() => {
    try { player.muted = muted === '1'; player.playbackRate = Number(speed) || 1; player.loop = repeat !== '0'; } catch {}
  }, [player, muted, speed, repeat, musicUri]);
  const [playing, setPlaying] = useState(false);
  const [pIdx, setPIdx] = useState(0); // diaporama : photo affichée
  const [pPlaying, setPPlaying] = useState(true); // diaporama : lecture en cours
  const isPlaying = isPhotos ? pPlaying : playing;
  useEffect(() => {
    if (!musicPlayer) return;
    try { musicPlayer.loop = true; musicPlayer.volume = dm.vol == null ? 1 : dm.vol; if (isPlaying) { musicPlayer.seekTo(Math.round(dm.start || 0)); musicPlayer.play(); } else musicPlayer.pause(); } catch {}
  }, [musicPlayer, isPlaying]);
  useFocusEffect(useCallback(() => () => { try { player.pause(); } catch {} }, [player]));
  const [box, setBox] = useState({ w: 0, h: 0 });
  const rangeStart = Number(start) || 0;
  const rangeEnd = rangeStart + (Number(dur) || 60);
  useEffect(() => {
    if (!videoUrl) return;
    // Première image visible : lecture très courte en silence, puis retour au début (sinon l'aperçu reste noir)
    const prime = () => { try { player.muted = true; player.currentTime = rangeStart; player.play(); setTimeout(() => { try { player.pause(); player.currentTime = rangeStart; player.muted = muted === '1'; } catch {} }, 250); } catch {} };
    const sub = player.addListener('statusChange', ({ status }) => { if (status === 'readyToPlay') prime(); });
    if (player.status === 'readyToPlay') prime();
    const id = setInterval(() => {
      try {
        if (player.playing && player.currentTime >= rangeEnd - 0.2) { player.currentTime = rangeStart; }
        setPlaying(player.playing);
        setCur(Math.max(0, player.currentTime - rangeStart));
      } catch { /* lecteur pas prêt */ }
    }, 250);
    return () => { clearInterval(id); sub.remove(); try { player.pause(); } catch {} };
  }, [player, videoUrl, rangeStart, rangeEnd]);
  function togglePlay() {
    try {
      if (player.playing) { player.pause(); return; }
      if (player.currentTime < rangeStart || player.currentTime >= rangeEnd - 0.2) player.currentTime = rangeStart;
      player.play();
    } catch { /* lecteur pas prêt */ }
  }
  // Barre de défilement : avancer ou reculer dans le montage choisi
  const scrubRef = useRef({}); scrubRef.current = { start: rangeStart, len: Math.max(1, rangeEnd - rangeStart), w: trackW, player };
  const seekTo = (t) => {
    const { start: st, len, player: pl } = scrubRef.current;
    const c = Math.min(Math.max(0, t), len);
    try { pl.currentTime = st + c; } catch { /* lecteur pas prêt */ }
    setCur(c);
  };
  const seekX = (x) => { const { w, len } = scrubRef.current; if (w > 0) seekTo((x / w) * len); };
  const scrubPan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => seekX(e.nativeEvent.locationX),
    onPanResponderMove: (e) => seekX(e.nativeEvent.locationX),
  }), []);
  const jump = (d) => { try { seekTo((player.currentTime - rangeStart) + d); } catch { /* lecteur pas prêt */ } };
  const frac = Math.min(1, cur / Math.max(1, rangeEnd - rangeStart));

  // Texte et dessin posés dans l'éditeur (mêmes positions, en fractions de l'écran)
  const textPos = (() => { try { return overlayPos ? JSON.parse(String(overlayPos)) : { x: 0.5, y: 0.5 }; } catch { return { x: 0.5, y: 0.5 }; } })();
  const strokes = (() => { try { return draw ? JSON.parse(String(draw)) : []; } catch { return []; } })();
  const photoList = isPhotos ? (() => { try { return JSON.parse(String(rawPhotos || '[]')); } catch { return []; } })() : [];
  const videoSecs = Math.round(Number(dur) || 0);
  // Diaporama : dessins, autocollants, textes et durées de chaque photo, comme dans l'éditeur
  const parseList = (raw) => { try { return JSON.parse(String(raw || '[]')); } catch { return []; } };
  const pDrawList = isPhotos ? parseList(rawDraws) : [];
  const pStkList = isPhotos ? parseList(rawPStk) : [];
  const pTexts = isPhotos ? parseList(rawOverlays) : [];
  const pTStyles = isPhotos ? parseList(rawTStyles) : [];
  const pDurs = isPhotos ? parseList(rawDurations) : [];
  useEffect(() => {
    if (!isPhotos || !pPlaying || photoList.length < 1) return;
    const t = setTimeout(() => setPIdx((i) => (i + 1) % photoList.length), (Number(pDurs[pIdx]) || 3) * 1000);
    return () => clearTimeout(t);
  }, [isPhotos, pPlaying, pIdx, photoList.length, pDurs[pIdx]]);

  useEffect(() => {
    if (!user) return;
    getAllAds().then((all) => setAds(all.filter((a) => a.owner === user.id).slice(0, 40))).catch(() => setAds([]));
  }, [user]);

  async function publish() {
    if (busy) return;
    setBusy(true); setPct(0);
    try {
      if (isPhotos) {
        // photos : envoyées une à une, puis le reel est créé avec leurs adresses
        const list = JSON.parse(String(rawPhotos || '[]'));
        const urls = [];
        for (let i = 0; i < list.length; i++) {
          urls.push(await uploadPhoto(list[i]));
          setPct(Math.round(((i + 1) / list.length) * 100));
        }
        await api.reelAdd({ kind: 'photos', photos: urls, overlays: JSON.parse(String(rawOverlays || '[]')), durations: JSON.parse(String(rawDurations || '[]')), photo_draw: JSON.parse(String(rawDraws || '[]')), photo_stickers: JSON.parse(String(rawPStk || '[]')), music_id: getDraft().music && getDraft().music.id ? getDraft().music.id : '', music: getDraft().music && getDraft().music.data ? getDraft().music.data : '', caption: caption.trim(), ad_id: adId, visible });
      } else {
        const url = remoteParam ? String(remoteParam) : await uploadVideo(String(uri), setPct); // déjà envoyée à l'étape précédente
        await api.reelAdd({
          video_id: url.split('/').pop(), poster: posterParam ? String(posterParam) : '', dur_sec: Math.round(Number(dur) || 60), start_sec: Math.round(Number(start) || 0),
          caption: caption.trim(), overlay: String(overlay || ''), overlay_size: Number(overlaySize) || 1, overlay_color: overlayColor ? String(overlayColor) : '#ffffff', overlay_pos: overlayPos ? JSON.parse(String(overlayPos)) : null, draw: draw ? JSON.parse(String(draw)) : null, muted: muted === '1', speed: Number(speed) || 1, repeat: repeat !== '0', stickers: rawStickers ? JSON.parse(String(rawStickers)) : [], music: getDraft().music && getDraft().music.data ? getDraft().music.data : '', music_id: getDraft().music && getDraft().music.id ? getDraft().music.id : '', music_start: Math.round(dm.start || 0), music_end: Math.round(dm.end || 0), music_vol: dm.vol == null ? 1 : dm.vol, rotate: Number(rotate) || 0, ad_id: adId, visible, audience,
        });
      }
      clearDraft();
      markStale();
      notify(ar ? 'تم نشر الريل ✓' : 'Reel publié ✓');
      router.dismissAll();
      router.replace('/(tabs)/reels');
    } catch (e) {
      Alert.alert(ar ? 'تعذّر النشر' : 'Publication impossible',
        e.code === 'big' ? (ar ? 'الفيديو أثقل من 20 ميغابايت.' : 'La vidéo dépasse 20 Mo.') : (ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.'));
    } finally { setBusy(false); }
  }

  return (
    <View style={s.root}>
      <Stack.Screen options={{ title: ar ? 'نشر' : 'Publier', ...backOnlyHeader(ar) }} />
      <KeyboardScroll contentContainerStyle={{ padding: 20, gap: 18 }}>
        {/* 2) Aperçu de ce qui va être publié */}
        <View style={s.preview} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
          {isPhotos && photoList[pIdx] ? (
            <>
              <Image source={{ uri: photoList[pIdx].uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              <StrokesLayer strokes={pDrawList[pIdx] || []} />
              {(pStkList[pIdx] || []).map((st, i) => (
                <View key={i} pointerEvents="none" style={{ position: 'absolute', left: st.x * box.w - (st.s * box.w) / 2, top: st.y * box.h - (st.s * box.w) / 2, width: st.s * box.w, height: st.s * box.w }}>
                  <Image source={{ uri: mediaUrl(st.u) }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                </View>
              ))}
              {!!(pTexts[pIdx] || '').trim() && box.w > 0 && (() => {
                const ts = pTStyles[pIdx] || {};
                const tp = ts.tpos || { x: 0.5, y: 0.38, s: 1 };
                const k = box.w / 390; // l'éditeur utilise une largeur de référence de 390 pt
                return (
                  <View pointerEvents="none" style={{ position: 'absolute', left: 0, width: box.w, top: tp.y * box.h, alignItems: 'center', transform: [{ translateX: (tp.x - 0.5) * box.w }] }}>
                    <View style={{ transform: [{ rotate: (tp.r || 0) + 'deg' }] }}>
                      <Text style={textStyleOf(ts.tfont, 20 * tp.s * k, ts.tcolor, ts.talign, ts.tbg)}>{pTexts[pIdx].trim()}</Text>
                    </View>
                  </View>
                );
              })()}
            </>
          ) : videoUrl && box.w > 0 ? (
            <>
              <VideoView player={player} style={rotStyle(Number(rotate) || 0, box.w, box.h)} contentFit="contain" nativeControls={false} />
              {previewStickers.map((st, i) => (
                <View key={i} pointerEvents="none" style={{ position: 'absolute', left: st.x * box.w - (st.s * box.w) / 2, top: st.y * box.h - (st.s * box.w) / 2, width: st.s * box.w, height: st.s * box.w }}>
                  <Image source={{ uri: mediaUrl(st.u) }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                </View>
              ))}
              {strokes.length > 0 && (
                <Svg style={StyleSheet.absoluteFill} viewBox="0 0 1 1" preserveAspectRatio="none" pointerEvents="none">
                  {strokes.map((st, i) => (
                    <Path key={i} d={st.p.map((q, j) => (j ? 'L' : 'M') + q[0] + ' ' + q[1]).join(' ')} stroke={st.c} strokeWidth={st.w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                </Svg>
              )}
              {!!overlay && (
                <View pointerEvents="none" style={[s.textOver, { width: box.w * 0.8, left: (Number(textPos.x) || 0.5) * box.w - box.w * 0.4, top: (Number(textPos.y) || 0.5) * box.h - 18 }]}>
                  <Text style={[s.overTxt, { fontSize: 15 * (Number(overlaySize) || 1), color: overlayColor ? String(overlayColor) : '#fff' }]}>{String(overlay)}</Text>
                </View>
              )}
              <Pressable style={StyleSheet.absoluteFill} onPress={togglePlay} accessibilityLabel={ar ? 'تشغيل' : 'Lire'}>
                <View style={s.playWrap}>
                  {playing ? <Pause size={30} color="#fff" fill="#fff" /> : <Play size={30} color="#fff" fill="#fff" />}
                </View>
              </Pressable>
            </>
          ) : (
            <View style={s.previewDark}><Clapperboard size={34} color="#fff" /></View>
          )}
          <View style={s.previewBadge}>
            {isPhotos
              ? <><Images size={13} color="#fff" /><Text style={s.previewBadgeTxt}>{ar ? `${photoList.length} صور` : `${photoList.length} photo(s)`}</Text></>
              : <Text style={s.previewBadgeTxt}>{ar ? `فيديو · ${videoSecs} ث` : `Vidéo · ${videoSecs} s`}</Text>}
          </View>
        </View>

        {isPhotos && photoList.length > 0 && (
          <View style={s.scrubRow}>
            <Pressable style={s.jumpBtn} onPress={() => setPIdx((i) => (i - 1 + photoList.length) % photoList.length)} accessibilityLabel={ar ? 'الصورة السابقة' : 'Photo précédente'}>
              <Text style={s.jumpTxt}>‹</Text>
            </Pressable>
            <Pressable style={s.jumpBtn} onPress={() => { const n = !pPlaying; setPPlaying(n); try { if (n) musicPlayer.play(); else musicPlayer.pause(); } catch {} }} accessibilityLabel={pPlaying ? (ar ? 'إيقاف' : 'Pause') : (ar ? 'تشغيل' : 'Lecture')}>
              {pPlaying ? <Pause size={16} color={colors.text} fill={colors.text} /> : <Play size={16} color={colors.text} fill={colors.text} />}
            </Pressable>
            <Pressable style={s.jumpBtn} onPress={() => setPIdx((i) => (i + 1) % photoList.length)} accessibilityLabel={ar ? 'الصورة التالية' : 'Photo suivante'}>
              <Text style={s.jumpTxt}>›</Text>
            </Pressable>
            <View style={s.segRow}>
              {photoList.map((_, i) => (
                <Pressable key={i} style={[s.seg, i === pIdx && s.segOn]} onPress={() => setPIdx(i)} hitSlop={6} accessibilityLabel={(ar ? 'صورة ' : 'Photo ') + (i + 1)} />
              ))}
            </View>
          </View>
        )}

        {videoUrl && (
          <View style={s.scrubRow}>
            <Pressable style={s.jumpBtn} onPress={() => jump(-5)} accessibilityLabel={ar ? 'رجوع 5 ثوان' : 'Reculer de 5 secondes'}>
              <Text style={s.jumpTxt}>−5 s</Text>
            </Pressable>
            <View style={s.scrubTrack} onLayout={(e) => setTrackW(e.nativeEvent.layout.width)} {...scrubPan.panHandlers}>
              <View style={s.scrubBase} pointerEvents="none" />
              <View style={[s.scrubFill, { width: (frac * 100) + '%' }]} pointerEvents="none" />
              <View style={[s.scrubKnob, { left: (frac * 100) + '%' }]} pointerEvents="none" />
            </View>
            <Pressable style={s.jumpBtn} onPress={() => jump(5)} accessibilityLabel={ar ? 'تقدم 5 ثوان' : 'Avancer de 5 secondes'}>
              <Text style={s.jumpTxt}>+5 s</Text>
            </Pressable>
          </View>
        )}
        <Text style={s.label}>{ar ? 'الوصف' : 'Légende'}</Text>
        <TextInput style={s.input} value={caption} onChangeText={setCaption} maxLength={200} multiline
          placeholder={ar ? 'اكتب وصفاً قصيراً' : 'Un petit texte pour accompagner le reel'} />

        {/* 3) Pas d'annonce : lien direct pour en déposer une, au lieu d'un simple message */}
        {/* 4) Réglages regroupés dans une seule carte */}
        <View style={s.card}>
          <Text style={s.label}>{ar ? 'ربط بإعلان (اختياري)' : 'Lier à une annonce (facultatif)'}</Text>
          {!user ? null : ads.length === 0 ? (
            <Pressable style={s.emptyLink} onPress={() => router.push('/(tabs)/deposer')}>
              <Plus size={16} color={colors.primary} />
              <Text style={s.emptyLinkTxt}>{ar ? 'لا توجد إعلانات بعد. أضف إعلاناً أولاً' : 'Aucune annonce. Déposer une annonce d’abord'}</Text>
            </Pressable>
          ) : (
            <View style={s.chips}>
              <Pressable onPress={() => setAdId(null)} style={[s.chip, !adId && s.chipOn]}>
                <Text style={[s.chipTxt, !adId && s.chipTxtOn]}>{ar ? 'بدون' : 'Aucune'}</Text>
              </Pressable>
              {ads.map((a) => (
                <Pressable key={a.id} onPress={() => setAdId(a.id)} style={[s.chip, adId === a.id && s.chipOn]}>
                  <Text numberOfLines={1} style={[s.chipTxt, adId === a.id && s.chipTxtOn]}>{a.title || a.id}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[s.label, { marginTop: 6 }]}>{ar ? 'مدة الظهور' : 'Visible pendant'}</Text>
          <View style={s.chips}>
            {VISIBILITY.map((v) => (
              <Pressable key={v.key} onPress={() => setVisible(v.key)} style={[s.chip, visible === v.key && s.chipOn]}>
                <Text style={[s.chipTxt, visible === v.key && s.chipTxtOn]}>{ar ? v.ar : v.fr}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[s.label, { marginTop: 6 }]}>{ar ? 'من يمكنه المشاهدة' : 'Qui peut voir'}</Text>
          <View style={s.chips}>
            {[{ key: 'all', fr: 'Tout le monde', ar: 'الجميع' }, { key: 'followers', fr: 'Abonnés seulement', ar: 'المتابعون فقط' }].map((a) => (
              <Pressable key={a.key} onPress={() => setAudience(a.key)} style={[s.chip, audience === a.key && s.chipOn]}>
                <Text style={[s.chipTxt, audience === a.key && s.chipTxtOn]}>{ar ? a.ar : a.fr}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </KeyboardScroll>

      {/* Bouton toujours visible, au-dessus de la zone du téléphone */}
      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {busy && <ActivityIndicator color={colors.primary} style={{ marginBottom: 6 }} />}
        <Pressable style={[s.btn, busy && { opacity: 0.6 }]} onPress={publish} disabled={busy}>
          {busy ? <Text style={s.btnTxt}>{ar ? `جارٍ الرفع ${pct}%` : `Envoi ${pct} %`}</Text> : <Text style={s.btnTxt}>{ar ? 'نشر الريل' : 'Publier le reel'}</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  label: { fontWeight: '800', color: colors.text, textAlign: 'center', fontSize: 15 },
  muted: { color: colors.muted },
  input: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, minHeight: 60, textAlignVertical: 'top', textAlign: 'center', fontSize: 15 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, maxWidth: 220 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { color: colors.text, fontWeight: '600' },
  chipTxtOn: { color: '#fff' },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  preview: { height: 240, borderRadius: radius.l, overflow: 'hidden', backgroundColor: '#111', justifyContent: 'flex-end' },
  textOver: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  overTxt: { color: '#fff', fontSize: 15, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4 },
  playWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.15)' },
  previewDark: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1f2937' },
  previewTxt: { position: 'absolute', left: 12, right: 12, top: '40%', color: '#fff', fontSize: 18, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6 },
  previewBadge: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 5, margin: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  previewBadgeTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },
  card: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 12 },
  emptyLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  emptyLinkTxt: { color: colors.primary, fontWeight: '700', textAlign: 'center' },
  footer: { padding: 12, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
  scrubRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  jumpBtn: { paddingHorizontal: 12, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, justifyContent: 'center' },
  jumpTxt: { fontWeight: '700', color: colors.text, fontSize: 13 },
  segRow: { flex: 1, flexDirection: 'row', gap: 4 },
  seg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.border },
  segOn: { backgroundColor: colors.primary },
  scrubTrack: { flex: 1, height: 32, justifyContent: 'center' },
  scrubBase: { position: 'absolute', left: 0, right: 0, top: 13, height: 6, borderRadius: 3, backgroundColor: colors.border },
  scrubFill: { position: 'absolute', left: 0, top: 13, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  scrubKnob: { position: 'absolute', top: 8, width: 16, height: 16, borderRadius: 8, marginLeft: -8, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.white },
});
