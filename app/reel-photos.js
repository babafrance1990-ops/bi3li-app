import KeyboardScroll from '../src/components/KeyboardScroll';
// Diaporama (style TikTok) : aperçu animé, bande de vignettes (retirer, ajouter), outils (avant, après, texte, supprimer).
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Dimensions, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ChevronRight, Pause, Play, Plus, Trash2, Type, X } from 'lucide-react-native';
import { useLang } from '../src/i18n';
import { backOnlyHeader } from '../src/components/BackButton';
import { colors, radius } from '../src/theme';

const DURS = [2, 3, 4, 6];
const PHOTO_MAX = 10;
const PREV_W = Math.min(Dimensions.get('window').width - 32, 300);
const PREV_H = Math.round(PREV_W * 16 / 9 * 0.8);

export default function ReelPhotos() {
  const { photos: raw } = useLocalSearchParams();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const initial = (() => { try { return JSON.parse(String(raw || '[]')); } catch (e) { return []; } })();
  const [items, setItems] = useState(() => initial.map((p) => ({ ...p, text: '', dur: 3 })));
  const [cur, setCur] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showText, setShowText] = useState(false);
  const fade = useRef(new Animated.Value(1)).current;
  const n = items.length;
  const idx = n ? Math.min(cur, n - 1) : 0;
  const item = items[idx];

  // Lecture : chaque photo reste sa durée, puis passe à la suivante
  useEffect(() => {
    if (!playing || n < 2) return undefined;
    const t = setTimeout(() => setCur((c) => (c + 1) % n), (item?.dur || 3) * 1000);
    return () => clearTimeout(t);
  }, [playing, idx, n, item && item.dur]);

  // Fondu à chaque changement de photo
  useEffect(() => {
    fade.setValue(0.35);
    Animated.timing(fade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
  }, [idx]);

  function move(dir) {
    const j = idx + dir;
    if (j < 0 || j >= n) return;
    setItems((l) => { const c = [...l]; [c[idx], c[j]] = [c[j], c[idx]]; return c; });
    setCur(j);
  }
  function removeAt(i) {
    if (n <= 1) return Alert.alert(ar ? 'صورة واحدة على الأقل' : 'Il faut garder une photo', ar ? 'أضف صورة أخرى قبل الحذف.' : 'Ajoutez une autre photo avant de supprimer celle-ci.');
    setItems((l) => l.filter((_, k) => k !== i));
    setCur((c) => (i < c ? c - 1 : Math.min(c, n - 2)));
  }
  function patch(fields) {
    setItems((l) => l.map((x, i) => (i === idx ? { ...x, ...fields } : x)));
  }
  async function addPhotos() {
    const left = PHOTO_MAX - n;
    if (left <= 0) return Alert.alert(ar ? 'الحد الأقصى' : 'Maximum atteint', ar ? `${PHOTO_MAX} صور كحد أقصى.` : `${PHOTO_MAX} photos maximum.`);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(ar ? 'الإذن مرفوض' : 'Accès refusé', ar ? 'اسمح بالوصول إلى الصور.' : 'Autorisez l’accès aux photos dans les réglages.');
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: left, quality: 1 });
      if (r.canceled || !r.assets?.length) return;
      const add = r.assets.map((a) => ({ uri: a.uri, width: a.width, height: a.height, text: '', dur: 3 }));
      setItems((l) => [...l, ...add]);
      setPlaying(false);
      setCur(n);
    } catch (e) {
      Alert.alert(ar ? 'تعذّر تحميل الصور' : 'Photos non chargées', ar ? 'حاول مرة أخرى.' : 'Réessayez dans un instant.');
    }
  }
  function next() {
    router.push({
      pathname: '/reel-finaliser',
      params: {
        kind: 'photos',
        photos: JSON.stringify(items.map((p) => ({ uri: p.uri, width: p.width, height: p.height }))),
        overlays: JSON.stringify(items.map((p) => p.text.trim())),
        durations: JSON.stringify(items.map((p) => p.dur)),
      },
    });
  }

  return (
    <KeyboardScroll style={s.root} contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Stack.Screen options={{ title: ar ? 'الصور' : 'Photos', ...backOnlyHeader(ar) }} />

      {/* Aperçu animé */}
      <View style={s.previewWrap}>
        <View style={s.preview}>
          {item ? (
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
              <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              {!!item.text.trim() && (
                <View style={s.overlay} pointerEvents="none"><Text style={s.overlayTxt}>{item.text.trim()}</Text></View>
              )}
            </Animated.View>
          ) : (
            <Text style={s.empty}>{ar ? 'لا توجد صور' : 'Aucune photo'}</Text>
          )}
          {n > 0 && (
            <Pressable style={s.playBtn} onPress={() => setPlaying((p) => !p)} accessibilityLabel={playing ? (ar ? 'إيقاف' : 'Pause') : (ar ? 'تشغيل' : 'Lecture')}>
              {playing ? <Pause size={18} color="#fff" /> : <Play size={18} color="#fff" />}
            </Pressable>
          )}
          {n > 0 && <Text style={s.counter}>{idx + 1}/{n}</Text>}
        </View>
      </View>

      {/* Bande de vignettes : croix pour retirer, + pour ajouter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 4, paddingTop: 8 }}>
        {items.map((p, i) => (
          <View key={i} style={s.thumbBox}>
            <Pressable onPress={() => { setPlaying(false); setCur(i); }} style={[s.thumbWrap, i === idx && s.thumbOn]}>
              <Image source={{ uri: p.uri }} style={s.thumb} contentFit="cover" />
              <View style={s.thumbDur}><Text style={s.thumbDurTxt}>{p.dur}s</Text></View>
            </Pressable>
            <Pressable style={s.thumbX} onPress={() => removeAt(i)} hitSlop={8} accessibilityLabel={ar ? 'حذف الصورة' : 'Retirer la photo'}>
              <X size={12} color="#fff" strokeWidth={3} />
            </Pressable>
          </View>
        ))}
        {n < PHOTO_MAX && (
          <Pressable style={s.addTile} onPress={addPhotos} accessibilityLabel={ar ? 'إضافة صور' : 'Ajouter des photos'}>
            <Plus size={26} color={colors.primary} />
          </Pressable>
        )}
      </ScrollView>

      {/* Outils de la photo choisie */}
      {n > 0 && (
        <View style={s.tools}>
          <View style={s.toolRow}>
            <Pressable style={[s.tool, idx === 0 && s.toolOff]} onPress={() => move(-1)} disabled={idx === 0}>
              <ChevronLeft size={20} color={colors.primaryDark} />
              <Text style={s.toolTxt}>{ar ? 'قبل' : 'Avant'}</Text>
            </Pressable>
            <Pressable style={[s.tool, idx === n - 1 && s.toolOff]} onPress={() => move(1)} disabled={idx === n - 1}>
              <ChevronRight size={20} color={colors.primaryDark} />
              <Text style={s.toolTxt}>{ar ? 'بعد' : 'Après'}</Text>
            </Pressable>
            <Pressable style={[s.tool, showText && s.toolOn]} onPress={() => { setShowText((v) => !v); setPlaying(false); }}>
              <Type size={20} color={showText ? '#fff' : colors.primaryDark} />
              <Text style={[s.toolTxt, showText && s.toolTxtOn]}>{ar ? 'نص' : 'Texte'}</Text>
            </Pressable>
            <Pressable style={[s.tool, n <= 1 && s.toolOff]} onPress={() => removeAt(idx)} disabled={n <= 1}>
              <Trash2 size={20} color={colors.primaryDark} />
              <Text style={s.toolTxt}>{ar ? 'حذف' : 'Supprimer'}</Text>
            </Pressable>
          </View>

          {showText && (
            <TextInput
              style={s.input}
              value={item ? item.text : ''}
              onChangeText={(v) => patch({ text: v })}
              onFocus={() => setPlaying(false)}
              maxLength={120}
              autoFocus
              placeholder={ar ? 'نص على هذه الصورة (اختياري)' : 'Texte sur cette photo (facultatif)'}
            />
          )}

          <Text style={s.label}>{ar ? 'مدة الصورة' : 'Durée de la photo'}</Text>
          <View style={s.seg}>
            {DURS.map((d) => (
              <Pressable key={d} style={[s.segBtn, item && item.dur === d && s.segOn]} onPress={() => patch({ dur: d })}>
                <Text style={[s.segTxt, item && item.dur === d && s.segTxtOn]}>{d}s</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <Pressable style={[s.btn, !n && { opacity: 0.5 }]} onPress={next} disabled={!n}>
        <Text style={s.btnTxt}>{ar ? 'التالي' : 'Suivant'}</Text>
      </Pressable>
    </KeyboardScroll>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  previewWrap: { alignItems: 'center' },
  preview: { width: PREV_W, height: PREV_H, borderRadius: radius.l, overflow: 'hidden', backgroundColor: '#000' },
  empty: { color: '#fff', textAlign: 'center', marginTop: PREV_H / 2 },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 12 },
  overlayTxt: { color: '#fff', fontWeight: '800', fontSize: 20, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 4 },
  playBtn: { position: 'absolute', left: 10, bottom: 10, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  counter: { position: 'absolute', right: 12, bottom: 14, color: '#fff', fontSize: 12, fontWeight: '700' },
  thumbBox: { width: 60, height: 84 },
  thumbWrap: { width: 60, height: 84, borderRadius: 8, overflow: 'hidden', backgroundColor: '#000', borderWidth: 2, borderColor: 'transparent' },
  thumbOn: { borderColor: colors.primary },
  thumb: { width: '100%', height: '100%' },
  thumbDur: { position: 'absolute', left: 3, bottom: 3, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1 },
  thumbDurTxt: { color: '#fff', fontSize: 10, fontWeight: '700' },
  thumbX: { position: 'absolute', right: -4, top: -4, width: 22, height: 22, borderRadius: 11, backgroundColor: '#111', borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  addTile: { width: 60, height: 84, borderRadius: 8, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  tools: { gap: 10, backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 12 },
  toolRow: { flexDirection: 'row', gap: 6 },
  tool: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.bg },
  toolOn: { backgroundColor: colors.primary },
  toolOff: { opacity: 0.35 },
  toolTxt: { color: colors.text, fontSize: 12, fontWeight: '600' },
  toolTxtOn: { color: '#fff' },
  label: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  seg: { flexDirection: 'row', borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 3 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: colors.primary },
  segTxt: { color: colors.text, fontWeight: '600', fontSize: 13 },
  segTxtOn: { color: '#fff' },
  input: { backgroundColor: colors.bg, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, fontSize: 15, minHeight: 46 },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  btnTxt: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
