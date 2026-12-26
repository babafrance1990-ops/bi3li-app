// Reel, étape 1 : choisir la vidéo (filmer ou galerie, 60 s au plus) ou des photos (1 à 10, 6 s chacune).
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { getInfoAsync } from 'expo-file-system/legacy';
import { Camera, Clapperboard, Image as ImageIcon, Images, Type } from 'lucide-react-native';
import { useAuth } from '../src/auth';
import BackButton from '../src/components/BackButton';
import { useLang } from '../src/i18n';
import { backOnlyHeader } from '../src/components/BackButton';
import { colors, radius } from '../src/theme';
import { startTiming, mark } from '../src/timing';

const REEL_MAX_SEC = 60;
const PHOTO_MAX = 10;

export default function ReelChoisir() {
  const { user } = useAuth();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const [mode, setMode] = useState('home'); // home | text (les vidéos et photos s'ouvrent directement depuis les cartes)
  const [busy, setBusy] = useState(false);
  const [secs, setSecs] = useState(0); // temps écoulé pendant le chargement (iCloud peut être long)
  useEffect(() => {
    if (!busy) { setSecs(0); return undefined; }
    const t = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);
  const { source: autoSource } = useLocalSearchParams(); // 'camera' | 'library' : ouverture directe depuis le fil
  const auto = false; // Publier affiche maintenant le choix vidéo / photos / texte
  const cameraMode = autoSource === 'camera'; // icône caméra : choisir entre filmer et prendre une photo
  // Pas de conversion ici : la vidéo originale s'ouvre tout de suite dans l'éditeur (la compression se fait à la publication)
  const opts = { mediaTypes: ['videos'], videoMaxDuration: 600 };

  async function take(source) {
    if (busy) return;
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { if (auto) router.back(); return Alert.alert(ar ? 'الإذن مرفوض' : 'Accès refusé', ar ? 'اسمح بالوصول من الإعدادات.' : 'Autorisez l’accès dans les réglages.'); }
    try {
      startTiming(); // chronomètre : départ au moment où le sélecteur s'ouvre
      const r = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      mark('sélecteur rendu');
      if (r.canceled || !r.assets?.[0]) { if (auto) router.back(); return; }
      setBusy(true); // voile d'attente seulement après le choix de la vidéo
      const a = r.assets[0];
      const secs = a.duration ? Math.round(a.duration / 1000) : REEL_MAX_SEC;
      router.push({ pathname: '/reel-editer', params: { uri: a.uri, dur: String(Math.max(1, secs)), full: String(secs) } });
    } catch (e) {
      Alert.alert(ar ? 'تعذّر تحميل الفيديو' : 'Vidéo non chargée', ar ? 'إذا كانت الفيديو في iCloud، افتحها أولاً في تطبيق الصور وانتظر تحميلها، ثم أعد المحاولة.' : 'Si la vidéo est dans iCloud, ouvrez-la d’abord dans Photos, attendez son téléchargement, puis réessayez.');
    } finally { setBusy(false); }
  }

  async function pickPhotos() {
    if (busy) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(ar ? 'الإذن مرفوض' : 'Accès refusé', ar ? 'اسمح بالوصول إلى الصور.' : 'Autorisez l’accès aux photos dans les réglages.');
    setBusy(true);
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: PHOTO_MAX, quality: 1 });
      if (r.canceled || !r.assets?.length) return;
      // On écarte les fichiers illisibles (au lieu d'annuler tout le choix) et on le signale
      const ok = [];
      let bad = 0;
      for (const a of r.assets) {
        try {
          const info = await getInfoAsync(a.uri);
          if (info.exists && (info.size || 0) > 0) ok.push(a); else bad++;
        } catch (e) { bad++; }
      }
      if (bad) Alert.alert(ar ? 'بعض الصور لم تُحمّل' : 'Certaines photos ignorées', ar ? bad + ' صورة لم تُحمّل وتم تجاهلها.' : bad + ' photo(s) illisible(s), ignorée(s).');
      if (!ok.length) return;
      const photos = ok.map((a) => ({ uri: a.uri, width: a.width, height: a.height }));
      router.push({ pathname: '/reel-photos', params: { photos: JSON.stringify(photos) } });
    } catch (e) {
      Alert.alert(ar ? 'تعذّر تحميل الصور' : 'Photos non chargées', ar ? 'إذا كانت الصور في iCloud، افتحها أولاً في تطبيق الصور ثم أعد المحاولة.' : 'Si les photos sont dans iCloud, ouvrez-les d’abord dans Photos, puis réessayez.' + '\n\n[debug] ' + String((e && e.message) || e));
    } finally { setBusy(false); }
  }

  // Caméra : une photo prise devient un reel de photos (une seule image, texte facultatif)
  async function takePhoto() {
    if (busy) return;
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return Alert.alert(ar ? 'الإذن مرفوض' : 'Accès refusé', ar ? 'اسمح بالوصول إلى الكاميرا من الإعدادات.' : 'Autorisez l’accès à la caméra dans les réglages.');
    setBusy(true);
    try {
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
      if (r.canceled || !r.assets?.[0]) return;
      const a = r.assets[0];
      router.push({ pathname: '/reel-photos', params: { photos: JSON.stringify([{ uri: a.uri, width: a.width, height: a.height }]) } });
    } catch (e) {
      Alert.alert(ar ? 'تعذّر التقاط الصورة' : 'Photo non prise', ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.');
    } finally { setBusy(false); }
  }


  if (!user) return (
    <View style={s.center}><Text style={s.hint}>{ar ? 'سجّل الدخول لنشر ريل' : 'Connecte-toi pour publier un reel'}</Text></View>
  );

  if (auto) return <View style={s.center}><ActivityIndicator color={colors.primary} /></View>;

  if (cameraMode) return (
    <View style={s.root}>
      <Stack.Screen options={{ title: ar ? 'كاميرا' : 'Caméra', ...backOnlyHeader(ar) }} />
      <Text style={s.title}>{ar ? 'ماذا تريد أن تلتقط؟' : 'Que voulez-vous capturer ?'}</Text>
      <Pressable style={s.bigBtn} onPress={() => take('camera')} disabled={busy}>
        <View style={s.ico}><Camera size={28} color={colors.primary} /></View>
        <Text style={s.bigTxt}>{ar ? 'تصوير فيديو' : 'Filmer une vidéo'}</Text>
      </Pressable>
      <Pressable style={s.bigBtn} onPress={takePhoto} disabled={busy}>
        <View style={s.ico}><ImageIcon size={28} color={colors.primary} /></View>
        <Text style={s.bigTxt}>{ar ? 'التقاط صورة' : 'Prendre une photo'}</Text>
      </Pressable>
      <View style={s.tips}>
        <Text style={s.tip}>{ar ? 'الصورة تصبح ريلاً من صورة واحدة، مع نص اختياري' : 'Une photo devient un reel d’une image, avec un texte facultatif'}</Text>
      </View>
    </View>
  );

  return (
    <View style={s.root}>
      <Stack.Screen options={{ title: ar ? 'ريل جديد' : 'Nouveau reel', ...backOnlyHeader(ar) }} />
      <View style={s.modes}>
        {[
          { key: 'video', label: ar ? 'فيديو' : 'Vidéo', Icon: Clapperboard, act: () => take('library') },
          { key: 'photos', label: ar ? 'صور' : 'Photos', Icon: Images, act: pickPhotos },
          { key: 'text', label: ar ? 'نص' : 'Texte', Icon: Type, act: () => setMode('text') },
        ].map(({ key, label, Icon, act }) => {
          const on = mode === key;
          return (
            <Pressable key={key} style={s.bigBtn} onPress={act} disabled={busy} accessibilityLabel={label}>
              <View style={s.ico}><Icon size={28} color={colors.primary} strokeWidth={2} /></View>
              <Text style={s.bigTxt}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      {mode === 'video' ? (
        <>
          <Text style={s.title}>{ar ? 'اختر الفيديو' : 'Choisir la vidéo'}</Text>
          <Text style={s.sub}>{ar ? `${REEL_MAX_SEC} ثانية كحد أقصى` : `${REEL_MAX_SEC} secondes maximum`}</Text>
          <Pressable style={s.bigBtn} onPress={() => take('camera')} disabled={busy}>
            <View style={s.ico}><Camera size={28} color={colors.primary} /></View>
            <Text style={s.bigTxt}>{ar ? 'تصوير' : 'Filmer'}</Text>
          </Pressable>
          <Pressable style={s.bigBtn} onPress={() => take('library')} disabled={busy}>
            <View style={s.ico}><Images size={28} color={colors.primary} /></View>
            <Text style={s.bigTxt}>{ar ? 'من المعرض' : 'Depuis la galerie'}</Text>
          </Pressable>
          {/* 3) Aide courte : ce qui est accepté et ce qui se passe ensuite */}
          <View style={s.tips}>
            <Text style={s.tip}>{ar ? 'الصيغة العمودية (9:16) تُعرض أفضل' : 'Le format vertical (9:16) s’affiche le mieux'}</Text>
            <Text style={s.tip}>{ar ? 'يمكنك قص الفيديو وإضافة نص في الخطوة التالية' : 'Vous pourrez couper la vidéo et ajouter un texte à l’étape suivante'}</Text>
            <Text style={s.tip}>{ar ? 'فيديو من iCloud؟ افتحه أولاً في تطبيق الصور' : 'Vidéo dans iCloud ? Ouvrez-la d’abord dans Photos'}</Text>
          </View>
        </>
      ) : mode === 'photos' ? (
        <>
          <Text style={s.title}>{ar ? 'اختر الصور' : 'Choisir les photos'}</Text>
          <Text style={s.sub}>{ar ? `من 1 إلى ${PHOTO_MAX} صور، ${6} ثوانٍ لكل صورة` : `De 1 à ${PHOTO_MAX} photos, 6 secondes chacune`}</Text>
          <Pressable style={s.bigBtn} onPress={pickPhotos} disabled={busy}>
            <View style={s.ico}><Images size={28} color={colors.primary} /></View>
            <Text style={s.bigTxt}>{ar ? 'اختيار من المعرض' : 'Choisir dans la galerie'}</Text>
          </Pressable>
          <View style={s.tips}>
            <Text style={s.tip}>{ar ? 'ستظهر كل صورة 6 ثوانٍ، مع نص اختياري' : 'Chaque photo reste 6 secondes, avec un texte facultatif'}</Text>
          </View>
        </>
      ) : mode === 'text' ? (
        <>
          <Text style={s.title}>{ar ? 'ريل نصي' : 'Reel texte'}</Text>
          <View style={s.tips}>
            <Text style={s.tip}>{ar ? 'سيكون النص على خلفية ملوّنة. هذه الميزة قادمة قريبًا.' : 'Un texte sur fond coloré. Cette option arrive bientôt.'}</Text>
          </View>
          <Pressable style={s.bigBtn} onPress={() => setMode('home')}>
            <Text style={s.bigTxt}>{ar ? 'رجوع' : 'Retour'}</Text>
          </Pressable>
        </>
      ) : null}
      {busy && (
        <View style={s.wait}>
          <ActivityIndicator size="large" color="#f0b429" />
          <Text style={s.waitTitle}>{ar ? 'جارٍ التحميل من iCloud…' : 'Téléchargement depuis iCloud…'}</Text>
          <Text style={s.waitTime}>{Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')}</Text>
          <Text style={s.waitTitle2}>{ar ? 'أبقِ هذه الشاشة مفتوحة. قد يستغرق ذلك دقيقة أو دقيقتين.' : 'Gardez cet écran ouvert. Cela peut prendre une à deux minutes.'}</Text>
          {secs >= 60 && (
            <Text style={s.waitHelp}>{ar ? 'ما زال جارياً؟ افتح الفيديو في تطبيق الصور، انتظر تحميله، ثم عد هنا.' : 'Toujours en cours ? Ouvrez la vidéo dans Photos, attendez son téléchargement, puis revenez ici.'}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wait: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(29,43,36,0.92)', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  waitTitle: { color: '#fff', fontWeight: '700', fontSize: 16, textAlign: 'center' },
  waitTitle2: { color: '#fff', opacity: 0.85, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  waitTime: { color: '#f0b429', fontWeight: '700', fontSize: 22 },
  waitHelp: { color: '#fff', opacity: 0.9, fontSize: 14, textAlign: 'center', lineHeight: 20, marginTop: 6 },
  root: { flex: 1, backgroundColor: colors.bg, padding: 20, gap: 14, alignItems: 'stretch' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.bg },
  hint: { fontSize: 16, color: colors.text, textAlign: 'center' },
  modes: { flexDirection: 'column', gap: 14 },
  seg: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 4 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segOn: { backgroundColor: colors.primary },
  segTxt: { color: colors.text, fontWeight: '600' },
  segTxtOn: { color: '#fff' },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 12 },
  sub: { alignSelf: 'center', color: colors.text, fontWeight: '600', fontSize: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, overflow: 'hidden', marginBottom: 8 },
  bigBtn: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, paddingVertical: 22, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center', gap: 10 },
  ico: { width: 62, height: 62, borderRadius: 31, backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' },
  bigTxt: { color: colors.primary, fontWeight: '800', fontSize: 17, textAlign: 'center' },
  tips: { marginTop: 4, gap: 6, padding: 14, alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border },
  tip: { color: colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center' },
});
