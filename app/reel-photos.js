import KeyboardScroll from '../src/components/KeyboardScroll';
// Reel en photos, étape 2 : un même texte pour toutes les photos, ou un texte par photo.
import { useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useLang } from '../src/i18n';
import { backOnlyHeader } from '../src/components/BackButton';
import { colors, radius } from '../src/theme';

export default function ReelPhotos() {
  const { photos: raw } = useLocalSearchParams();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const photos = (() => { try { return JSON.parse(String(raw || '[]')); } catch (e) { return []; } })();
  const [same, setSame] = useState(true);       // un même texte pour toutes
  const [common, setCommon] = useState('');
  const [each, setEach] = useState(() => photos.map(() => ''));

  const texts = same ? photos.map(() => common.trim()) : each.map((t) => t.trim());

  function next() {
    router.push({ pathname: '/reel-finaliser', params: { kind: 'photos', photos: JSON.stringify(photos), overlays: JSON.stringify(texts) } });
  }

  return (
    <KeyboardScroll style={s.root} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Stack.Screen options={{ title: ar ? 'الصور' : 'Photos', ...backOnlyHeader(ar) }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {photos.map((p, i) => (
          <View key={i} style={s.thumbWrap}>
            <Image source={{ uri: p.uri }} style={s.thumb} contentFit="cover" />
            {!!texts[i] && <View style={s.thumbOvl} pointerEvents="none"><Text style={s.thumbTxt}>{texts[i]}</Text></View>}
            <Text style={s.num}>{i + 1}/{photos.length}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={s.seg}>
        <Pressable style={[s.segBtn, same && s.segOn]} onPress={() => setSame(true)}>
          <Text style={[s.segTxt, same && s.segTxtOn]}>{ar ? 'نص واحد للكل' : 'Un texte pour tous'}</Text>
        </Pressable>
        <Pressable style={[s.segBtn, !same && s.segOn]} onPress={() => setSame(false)}>
          <Text style={[s.segTxt, !same && s.segTxtOn]}>{ar ? 'نص لكل صورة' : 'Un texte par photo'}</Text>
        </Pressable>
      </View>

      {same ? (
        <TextInput style={s.input} value={common} onChangeText={setCommon} maxLength={120} multiline
          placeholder={ar ? 'النص فوق كل الصور (اختياري)' : 'Texte affiché sur toutes les photos (facultatif)'} />
      ) : (
        photos.map((_, i) => (
          <TextInput returnKeyType="done" key={i} style={s.input} maxLength={120} placeholder={ar ? `نص الصورة ${i + 1} (اختياري)` : `Texte de la photo ${i + 1} (facultatif)`}
            value={each[i]} onChangeText={(v) => setEach((l) => l.map((x, j) => (j === i ? v : x)))} />
        ))
      )}

      <Pressable style={[s.btn, !photos.length && { opacity: 0.5 }]} onPress={next} disabled={!photos.length}>
        <Text style={s.btnTxt}>{ar ? 'التالي' : 'Suivant'}</Text>
      </Pressable>
    </KeyboardScroll>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  thumbWrap: { width: 150, height: 200, borderRadius: radius.m, overflow: 'hidden', backgroundColor: '#000' },
  thumb: { width: '100%', height: '100%' },
  thumbOvl: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 10 },
  thumbTxt: { color: '#fff', fontWeight: '800', fontSize: 16, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 4 },
  num: { position: 'absolute', right: 8, bottom: 6, color: '#fff', fontSize: 12, fontWeight: '700' },
  seg: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 4 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segOn: { backgroundColor: colors.primary },
  segTxt: { color: colors.text, fontWeight: '600', fontSize: 13 },
  segTxtOn: { color: '#fff' },
  input: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, fontSize: 15, minHeight: 48 },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
