// Bibliothèque de musique (feuille du bas) : recherche, écoute et « Utiliser ». Partagée par le diaporama.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import { Music, Pause, Play, Search, X } from 'lucide-react-native';
import { api, mediaUrl } from '../api';
import { colors } from '../theme';

export default function MusicSheet({ visible, onClose, onPick, ar }) {
  const [lib, setLib] = useState(null);
  const [q, setQ] = useState('');
  const [playingId, setPlayingId] = useState(null);
  useEffect(() => {
    if (visible && !lib) api.musicList().then((d) => setLib(d.tracks || [])).catch(() => setLib([]));
  }, [visible]);
  const shown = (lib || []).filter((t) => !q.trim() || (t.title + ' ' + t.artist).toLowerCase().includes(q.trim().toLowerCase()));
  function close() { setPlayingId(null); onClose(); }
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={s.backdrop}>
        <Pressable style={s.scrim} onPress={close} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <View style={s.head}>
            <Text style={s.title}>{ar ? 'إضافة موسيقى' : 'Ajouter de la musique'}</Text>
            <Pressable style={s.close} onPress={close} hitSlop={12} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'}>
              <X size={20} color="#1d2b24" />
            </Pressable>
          </View>
          <View style={s.search}>
            <Search size={18} color="#6b7a72" />
            <TextInput style={s.searchIn} placeholder={ar ? 'بحث' : 'Rechercher…'} placeholderTextColor="#6b7a72" value={q} onChangeText={setQ} />
          </View>
          <Text style={s.section}>{ar ? 'رائج' : 'Tendance'}</Text>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 30 }}>
            {lib === null ? <ActivityIndicator color={colors.primary} /> : !shown.length ? (
              <View style={s.emptyWrap}><Music size={30} color="#9aa79f" /><Text style={s.empty}>{ar ? 'لا توجد موسيقى' : 'Aucun morceau trouvé'}</Text></View>
            ) : shown.map((t) => (
              <TrackRow key={t.id} t={t} ar={ar} playing={playingId === t.id} onPlay={() => setPlayingId(playingId === t.id ? null : t.id)} onUse={() => { setPlayingId(null); onPick(t); }} />
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// Morceau : vignette, titre, écouter (boucle) et « Utiliser »
function TrackRow({ t, ar, playing, onPlay, onUse }) {
  const p = useAudioPlayer(mediaUrl(t.url));
  useEffect(() => {
    try { if (playing) { p.loop = true; p.play(); } else p.pause(); } catch {}
  }, [playing, p]);
  return (
    <View style={s.row}>
      <View style={s.thumb}><Music size={24} color="#c2785a" /></View>
      <View style={{ flex: 1 }}>
        <Text style={s.trackTitle} numberOfLines={1}>{t.title}</Text>
        <Text style={s.trackSub} numberOfLines={1}>{[t.artist, t.licence].filter(Boolean).join(' · ')}</Text>
      </View>
      <Pressable onPress={onPlay} hitSlop={8} accessibilityLabel={ar ? 'استماع' : 'Écouter'}>
        {playing ? <Pause size={22} color={colors.primary} /> : <Play size={22} color={colors.primary} fill={colors.primary} />}
      </Pressable>
      <Pressable style={s.use} onPress={onUse}>
        <Text style={s.useTxt}>{ar ? 'استخدام' : 'Utiliser'}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  scrim: { flex: 1 },
  sheet: { height: '74%', backgroundColor: '#faf6ee', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10 },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#d6d0c4', marginBottom: 14 },
  head: { height: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { fontSize: 19, fontWeight: '800', color: '#1d2b24', textAlign: 'center' },
  close: { position: 'absolute', right: 0, top: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: '#ece6d8', alignItems: 'center', justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#ece6d8', borderRadius: 22, paddingHorizontal: 14, height: 44, marginBottom: 14 },
  searchIn: { flex: 1, fontSize: 15, color: '#1d2b24' },
  section: { fontSize: 13, fontWeight: '700', letterSpacing: 1, color: '#6b7a72', marginVertical: 12, textAlign: 'center' },
  emptyWrap: { alignItems: 'center', gap: 10, paddingVertical: 36 },
  empty: { color: '#6b7a72', textAlign: 'center', fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  thumb: { width: 54, height: 54, borderRadius: 10, backgroundColor: '#f6e3d8', alignItems: 'center', justifyContent: 'center' },
  trackTitle: { fontSize: 16, fontWeight: '700', color: '#1d2b24' },
  trackSub: { fontSize: 13, color: '#6b7a72', marginTop: 2 },
  use: { paddingHorizontal: 16, height: 34, borderRadius: 17, backgroundColor: '#e7ece8', alignItems: 'center', justifyContent: 'center' },
  useTxt: { fontWeight: '700', color: colors.primary, fontSize: 14 },
});
