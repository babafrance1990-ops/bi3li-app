// Reel, étape 3 : légende, annonce liée (facultatif), durée de visibilité, puis envoi.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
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
  const { uri, dur, overlay, rotate, kind, photos: rawPhotos, overlays: rawOverlays } = useLocalSearchParams();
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
        const url = await uploadVideo(String(uri), setPct);
        await api.reelAdd({
          video_id: url.split('/').pop(), dur_sec: Math.round(Number(dur) || 60), start_sec: 0,
          caption: caption.trim(), overlay: String(overlay || ''), rotate: Number(rotate) || 0, ad_id: adId, visible,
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
    <ScrollView style={s.root} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: ar ? 'نشر' : 'Publier' }} />
      <Text style={s.label}>{ar ? 'الوصف' : 'Légende'}</Text>
      <TextInput style={s.input} value={caption} onChangeText={setCaption} maxLength={200} multiline
        placeholder={ar ? 'اكتب وصفاً قصيراً' : 'Un petit texte pour accompagner le reel'} />

      <Text style={s.label}>{ar ? 'ربط بإعلان (اختياري)' : 'Lier à une annonce (facultatif)'}</Text>
      {!user ? null : ads.length === 0 ? (
        <Text style={s.muted}>{ar ? 'لا توجد إعلانات لربطها' : 'Aucune annonce à lier'}</Text>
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

      <Text style={s.label}>{ar ? 'مدة الظهور' : 'Visible pendant'}</Text>
      <View style={s.chips}>
        {VISIBILITY.map((v) => (
          <Pressable key={v.key} onPress={() => setVisible(v.key)} style={[s.chip, visible === v.key && s.chipOn]}>
            <Text style={[s.chipTxt, visible === v.key && s.chipTxtOn]}>{ar ? v.ar : v.fr}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={[s.btn, busy && { opacity: 0.6 }]} onPress={publish} disabled={busy}>
        {busy ? <Text style={s.btnTxt}>{ar ? `جارٍ الرفع ${pct}%` : `Envoi ${pct} %`}</Text> : <Text style={s.btnTxt}>{ar ? 'نشر الريل' : 'Publier le reel'}</Text>}
      </Pressable>
      {busy && <ActivityIndicator color={colors.primary} />}
    </ScrollView>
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
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
