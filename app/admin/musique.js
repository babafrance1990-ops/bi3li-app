// Bibliothèque de musique (administrateur) : ajouter un morceau avec sa licence et la preuve d'autorisation, ou le retirer.
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { api } from '../../src/api';
import { musicDataUrl } from '../../src/media';
import AdminGate from '../../src/components/AdminGate';
import { colors } from '../../src/theme';

export default function Musique() {
  return <AdminGate><Library /></AdminGate>;
}

function Library() {
  const bottomInset = useSafeAreaInsets().bottom;
  const [list, setList] = useState(null);
  const [f, setF] = useState({ title: '', artist: '', licence: '', proof: '' });
  const [file, setFile] = useState(null); // { uri, name, mime }
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => { api.musicList().then((d) => setList(d.tracks || [])).catch(() => setList([])); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function pick() {
    const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
    if (r.canceled || !r.assets?.[0]) return;
    setFile({ uri: r.assets[0].uri, name: r.assets[0].name, mime: r.assets[0].mimeType });
  }
  async function save() {
    if (!file) {
      Alert.alert('Fichier manquant', 'Choisissez un fichier audio.');
      return;
    }
    setBusy(true);
    try {
      const data = await musicDataUrl(file.uri, file.mime);
      // Titre facultatif : à défaut, le nom du fichier sans son extension
      // Licence et preuve facultatives : « Non renseigné » tant que le serveur les exige (compatible avec l'ancien serveur)
      await api.musicAdd({ ...f, title: f.title.trim() || file.name.replace(/\.[^.]+$/, ''), licence: f.licence.trim() || 'Non renseigné', proof: f.proof.trim() || 'Non renseigné', audio: data });
      setF({ title: '', artist: '', licence: '', proof: '' });
      setFile(null);
      load();
    } catch (e) {
      // Le code exact de l'erreur est affiché pour savoir ce qui bloque
      const code = (e && (e.code || e.message)) || 'inconnu';
      Alert.alert('Ajout impossible', (code === 'musicBig' ? 'Fichier trop lourd (une minute maximum).' : 'Le serveur a refusé l’ajout ou la connexion a échoué.') + '\n\nCode : ' + code);
    } finally {
      setBusy(false);
    }
  }
  function remove(t) {
    Alert.alert('Retirer ce morceau ?', 'Il ne sera plus proposé. Les reels déjà publiés gardent leur musique.', [
      { text: 'Annuler' },
      { text: 'Retirer', style: 'destructive', onPress: () => api.musicDelete(t.id).then(load).catch(() => {}) },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={[s.wrap, { paddingBottom: bottomInset + 40 }]}>
      <Text style={s.h}>Bibliothèque de musique</Text>
      <Text style={s.note}>N’ajoutez que des morceaux dont vous avez le droit d’utilisation (licence libre ou autorisation écrite de l’artiste). Gardez la preuve.</Text>

      <Text style={s.h2}>1. Fichier</Text>
      <Pressable style={s.btnAlt} onPress={pick}>
        <Text style={s.btnTxt}>{file ? 'Fichier : ' + file.name : 'Choisir le fichier audio'}</Text>
      </Pressable>
      <Text style={s.note}>{file ? 'Fichier choisi. Une minute maximum.' : 'Aucun fichier choisi. Une minute maximum.'}</Text>

      <Text style={s.h2}>2. Informations <Text style={s.opt}>(facultatif)</Text></Text>
      <TextInput style={s.input} placeholder="Titre" value={f.title} onChangeText={(v) => setF({ ...f, title: v })} />
      <TextInput style={s.input} placeholder="Artiste" value={f.artist} onChangeText={(v) => setF({ ...f, artist: v })} />

      <Text style={s.h2}>3. Droits <Text style={s.opt}>(facultatif)</Text></Text>
      <TextInput style={s.input} placeholder="Licence, ex. CC BY 4.0" value={f.licence} onChangeText={(v) => setF({ ...f, licence: v })} />
      <TextInput style={[s.input, { height: 80 }]} multiline placeholder="Preuve : lien, date, référence" value={f.proof} onChangeText={(v) => setF({ ...f, proof: v })} />

      <Pressable style={[s.btn, busy && { opacity: 0.6 }]} onPress={save} disabled={busy}>
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>Ajouter à la bibliothèque</Text>}
      </Pressable>

      <Text style={s.h2}>Morceaux disponibles</Text>
      {list === null ? <ActivityIndicator /> : !list.length ? <Text style={s.note}>Aucun morceau pour le moment.</Text> : list.map((t) => (
        <View key={t.id} style={s.row}>
          <View style={{ flex: 1 }}>
            <Text style={s.rowT}>{t.title}</Text>
            <Text style={s.note}>{[t.artist, t.licence].filter(Boolean).join(' · ')}</Text>
          </View>
          <Pressable onPress={() => remove(t)} hitSlop={8}><Text style={s.del}>Retirer</Text></Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 12 },
  h: { fontSize: 22, fontWeight: '800', color: colors.primary },
  h2: { fontSize: 17, fontWeight: '800', marginTop: 10, color: colors.primary },
  opt: { fontSize: 13, fontWeight: '400', color: '#888' },
  note: { color: '#555', fontSize: 13 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 10, padding: 12, fontSize: 15, backgroundColor: '#fff' },
  btn: { backgroundColor: colors.primary, borderRadius: 12, padding: 14, alignItems: 'center' },
  btnAlt: { backgroundColor: '#e7ece8', borderRadius: 12, padding: 14, alignItems: 'center' },
  btnTxt: { color: '#111', fontWeight: '700', fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#ddd' },
  rowT: { fontWeight: '700', fontSize: 15 },
  del: { color: '#b91c1c', fontWeight: '700' },
});
