// Feuille du bas de l'éditeur de reels : durée de visibilité, annonce liée, légende, puis publication.
// Elle reste dans l'éditeur : la vidéo est déjà envoyée, on ne fait que créer le reel.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Pause, Play, X } from 'lucide-react-native';
import { api } from '../api';
import { getAllAds } from '../store';
import { notify } from '../notify';
import { markStale } from '../reelsFresh';
import { clearDraft, getDraft } from '../reelDraft';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { colors } from '../theme';

const VISIBILITY = [
  { key: '24h', fr: '24 heures', ar: '24 ساعة' },
  { key: '7j', fr: '1 semaine', ar: 'أسبوع' },
  { key: 'always', fr: 'Toujours', ar: 'دائماً' },
];

export default function ReelPublishSheet({ data, player, onClose }) {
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

  useEffect(() => {
    if (!user) return;
    getAllAds().then((all) => setAds(all.filter((a) => a.owner === user.id).slice(0, 40))).catch(() => setAds([]));
  }, [user]);

  // Lecture de l'aperçu : elle reste à l'arrêt tant qu'on ne la relance pas ici
  function togglePlay() {
    try {
      if (playing) player.pause(); else player.play();
      setPlaying(!playing);
    } catch {}
  }

  async function publish() {
    if (busy || !data) return;
    setBusy(true);
    try {
      const m = getDraft().music || {};
      const musicData = m.data ? m.data : '';
      const musicId = m.id ? m.id : '';
      await api.reelAdd({
        video_id: String(data.remote).split('/').pop(), poster: data.poster || '', dur_sec: Math.round(Number(data.dur) || 60), start_sec: Math.round(Number(data.start) || 0),
        caption: caption.trim(), overlay: String(data.overlay || ''), overlay_size: Number(data.overlaySize) || 1, overlay_color: data.overlayColor || '#ffffff',
        overlay_pos: data.overlayPos || null, draw: data.draw && data.draw.length ? data.draw : null,
        muted: !!data.muted, speed: Number(data.speed) || 1, repeat: data.repeat !== false, stickers: data.stickers || [],
        music: musicData, music_id: musicId, music_start: Math.round(m.start || 0), music_end: Math.round(m.end || 0), music_vol: m.vol == null ? 1 : m.vol,
        rotate: Number(data.rotate) || 0, ad_id: adId, visible, audience,
      });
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
    <Modal visible={!!data} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <Pressable style={s.fill} onPress={onClose} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'} />
        <View style={s.sheet}>
          <View style={s.head}>
            <Text style={s.title}>{ar ? 'نشر الريل' : 'Publier le reel'}</Text>
            <Pressable onPress={onClose} style={s.close} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'}><X size={18} color="#1d2b24" /></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 420 }}>
            <Pressable onPress={togglePlay} style={s.playRow}>
              {playing ? <Pause size={18} color="#1d2b24" /> : <Play size={18} color="#1d2b24" />}
              <Text style={s.playTxt}>{playing ? (ar ? 'إيقاف المعاينة' : 'Mettre la vidéo en pause') : (ar ? 'تشغيل المعاينة' : 'Relancer la vidéo')}</Text>
            </Pressable>
            <TextInput style={s.input} value={caption} onChangeText={setCaption} maxLength={200} multiline
              placeholder={ar ? 'أضف وصفاً (اختياري)' : 'Ajouter une légende (facultatif)'} placeholderTextColor="#9ca3af" />
            <Text style={s.label}>{ar ? 'مدة الظهور' : 'Visible pendant'}</Text>
            <View style={s.chips}>
              {VISIBILITY.map((v) => (
                <Pressable key={v.key} onPress={() => setVisible(v.key)} style={[s.chip, visible === v.key && s.chipOn]}>
                  <Text style={[s.chipTxt, visible === v.key && s.chipTxtOn]}>{ar ? v.ar : v.fr}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={s.label}>{ar ? 'من يمكنه المشاهدة' : 'Qui peut voir'}</Text>
            <View style={s.chips}>
              <Pressable onPress={() => setAudience('all')} style={[s.chip, audience === 'all' && s.chipOn]}>
                <Text style={[s.chipTxt, audience === 'all' && s.chipTxtOn]}>{ar ? 'الجميع' : 'Tout le monde'}</Text>
              </Pressable>
              <Pressable onPress={() => setAudience('followers')} style={[s.chip, audience === 'followers' && s.chipOn]}>
                <Text style={[s.chipTxt, audience === 'followers' && s.chipTxtOn]}>{ar ? 'المتابعون فقط' : 'Abonnés seulement'}</Text>
              </Pressable>
            </View>
            <Text style={s.label}>{ar ? 'ربط بإعلان (اختياري)' : 'Lier à une annonce (facultatif)'}</Text>
            {!user ? null : ads.length === 0 ? (
              <Pressable style={s.emptyLink} onPress={() => router.push('/(tabs)/deposer')}>
                <Text style={s.emptyLinkTxt}>{ar ? 'لا توجد إعلانات بعد. أضف إعلاناً أولاً' : 'Aucune annonce. Déposer une annonce d’abord'}</Text>
              </Pressable>
            ) : (
              <View style={s.chips}>
                {ads.map((a) => (
                  <Pressable key={a.id} onPress={() => setAdId(adId === a.id ? null : a.id)} style={[s.chip, adId === a.id && s.chipOn]}>
                    <Text numberOfLines={1} style={[s.chipTxt, adId === a.id && s.chipTxtOn]}>{a.title || a.id}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </ScrollView>
          <Pressable style={[s.btn, busy && { opacity: 0.6 }]} onPress={publish} disabled={busy} accessibilityLabel={ar ? 'نشر الريل' : 'Publier le reel'}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{ar ? 'نشر الريل' : 'Publier le reel'}</Text>}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  fill: { flex: 1 },
  sheet: { backgroundColor: '#faf6ee', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 28 },
  head: { height: 40, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  title: { fontSize: 17, fontWeight: '800', color: '#1d2b24' },
  close: { position: 'absolute', right: 0, top: 4, width: 32, height: 32, borderRadius: 16, backgroundColor: '#ece6d8', alignItems: 'center', justifyContent: 'center' },
  playRow: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#ece6d8', alignSelf: 'flex-start', marginBottom: 10 },
  playTxt: { color: '#1d2b24', fontWeight: '700', fontSize: 14 },
  input: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#111', minHeight: 44, marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '700', color: '#1d2b24', marginTop: 6, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { paddingHorizontal: 12, height: 34, borderRadius: 17, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d6d0c4', justifyContent: 'center', maxWidth: 220 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { color: '#1d2b24', fontWeight: '600', fontSize: 13 },
  chipTxtOn: { color: '#fff' },
  emptyLink: { paddingVertical: 10, marginBottom: 8 },
  emptyLinkTxt: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  btn: { marginTop: 10, height: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
