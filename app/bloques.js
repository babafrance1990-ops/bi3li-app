// Personnes bloquées : elles ne peuvent plus vous écrire. On peut les débloquer ici.
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import UserX from 'lucide-react-native/icons/user-x';
import { api, mediaUrl } from '../src/api';
import { refreshConvs } from '../src/chat';
import { useLang } from '../src/i18n';
import { colors, radius } from '../src/theme';
import { Badge } from '../src/components/Icon';

export default function Bloques() {
  const bottomInset = useSafeAreaInsets().bottom; // fin de liste au-dessus des boutons du téléphone
  const { lang, rtl } = useLang();
  const ar = lang === 'ar';
  const [list, setList] = useState(null);
  const [err, setErr] = useState(false);
  const load = useCallback(() => { setErr(false); api.blocks().then((r) => setList(r.blocks)).catch(() => setErr(true)); }, []);
  useFocusEffect(load);
  const unblock = async (id) => {
    setList((l) => l.filter((x) => x.id !== id));
    try { await api.block(id, false); refreshConvs().catch(() => {}); } catch { load(); }
  };
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Text style={[s.title, rtl && { textAlign: 'right' }]}>{ar ? 'الأشخاص المحظورون' : 'Personnes bloquées'}</Text>
      <Text style={[s.sub, rtl && { textAlign: 'right' }]}>{ar ? 'لا يمكنهم مراسلتك، ولا يمكنك مراسلتهم.' : 'Ils ne peuvent plus vous écrire, et vous ne pouvez plus leur écrire.'}</Text>
      {!list && !err ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : err ? (
        <Pressable onPress={load}><Text style={s.empty}>{ar ? 'خطأ في الاتصال. اضغط لإعادة المحاولة.' : 'Erreur de connexion. Touchez pour réessayer.'}</Text></Pressable>
      ) : (
        <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8} data={list} keyExtractor={(x) => x.id} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 30 + bottomInset }}
          ListEmptyComponent={<View style={{ alignItems: 'center', gap: 10, marginTop: 30 }}><Badge as={UserX} size={56} /><Text style={s.empty}>{ar ? 'لم تحظر أي شخص.' : 'Vous n’avez bloqué personne.'}</Text></View>}
          renderItem={({ item }) => (
            <View style={[s.card, row]}>
              {item.avatar ? <Image source={mediaUrl(item.avatar)} style={s.av} /> : <View style={[s.av, s.avPh]}><Text style={s.avTxt}>{(item.name || '?').slice(0, 1)}</Text></View>}
              <Text style={[s.name, rtl && { textAlign: 'right' }]} numberOfLines={1}>{item.name}</Text>
              <Pressable style={s.btn} onPress={() => unblock(item.id)}><Text style={s.btnTxt}>{ar ? 'إلغاء الحظر' : 'Débloquer'}</Text></Pressable>
            </View>
          )} />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800', color: colors.text, paddingHorizontal: 16, paddingTop: 12 },
  sub: { fontSize: 14, color: colors.muted, paddingHorizontal: 16, marginTop: 4 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 15, padding: 16 },
  card: { alignItems: 'center', gap: 12, backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12 },
  av: { width: 44, height: 44, borderRadius: 22 },
  avPh: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avTxt: { color: '#fff', fontWeight: '800', fontSize: 18 },
  name: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  btn: { borderWidth: 1, borderColor: colors.primary, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  btnTxt: { color: colors.primaryDark, fontWeight: '700' },
});
