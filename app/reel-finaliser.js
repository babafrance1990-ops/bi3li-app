// Reel, étape 3 : légende, annonce liée (facultatif), durée de visibilité, puis envoi.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Clapperboard, Images, Plus } from 'lucide-react-native';
import { api } from '../src/api';
import { uploadVideo } from '../src/media';
import { uploadPhoto } from '../src/photos';
import { getAllAds } from '../src/store';
import { useAuth } from '../src/auth';
import { useLang } from '../src/i18n';
import { colors, radius } from '../src/theme';

const VISIBILITY = [
  { key: '24h', fr: '24 heures', ar: '24 ساعة' },
  { key: '7j', fr: '1 semaine', ar: 'أسبوع' },
  { key: 'always', fr: 'Toujours', ar: 'دائماً' },
];

export default function ReelFinaliser() {
  const { uri, remote: remoteParam, dur, start, overlay, overlayPos, rotate, draw, kind, photos: rawPhotos, overlays: rawOverlays } = useLocalSearchParams();
  const isPhotos = kind === 'photos';
  const { user } = useAuth();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const [caption, setCaption] = useState('');
  const [visible, setVisible] = useState('24h');
  const [ads, setAds] = useState([]);
  const [adId, setAdId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const insets = useSafeAreaInsets();
  const photoList = isPhotos ? (() => { try { return JSON.parse(String(rawPhotos || '[]')); } catch { return []; } })() : [];
  const videoSecs = Math.round(Number(dur) || 0);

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
        await api.reelAdd({ kind: 'photos', photos: urls, overlays: JSON.parse(String(rawOverlays || '[]')), caption: caption.trim(), ad_id: adId, visible });
      } else {
        const url = remoteParam ? String(remoteParam) : await uploadVideo(String(uri), setPct); // déjà envoyée à l'étape précédente
        await api.reelAdd({
          video_id: url.split('/').pop(), dur_sec: Math.round(Number(dur) || 60), start_sec: Math.round(Number(start) || 0),
          caption: caption.trim(), overlay: String(overlay || ''), overlay_pos: overlayPos ? JSON.parse(String(overlayPos)) : null, draw: draw ? JSON.parse(String(draw)) : null, rotate: Number(rotate) || 0, ad_id: adId, visible,
        });
      }
      router.dismissAll();
      router.replace('/(tabs)/reels');
    } catch (e) {
      Alert.alert(ar ? 'تعذّر النشر' : 'Publication impossible',
        e.code === 'big' ? (ar ? 'الفيديو أثقل من 20 ميغابايت.' : 'La vidéo dépasse 20 Mo.') : (ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.'));
    } finally { setBusy(false); }
  }

  return (
    <View style={s.root}>
      <Stack.Screen options={{ title: ar ? 'نشر' : 'Publier', headerLeft: () => null }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        {/* 2) Aperçu de ce qui va être publié */}
        <View style={s.preview}>
          {isPhotos && photoList[0] ? (
            <Image source={{ uri: photoList[0].uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <View style={s.previewDark}><Clapperboard size={34} color="#fff" /></View>
          )}
          {!!(overlay && !isPhotos) && <Text style={s.previewTxt} numberOfLines={2}>{String(overlay)}</Text>}
          <View style={s.previewBadge}>
            {isPhotos
              ? <><Images size={13} color="#fff" /><Text style={s.previewBadgeTxt}>{ar ? `${photoList.length} صور` : `${photoList.length} photo(s)`}</Text></>
              : <Text style={s.previewBadgeTxt}>{ar ? `فيديو · ${videoSecs} ث` : `Vidéo · ${videoSecs} s`}</Text>}
          </View>
        </View>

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
        </View>
      </ScrollView>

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
  label: { fontWeight: '700', color: colors.text },
  muted: { color: colors.muted },
  input: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, minHeight: 60, textAlignVertical: 'top', fontSize: 15 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, maxWidth: 220 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { color: colors.text, fontWeight: '600' },
  chipTxtOn: { color: '#fff' },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  preview: { height: 180, borderRadius: radius.l, overflow: 'hidden', backgroundColor: '#111', justifyContent: 'flex-end' },
  previewDark: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1f2937' },
  previewTxt: { position: 'absolute', left: 12, right: 12, top: '40%', color: '#fff', fontSize: 18, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6 },
  previewBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, margin: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  previewBadgeTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },
  card: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 10 },
  emptyLink: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  emptyLinkTxt: { color: colors.primary, fontWeight: '700' },
  footer: { padding: 12, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
