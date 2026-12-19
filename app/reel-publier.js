// Publier un reel : une vidéo de la galerie (45 secondes au plus), une légende, la durée de visibilité.
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../src/api';
import { uploadVideo } from '../src/media';
import { useAuth } from '../src/auth';
import { useLang } from '../src/i18n';
import { colors, radius } from '../src/theme';

const REEL_MAX_SEC = 45;
const VISIBILITY = [
  { key: '24h', fr: '24 heures', ar: '24 ساعة' },
  { key: '7j', fr: '1 semaine', ar: 'أسبوع' },
  { key: 'always', fr: 'Toujours', ar: 'دائماً' },
];

export default function ReelPublier() {
  const { user, ready } = useAuth();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const [video, setVideo] = useState(null); // { uri, dur }
  const [caption, setCaption] = useState('');
  const [visible, setVisible] = useState('24h');
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);

  async function pick() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(ar ? 'الصور' : 'Accès refusé', ar ? 'اسمح للتطبيق بالوصول إلى الفيديوهات.' : 'Autorisez l’accès aux vidéos dans les réglages.');
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      videoMaxDuration: REEL_MAX_SEC,
      videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720,
    });
    if (r.canceled || !r.assets?.[0]) return;
    const a = r.assets[0];
    const secs = a.duration ? Math.round(a.duration / 1000) : REEL_MAX_SEC;
    setVideo({ uri: a.uri, dur: Math.min(REEL_MAX_SEC, Math.max(1, secs)) });
  }

  async function publish() {
    if (!video || busy) return;
    setBusy(true); setPct(0);
    try {
      const url = await uploadVideo(video.uri, setPct);
      await api.reelAdd({ video_id: url.split('/').pop(), dur_sec: video.dur, start_sec: 0, caption: caption.trim(), visible });
      router.back();
    } catch (e) {
      const big = e.code === 'big';
      Alert.alert(ar ? 'تعذّر النشر' : 'Publication impossible', big
        ? (ar ? 'الفيديو أثقل من 20 ميغابايت.' : 'La vidéo dépasse 20 Mo.')
        : (ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.'));
    } finally { setBusy(false); }
  }

  if (!ready) return <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />;
  if (!user) return (
    <View style={s.center}>
      <Text style={s.hint}>{ar ? 'سجّل الدخول لنشر ريل' : 'Connecte-toi pour publier un reel'}</Text>
      <Pressable style={s.btn} onPress={() => router.replace('/connexion')}><Text style={s.btnText}>{ar ? 'تسجيل الدخول' : 'Se connecter'}</Text></Pressable>
    </View>
  );

  return (
    <ScrollView style={s.root} contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: ar ? 'ريل جديد' : 'Nouveau reel' }} />
      <Pressable style={s.picker} onPress={pick} disabled={busy}>
        <Text style={s.pickerText}>
          {video ? (ar ? `فيديو محدد (${video.dur} ث)` : `Vidéo choisie (${video.dur} s)`) : (ar ? 'اختر فيديو من المعرض (45 ثانية كحد أقصى)' : 'Choisir une vidéo (45 s maximum)')}
        </Text>
      </Pressable>

      <Text style={s.label}>{ar ? 'الوصف' : 'Légende'}</Text>
      <TextInput style={s.input} value={caption} onChangeText={setCaption} maxLength={200} multiline placeholder={ar ? 'اكتب وصفاً قصيراً' : 'Un petit texte pour accompagner le reel'} />

      <Text style={s.label}>{ar ? 'مدة الظهور' : 'Visible pendant'}</Text>
      <View style={s.chips}>
        {VISIBILITY.map((v) => (
          <Pressable key={v.key} onPress={() => setVisible(v.key)} style={[s.chip, visible === v.key && s.chipOn]}>
            <Text style={[s.chipText, visible === v.key && s.chipTextOn]}>{ar ? v.ar : v.fr}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={[s.btn, (!video || busy) && { opacity: 0.5 }]} onPress={publish} disabled={!video || busy}>
        {busy ? <Text style={s.btnText}>{ar ? `جارٍ الرفع ${pct}%` : `Envoi ${pct} %`}</Text> : <Text style={s.btnText}>{ar ? 'نشر الريل' : 'Publier le reel'}</Text>}
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, backgroundColor: colors.bg },
  hint: { fontSize: 16, color: colors.text, textAlign: 'center' },
  picker: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 28, alignItems: 'center' },
  pickerText: { color: colors.primary, fontWeight: '700', fontSize: 15, textAlign: 'center' },
  label: { fontWeight: '700', color: colors.text },
  input: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, minHeight: 70, textAlignVertical: 'top', fontSize: 15 },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.text, fontWeight: '600' },
  chipTextOn: { color: '#fff' },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
