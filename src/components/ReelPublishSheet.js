// Feuille du bas de l'éditeur de reels : aperçu, légende, visibilité, public, annonce, puis publication.
// Reste dans l'éditeur : la vidéo est déjà envoyée, on ne fait que créer le reel.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import X from 'lucide-react-native/icons/x';
import { api } from '../api';
import { getAllAds } from '../store';
import { notify } from '../notify';
import { markStale } from '../reelsFresh';
import { clearDraft, getDraft } from '../reelDraft';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { colors } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const VISIBILITY = [
  { key: '24h', fr: '24 heures', ar: '24 ساعة' },
  { key: '7j', fr: '1 semaine', ar: 'أسبوع' },
  { key: 'always', fr: 'Toujours', ar: 'دائماً' },
];
const AUDIENCE = [
  { key: 'all', fr: 'Tout le monde', ar: 'الجميع' },
  { key: 'followers', fr: 'Abonnés seulement', ar: 'المتابعون فقط' },
];

export default function ReelPublishSheet({ data, player, onClose }) {
  const insetBottom = useSafeAreaInsets().bottom; // bouton « Publier » au-dessus des boutons du téléphone
  const { user } = useAuth();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const [caption, setCaption] = useState('');
  const [visible, setVisible] = useState('7j');
  const [audience, setAudience] = useState('all');
  const [ads, setAds] = useState([]);
  const [adId, setAdId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [pct, setPct] = useState(0);
  const [editingCap, setEditingCap] = useState(false); // écran dédié à la description
  // Fenêtre de la légende : se ferme en glissant l'en-tête vers le bas
  const capTy = useRef(new Animated.Value(0)).current;
  const capCloseRef = useRef(null);
  capCloseRef.current = () => setEditingCap(false);
  useEffect(() => { if (editingCap) capTy.setValue(0); }, [editingCap]);
  const capDrag = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (g.dy > 0) capTy.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 120 || g.vy > 0.9) {
        Animated.timing(capTy, { toValue: 800, duration: 180, useNativeDriver: true }).start(() => { capTy.setValue(0); if (capCloseRef.current) capCloseRef.current(); });
      } else {
        Animated.spring(capTy, { toValue: 0, useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => { Animated.spring(capTy, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;
  const [open, setOpen] = useState(null); // section ouverte : 'visible' | 'audience' | 'ad' | null
  const anim = useRef(new Animated.Value(0)).current; // la barre glisse vers le pourcentage reçu
  useEffect(() => { Animated.timing(anim, { toValue: pct, duration: 300, useNativeDriver: false }).start(); }, [pct]);
  const dragY = useRef(new Animated.Value(0)).current; // position de la feuille pendant le glissement
  const dragRef = useRef({}); dragRef.current = { busy, onClose };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, // comme la feuille de musique : l'en-tête répond dès le toucher
    onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (g.dy > 0) dragY.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      const { busy: isBusy, onClose: close } = dragRef.current;
      if (!isBusy && (g.dy > 120 || g.vy > 0.8)) {
        Animated.timing(dragY, { toValue: 700, duration: 180, useNativeDriver: true }).start(() => { dragY.setValue(0); close(); });
      } else {
        Animated.spring(dragY, { toValue: 0, useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => { Animated.spring(dragY, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;
  const [failed, setFailed] = useState(false);
  const remoteRef = useRef(null); // adresse de la vidéo déjà envoyée : un nouvel essai ne la renvoie pas

  // Nouvelle feuille : on repart à zéro
  useEffect(() => { remoteRef.current = null; setPct(0); setFailed(false); setPlaying(false); setOpen(null); dragY.setValue(0); }, [data]);

  useEffect(() => {
    if (!user) return;
    getAllAds().then((all) => setAds(all.filter((a) => a.owner === user.id).slice(0, 40))).catch(() => setAds([]));
  }, [user]);

  // L'aperçu reste à l'arrêt tant qu'on ne le relance pas ici
  // Aperçu en boucle sur la plage choisie, jusqu'à l'arrêt
  useEffect(() => {
    if (!playing || !data || data.previewEnd == null) return undefined;
    const id = setInterval(() => {
      try { if (player.currentTime >= data.previewEnd - 0.15) player.currentTime = data.previewStart || 0; } catch {}
    }, 100);
    return () => clearInterval(id);
  }, [playing, data, player]);
  function togglePlay() {
    try {
      if (!playing && data && data.previewStart != null && (player.currentTime < data.previewStart || player.currentTime >= data.previewEnd)) player.currentTime = data.previewStart;
      if (playing) player.pause(); else player.play();
      setPlaying(!playing);
    } catch {}
  }

  // Reel photos : les photos sont envoyées une à une, puis le reel est créé avec leurs adresses
  async function publishPhotos() {
    if (busy || !data) return;
    setBusy(true); setPct(0);
    try {
      let urls;
      try { urls = await data.sendPhotos((p) => setPct(p)); } catch (e) { e.step = 'envoi des photos'; throw e; }
      const m = getDraft().music || {};
      try {
        await api.reelAdd({
          kind: 'photos', photos: urls, overlays: data.overlays, durations: data.durations,
          photo_draw: data.photoDraw, photo_stickers: data.photoStickers, photo_tstyles: data.photoTstyles,
          music_id: m.id ? m.id : '', music: m.data ? m.data : '',
          caption: caption.trim(), ad_id: adId, visible, audience,
        });
      } catch (e) { e.step = 'création du reel'; throw e; }
      clearDraft();
      markStale();
      notify(ar ? 'تم نشر الريل ✓' : 'Reel publié ✓');
      router.dismissAll();
      router.replace('/(tabs)/reels');
    } catch (e) {
      Alert.alert(ar ? 'تعذّر النشر' : 'Publication impossible',
        (e && e.step ? e.step + ' : ' : '') + (ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.') + '\n(' + String((e && (e.code || e.message)) || e) + ')');
    } finally { setBusy(false); }
  }

  const label = (list, key) => { const o = list.find((x) => x.key === key); return o ? (ar ? o.ar : o.fr) : ''; };
  const adName = (ads.find((a) => a.id === adId) || {}).title;
  const summary = [label(VISIBILITY, visible), label(AUDIENCE, audience), adName].filter(Boolean).join(' · ');

  async function publish() {
    if (data && data.photos) return publishPhotos();
    if (busy || !data) return;
    setBusy(true); setFailed(false); setPct(0);
    try {
      if (!remoteRef.current) {
        // Pendant l'envoi : plus de lecture ni de son, sinon le son continue sans image
        try { player.pause(); player.muted = true; player.replace(null); } catch {}
        remoteRef.current = await data.upload((p) => setPct(p));
      }
      const poster = await data.makePoster(remoteRef.current);
      const m = getDraft().music || {};
      await api.reelAdd({
        video_id: String(remoteRef.current).split('/').pop(), poster: poster || '', dur_sec: Math.round(Number(data.dur) || 60), start_sec: Math.round(Number(data.start) || 0),
        caption: caption.trim(), overlay: String(data.overlay || ''), overlay_size: Number(data.overlaySize) || 1, overlay_color: data.overlayColor || '#ffffff',
        overlay_pos: data.overlayPos || null, draw: data.draw && data.draw.length ? data.draw : null,
        muted: !!data.muted, speed: Number(data.speed) || 1, repeat: data.repeat !== false, stickers: data.stickers || [],
        music: m.data ? m.data : '', music_id: m.id ? m.id : '', music_start: Math.round(m.start || 0), music_end: Math.round(m.end || 0), music_vol: m.vol == null ? 1 : m.vol,
        rotate: Number(data.rotate) || 0, ad_id: adId, visible, audience,
      });
      clearDraft();
      markStale();
      notify(ar ? 'تم نشر الريل ✓' : 'Reel publié ✓');
      router.dismissAll();
      router.replace('/(tabs)/reels');
    } catch (e) {
      // La feuille reste ouverte avec ses réglages : on peut réessayer sans tout refaire
      setFailed(true);
      try { player.replace(data.uri); player.muted = !!data.muted; } catch {}
      const where = e && e.step ? e.step + ' : ' : '';
      const why = e && e.code === 'big' ? (ar ? 'الفيديو أثقل من 20 ميغابايت.' : 'La vidéo dépasse 20 Mo.') : (ar ? 'تحقق من الاتصال ثم حاول مرة أخرى.' : 'Vérifiez la connexion, puis reprenez.');
      Alert.alert(ar ? 'تعذّر النشر' : 'Envoi interrompu', where + why + (e && e.message ? '\n(' + e.message + ')' : ''));
    } finally { setBusy(false); }
  }

  const Segments = ({ items, value, onChange }) => (
    <View style={s.segWrap}>
      {items.map((o) => {
        const on = value === o.key;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} style={[s.seg, on && s.segOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
            {on ? <Check size={14} color={colors.primary} /> : null}
            <Text style={[s.segTxt, on && s.segTxtOn]}>{ar ? o.ar : o.fr}</Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <Modal visible={!!data} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <Pressable style={s.fill} onPress={() => { if (!busy) onClose(); }} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'} />
        {busy ? (
          <View style={s.progWrap} pointerEvents="none">
            <Text style={s.progTxt} accessibilityLiveRegion="polite">{pct <= 0 ? (data && data.photos ? (ar ? 'جارٍ إرسال الصور' : 'Envoi des photos') : (ar ? 'جارٍ تحضير الفيديو' : 'Préparation de la vidéo')) : pct >= 100 ? (ar ? 'جارٍ النشر…' : 'Publication…') : (ar ? `جارٍ الرفع ${pct}%` : `Envoi ${pct} %`)}</Text>
            <View style={s.progBar}>
              <Animated.View style={[s.progFill, { width: anim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]} />
            </View>
          </View>
        ) : null}
        <Animated.View style={[s.sheet, { transform: [{ translateY: dragY }] }]}>
          <View {...pan.panHandlers}>
          <View style={s.grab} />
          <View style={s.head}>
            <Text style={s.title}>{ar ? 'نشر الريل' : 'Publier le reel'}</Text>
            <Pressable onPress={onClose} style={s.close} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'} hitSlop={8}>
              <X size={18} color="#1d2b24" />
            </Pressable>
          </View>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={s.body}>
            <View style={{ marginBottom: 14 }}>
              {!(data && data.photos) && (
              <View style={{ alignItems: 'center' }}>
                <Pressable onPress={togglePlay} style={s.playSmall} accessibilityRole="button" accessibilityLabel={playing ? (ar ? 'إيقاف مؤقت' : 'Pause') : (ar ? 'تشغيل' : 'Lecture')}>
                  {playing ? <Pause size={14} color="#fff" /> : <Play size={14} color="#fff" />}
                </Pressable>
              </View>
              )}
              <Pressable onPress={() => setEditingCap(true)} style={[s.input, { justifyContent: 'center', minHeight: 56, marginTop: 12 }]} accessibilityRole="button">
                <Text style={{ textAlign: 'center', fontSize: 15, color: caption ? '#1d2b24' : '#9ca3af' }} numberOfLines={2}>{caption || (ar ? 'أضف وصفاً (اختياري)' : 'Ajouter une légende')}</Text>
              </Pressable>
              <Text style={s.count}>{caption.length}/200</Text>
            </View>

            <View style={s.card}>
              <Pressable style={s.row} onPress={() => setOpen(open === 'visible' ? null : 'visible')} accessibilityRole="button">
                <Text style={s.rowLabel}>{ar ? 'مدة الظهور' : 'Visible'}</Text>
                <Text style={s.rowVal}>{(() => { const o = VISIBILITY.find((v) => v.key === visible); return o ? (ar ? o.ar : o.fr) : ''; })()}  ›</Text>
              </Pressable>
              {open === 'visible' ? <View style={s.rowOpen}><Segments items={VISIBILITY} value={visible} onChange={(v) => { setVisible(v); setOpen(null); }} /></View> : null}

              <Pressable style={[s.row, s.rowLine]} onPress={() => setOpen(open === 'audience' ? null : 'audience')} accessibilityRole="button">
                <Text style={s.rowLabel}>{ar ? 'من يمكنه المشاهدة' : 'Qui peut voir'}</Text>
                <Text style={s.rowVal}>{(() => { const o = AUDIENCE.find((v) => v.key === audience); return o ? (ar ? o.ar : o.fr) : ''; })()}  ›</Text>
              </Pressable>
              {open === 'audience' ? <View style={s.rowOpen}><Segments items={AUDIENCE} value={audience} onChange={(v) => { setAudience(v); setOpen(null); }} /></View> : null}

              <Pressable style={[s.row, s.rowLine]} onPress={() => setOpen(open === 'ad' ? null : 'ad')} accessibilityRole="button">
                <Text style={s.rowLabel}>{ar ? 'ربط بإعلان' : 'Annonce liée'}</Text>
                <Text style={s.rowVal}>{(ads.find((a) => a.id === adId) || {}).title || (ar ? 'بدون' : 'Aucune')}  ›</Text>
              </Pressable>
              {open === 'ad' ? (
                <View style={s.rowOpen}>
                  {!user ? null : ads.length === 0 ? (
                    <View style={s.emptyCard}>
                      <Text style={s.emptyTitle}>{ar ? 'لا توجد إعلانات بعد' : 'Aucune annonce'}</Text>
                    </View>
                  ) : (
                    <View style={s.adList}>
                      {ads.map((a, i) => {
                        const on = adId === a.id;
                        return (
                          <Pressable key={a.id} onPress={() => { setAdId(on ? null : a.id); setOpen(null); }} style={[s.adRow, i > 0 && s.adRowBorder]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                            <Text numberOfLines={1} style={[s.adTxt, on && s.adTxtOn]}>{a.title || a.id}</Text>
                            <View style={[s.radio, on && s.radioOn]}>{on ? <Check size={12} color="#fff" /> : null}</View>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              ) : null}
            </View>
          </ScrollView>

          <View style={[s.footer, { paddingBottom: Math.max(insetBottom, Platform.OS === 'android' ? 48 : 26) + 8 }]}>
            <Pressable style={[s.btn, busy && { opacity: 0.6 }]} onPress={publish} disabled={busy} accessibilityRole="button">
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{failed ? (ar ? 'متابعة' : 'Reprendre') : (ar ? 'نشر الريل' : 'Publier le reel')}</Text>}
            </Pressable>
          </View>
        </Animated.View>
      </View>
      <Modal visible={editingCap} transparent animationType="slide" onRequestClose={() => setEditingCap(false)}>
        <KeyboardAvoidingView behavior="padding" style={s.capBackdrop}>
          <Animated.View style={[s.capSheet, { transform: [{ translateY: capTy }] }]}>
            <View {...capDrag.panHandlers} style={s.capHead}>
              <Pressable onPress={() => setEditingCap(false)} hitSlop={10} accessibilityRole="button">
                <Text style={s.capDone}>{ar ? 'تم' : 'Terminé'}</Text>
              </Pressable>
            </View>
            <TextInput autoFocus value={caption} onChangeText={setCaption} maxLength={200} multiline
              style={[s.input, { textAlign: 'center', minHeight: 120 }]}
              placeholder={ar ? 'أضف وصفاً (اختياري)' : 'Ajouter une légende'} placeholderTextColor="#9ca3af" />
            <Text style={s.count}>{caption.length}/200</Text>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  fill: { flex: 1 },
  sheet: { maxHeight: '86%', backgroundColor: '#faf6ee', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8 },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#d6d0c4', marginBottom: 10 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 12 },
  title: { fontSize: 19, fontWeight: '800', color: '#1d2b24' },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#ece6d8', alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 20 },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e6e0d2', marginBottom: 4 },
  previewBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  previewTitle: { fontSize: 15, fontWeight: '700', color: '#1d2b24' },
  previewSub: { fontSize: 12, color: '#6b7280', marginTop: 1 },
  capBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  capSheet: { backgroundColor: '#faf6ee', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 30 },
  capHead: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 10 },
  capDone: { fontSize: 16, fontWeight: '700', color: '#0b6b3a' },
  playSmall: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#1d2b24', alignItems: 'center', justifyContent: 'center' },
  thumbWide: { height: 110, borderRadius: 12, backgroundColor: '#3a3a3a', alignItems: 'center', justifyContent: 'flex-start', paddingTop: 8 },
  playCircle: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#e6e0d2', overflow: 'hidden' },
  row: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 14 },
  rowLine: { borderTopWidth: 1, borderTopColor: '#efe9dc' },
  rowLabel: { fontSize: 15, color: '#1d2b24', fontWeight: '500' },
  rowVal: { fontSize: 14, color: '#0b6b3a', fontWeight: '700' },
  rowOpen: { paddingHorizontal: 14, paddingBottom: 14 },
  label: { fontSize: 13, fontWeight: '700', color: '#1d2b24', marginTop: 16, marginBottom: 8, textAlign: 'center' },
  input: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e6e0d2', paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: '#111', minHeight: 48, textAlign: 'center' },
  count: { alignSelf: 'flex-end', fontSize: 11, color: '#9ca3af', marginTop: 4 },
  segWrap: { flexDirection: 'row', backgroundColor: '#ece6d8', borderRadius: 12, padding: 3, gap: 3 },
  seg: { flex: 1, height: 36, borderRadius: 9, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  segOn: { backgroundColor: '#fff' },
  segTxt: { fontSize: 13, fontWeight: '600', color: '#5b6358' },
  segTxtOn: { color: colors.primary, fontWeight: '800' },
  emptyCard: { padding: 14, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e6e0d2' },
  emptyTitle: { fontSize: 14, fontWeight: '700', color: '#1d2b24' },
  emptySub: { fontSize: 12, color: colors.primary, marginTop: 3, fontWeight: '600' },
  adList: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e6e0d2', overflow: 'hidden' },
  adRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, height: 48 },
  adRowBorder: { borderTopWidth: 1, borderTopColor: '#f0ebdf' },
  adTxt: { flex: 1, fontSize: 14, color: '#1d2b24', marginRight: 10 },
  adTxtOn: { fontWeight: '700', color: colors.primary },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#c9c2b2', alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 26, borderTopWidth: 1, borderTopColor: '#e6e0d2', backgroundColor: '#faf6ee' },
  summary: { fontSize: 12, color: '#6b7280', textAlign: 'center', marginBottom: 10 },
  btn: { height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
  progWrap: { position: 'absolute', top: 56, left: 20, right: 20, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 14, padding: 12, gap: 8 },
  progTxt: { color: '#fff', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  progBar: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' },
  progFill: { height: 6, backgroundColor: '#fff', borderRadius: 3 },
});
