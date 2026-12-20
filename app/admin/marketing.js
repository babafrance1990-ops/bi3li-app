import KeyboardScroll from '../../src/components/KeyboardScroll';
// Marketing (agent IA) : brouillons de publications à relire, partager et publier à la main.
// Rien n'est publié automatiquement. Les chiffres viennent du serveur (base de données).
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { api } from '../../src/api';
import AdminGate from '../../src/components/AdminGate';
import { useAuth } from '../../src/auth';
import { colors, radius } from '../../src/theme';

const CH = { facebook: 'Facebook', tiktok: 'TikTok', whatsapp: 'Statut WhatsApp', groupe: 'Groupe WhatsApp', video: 'Vidéo' };
const ST = { draft: 'brouillon', approved: 'validé', published: 'publié', rejected: 'rejeté' };
const ERR = { ai_off: 'Agent IA indisponible sur ce serveur.', ai_failed: 'L’agent n’a pas pu rédiger. Réessayez.' };
const GENERIC = 'Action impossible. Vérifiez la connexion.';

export default function Marketing() {
  const bottomInset = useSafeAreaInsets().bottom; // fin de page au-dessus des boutons du téléphone
  const { user } = useAuth();
  const [data, setData] = useState(null); // { stats, drafts, ads }
  const [picked, setPicked] = useState({});
  const [note, setNote] = useState('');
  const [edits, setEdits] = useState({}); // id du brouillon -> texte modifié, pas encore enregistré
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const r = await api.adminMarketing();
    setData(r);
  }, []);

  useFocusEffect(useCallback(() => {
    if (!user?.admin) return;
    load().catch(() => setMsg(GENERIC));
  }, [user?.admin, load]));

  const textOf = (d) => (edits[d.id] !== undefined ? edits[d.id] : d.body);

  async function generate() {
    setBusy(true); setMsg('');
    try {
      const ids = Object.keys(picked).filter((k) => picked[k]);
      const r = await api.adminMarketingGenerate(ids, note.trim());
      setData((cur) => ({ ...(cur || {}), drafts: [...(r.drafts || []), ...(cur?.drafts || [])] }));
      setMsg((r.drafts || []).length + ' brouillons prêts.');
    } catch (e) {
      setMsg(ERR[e.code] || GENERIC);
    }
    setBusy(false);
  }

  async function save(d, status) {
    setBusy(true); setMsg('');
    try {
      const body = { body: textOf(d) };
      if (status) body.status = status;
      const r = await api.adminMarketingUpdate(d.id, body);
      setData((cur) => ({ ...cur, drafts: cur.drafts.map((x) => (x.id === d.id ? r.draft : x)) }));
      setEdits((e) => { const n = { ...e }; delete n[d.id]; return n; });
      if (!status) setMsg('Enregistré.');
    } catch {
      setMsg(GENERIC);
    }
    setBusy(false);
  }

  async function remove(d) {
    setBusy(true); setMsg('');
    try {
      await api.adminMarketingDelete(d.id);
      setData((cur) => ({ ...cur, drafts: cur.drafts.filter((x) => x.id !== d.id) }));
    } catch {
      setMsg(GENERIC);
    }
    setBusy(false);
  }

  async function share(d) {
    try { await Share.share({ message: textOf(d) }); } catch { /* annulé par l'utilisateur */ }
  }

  const st = data?.stats;
  const drafts = data?.drafts || [];

  return (
    <AdminGate title="Marketing (agent IA)">
      <KeyboardScroll style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + bottomInset }}>
        {!!msg && <Text style={s.msg}>{msg}</Text>}
        {!data && <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />}

        {st && (
          <View style={s.card}>
            <Text style={s.b}>Chiffres réels</Text>
            <Text style={s.muted}>
              {st.online} annonces en ligne · {st.ads7} nouvelles sur 7 jours · {st.users} comptes · {st.views} vues · {st.contacts} contacts · {st.msgs7} messages sur 7 jours
            </Text>
          </View>
        )}

        {data && (
          <View style={s.card}>
            <Text style={s.b}>Annonces à mettre en avant</Text>
            <Text style={s.muted}>Touchez pour choisir (facultatif). Les numéros des vendeurs ne sont jamais transmis à l’agent.</Text>
            <View style={s.chips}>
              {(data.ads || []).map((a) => {
                const on = !!picked[a.id];
                return (
                  <Pressable key={a.id} onPress={() => setPicked((p) => ({ ...p, [a.id]: !p[a.id] }))} style={[s.chip, on && s.on]}>
                    <Text style={[s.chipTxt, on && s.onTxt]} numberOfLines={1}>{a.title || 'Sans titre'}{a.price ? ' · ' + a.price + ' MRU' : ''}</Text>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Consignes de la semaine (facultatif)"
              placeholderTextColor={colors.muted}
              multiline
              style={s.input}
            />
            <Pressable disabled={busy} onPress={generate} style={[s.bigBtn, busy && { opacity: 0.6 }]}>
              <Text style={s.bigBtnTxt}>{busy ? 'Rédaction en cours…' : 'Générer les publications de la semaine'}</Text>
            </Pressable>
          </View>
        )}

        {data && drafts.length === 0 && <Text style={s.muted}>Aucun brouillon pour le moment.</Text>}

        {drafts.map((d) => (
          <View key={d.id} style={s.card}>
            <View style={s.head}>
              <Text style={s.b}>{CH[d.channel] || d.channel} · {d.lang === 'ar' ? 'عربي' : 'Français'}</Text>
              <Text style={s.muted}>{d.week} · {ST[d.status] || d.status}</Text>
            </View>
            <TextInput
              value={textOf(d)}
              onChangeText={(v) => setEdits((e) => ({ ...e, [d.id]: v }))}
              multiline
              style={[s.input, { minHeight: 120 }]}
            />
            {!!d.hint && <Text style={s.muted}>{d.hint}</Text>}
            <View style={s.btns}>
              <Pressable style={s.btn} onPress={() => share(d)}><Text style={s.btnTxt}>Partager / copier</Text></Pressable>
              <Pressable disabled={busy} style={s.btn} onPress={() => save(d)}><Text style={s.btnTxt}>Enregistrer</Text></Pressable>
              <Pressable disabled={busy} style={[s.btn, d.status === 'approved' && s.on]} onPress={() => save(d, 'approved')}><Text style={[s.btnTxt, d.status === 'approved' && s.onTxt]}>Valider</Text></Pressable>
              <Pressable disabled={busy} style={[s.btn, d.status === 'published' && s.on]} onPress={() => save(d, 'published')}><Text style={[s.btnTxt, d.status === 'published' && s.onTxt]}>Publié</Text></Pressable>
              <Pressable disabled={busy} style={s.btn} onPress={() => save(d, 'rejected')}><Text style={s.btnTxt}>Rejeter</Text></Pressable>
              <Pressable disabled={busy} style={s.btn} onPress={() => remove(d)}><Text style={[s.btnTxt, { color: colors.danger }]}>Supprimer</Text></Pressable>
            </View>
          </View>
        ))}
      </KeyboardScroll>
    </AdminGate>
  );
}

const s = StyleSheet.create({
  msg: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  muted: { color: colors.muted, fontSize: 14 },
  b: { fontSize: 15, fontWeight: '700', color: colors.text },
  card: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 8 },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipTxt: { fontSize: 13, color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.s || 8, padding: 10, fontSize: 14, color: colors.text, backgroundColor: colors.white, textAlignVertical: 'top' },
  bigBtn: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 14, alignItems: 'center' },
  bigBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  btns: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  btn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  btnTxt: { fontSize: 13, fontWeight: '700', color: colors.text },
  on: { backgroundColor: colors.primary, borderColor: colors.primary },
  onTxt: { color: '#fff' },
});
