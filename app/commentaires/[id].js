// Commentaires d'un reel : feuille native (formSheet), ouverte depuis la colonne ou la barre du reel
import { useEffect, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Trash2, X } from 'lucide-react-native';
import { api, mediaUrl } from '../../src/api';
import { useAuth } from '../../src/auth';
import { useLang } from '../../src/i18n';
import { colors } from '../../src/theme';

export default function Commentaires() {
  const { id, mine, focus } = useLocalSearchParams();
  const reelId = String(id || '');
  const isMine = mine === '1';
  const { user } = useAuth();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [composer, setComposer] = useState(focus === '1');

  useEffect(() => {
    api.reelComments(reelId).then((d) => setComments(d.comments || [])).catch(() => setComments([]));
  }, [reelId]);

  function sendComment() {
    const text = draft.trim();
    if (!text || sending || !user) return;
    setSending(true);
    api.reelComment(reelId, text)
      .then((d) => {
        setComments((l) => [{ id: d.id, text, created: Date.now(), mine: true, user: { id: user.id, name: user.name, avatar: user.avatar } }, ...l]);
        setDraft('');
        setComposer(false);
      })
      .catch(() => Alert.alert(ar ? 'تعذّر الإرسال' : 'Envoi impossible'))
      .finally(() => setSending(false));
  }

  function delComment(c) {
    api.reelCommentDelete(reelId, c.id)
      .then(() => setComments((l) => l.filter((x) => x.id !== c.id)))
      .catch(() => {});
  }

  return (
    <View style={s.root}>
      <View style={s.head}>
        <Text style={s.title}>{ar ? 'التعليقات' : 'Commentaires'} · {comments.length}</Text>
        <Pressable onPress={() => router.back()} hitSlop={8} style={s.x} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'}>
          <X size={18} color={colors.text} />
        </Pressable>
      </View>
      <FlatList
        data={comments}
        keyExtractor={(c) => c.id}
        ListEmptyComponent={<Text style={s.empty}>{ar ? 'لا توجد تعليقات بعد' : 'Aucun commentaire pour le moment'}</Text>}
        renderItem={({ item }) => (
          <View style={s.row}>
            <View style={s.av}><Text style={s.avTxt}>{item.user?.name?.[0] || '?'}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{item.user?.name || ''}</Text>
              <Text style={s.text}>{item.text}</Text>
            </View>
            {item.mine || isMine ? (
              <Pressable onPress={() => delComment(item)} hitSlop={8}><Trash2 size={18} color={colors.muted} /></Pressable>
            ) : null}
          </View>
        )}
      />
      <Pressable style={s.bar} onPress={() => setComposer(true)}>
        <View style={s.barAv}>
          {user?.avatar ? <Image source={{ uri: mediaUrl(user.avatar) }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Text style={s.barAvTxt}>{(user?.name || '?')[0]}</Text>}
        </View>
        <Text style={s.barTxt}>{ar ? 'أضف تعليقاً…' : 'Ajouter un commentaire…'}</Text>
      </Pressable>
      {composer && (
        <View style={s.overlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setComposer(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.composer}>
            <View style={s.inRow}>
              <TextInput style={s.input} value={draft} onChangeText={setDraft} maxLength={300} multiline autoFocus
                placeholder={ar ? 'اكتب تعليقاً' : 'Écrire un commentaire'} />
              <Pressable style={[s.send, (!draft.trim() || sending) && { opacity: 0.5 }]} onPress={sendComment} disabled={!draft.trim() || sending}>
                <Text style={s.sendTxt}>{ar ? 'إرسال' : 'Envoyer'}</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10 },
  title: { flex: 1, fontWeight: '800', fontSize: 16, color: colors.text, textAlign: 'center' },
  x: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F0F0F2', alignItems: 'center', justifyContent: 'center' },
  empty: { textAlign: 'center', color: colors.muted, padding: 30 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 12, paddingVertical: 8 },
  av: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center' },
  avTxt: { fontWeight: '700', color: colors.text },
  name: { fontWeight: '700', fontSize: 13, color: colors.text },
  text: { fontSize: 14, color: colors.text },
  bar: { marginHorizontal: 12, marginTop: 8, marginBottom: 24, height: 44, borderRadius: 999, backgroundColor: '#F2F2F2', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10 },
  barAv: { width: 28, height: 28, borderRadius: 14, overflow: 'hidden', backgroundColor: '#4a6b3a', alignItems: 'center', justifyContent: 'center' },
  barAvTxt: { color: '#fff', fontWeight: '700', fontSize: 12 },
  barTxt: { color: '#8e8e93', fontSize: 15 },
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  composer: { backgroundColor: '#fff', borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingBottom: 12 },
  inRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12 },
  input: { flex: 1, maxHeight: 120, backgroundColor: '#F0F0F2', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, color: colors.text },
  send: { backgroundColor: colors.primary, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  sendTxt: { color: '#fff', fontWeight: '700' },
});
