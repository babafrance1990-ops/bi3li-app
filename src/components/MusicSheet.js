// Feuille du bas pour la musique : bibliothèque ou fichier du téléphone ; glisser vers le bas pour fermer.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useAudioPlayer } from 'expo-audio';
import * as DocumentPicker from 'expo-document-picker';
import Music from 'lucide-react-native/icons/music';
import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { api, mediaUrl } from '../api';
import { musicDataUrl } from '../media';
import { colors } from '../theme';

export default function MusicSheet({ visible, onClose, onPick, ar }) {
  const [lib, setLib] = useState(null);
  const [q, setQ] = useState('');
  const [src, setSrc] = useState('lib'); // 'lib' : bibliothèque, 'file' : fichier du téléphone
  const [playingId, setPlayingId] = useState(null);
  const ty = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (visible && !lib) api.musicList().then((d) => setLib(d.tracks || [])).catch(() => setLib([]));
    if (visible) ty.setValue(0);
  }, [visible]);
  const shown = (lib || []).filter((t) => !q.trim() || (t.title + ' ' + t.artist).toLowerCase().includes(q.trim().toLowerCase()));
  function close() { setPlayingId(null); onClose(); }
  const closeRef = useRef(close);
  closeRef.current = close;
  // Glisser la poignée ou l'en-tête vers le bas pour fermer
  const drag = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (g.dy > 0) ty.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 120 || g.vy > 0.9) {
        Animated.timing(ty, { toValue: 800, duration: 180, useNativeDriver: true }).start(() => { ty.setValue(0); closeRef.current(); });
      } else {
        Animated.spring(ty, { toValue: 0, useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => { Animated.spring(ty, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;

  async function pickFile() {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
      if (r.canceled || !r.assets?.[0]) return;
      const a = r.assets[0];
      const data = await musicDataUrl(a.uri, a.mimeType);
      setPlayingId(null);
      onPick({ local: true, uri: a.uri, title: a.name || 'Musique', data });
    } catch (e) {
      Alert.alert(ar ? 'تعذّر إضافة الموسيقى' : 'Musique impossible à ajouter', ar ? 'اختر ملفاً أقصر (حوالي دقيقة).' : 'Choisis un fichier plus court (environ une minute).');
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={s.backdrop}>
        <Pressable style={s.scrim} onPress={close} />
        <Animated.View style={[s.sheet, { transform: [{ translateY: ty }] }]}>
          <View {...drag.panHandlers}>
            <View style={s.handle} />
            <View style={s.head}>
              <Text style={s.title}>{ar ? 'إضافة موسيقى' : 'Ajouter de la musique'}</Text>
              <Pressable style={s.close} onPress={close} hitSlop={12} accessibilityLabel={ar ? 'إغلاق' : 'Fermer'}>
                <X size={20} color="#1d2b24" />
              </Pressable>
            </View>
          </View>
          <View style={s.tabs}>
            <Pressable style={[s.tab, src === 'lib' && s.tabOn]} onPress={() => setSrc('lib')}>
              <Text style={[s.tabTxt, src === 'lib' && s.tabTxtOn]}>{ar ? 'المكتبة' : 'Bibliothèque'}</Text>
            </Pressable>
            <Pressable style={[s.tab, src === 'file' && s.tabOn]} onPress={() => setSrc('file')}>
              <Text style={[s.tabTxt, src === 'file' && s.tabTxtOn]}>{ar ? 'الهاتف' : 'Fichiers du téléphone'}</Text>
            </Pressable>
          </View>
          {src === 'lib' ? (
            <>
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
            </>
          ) : (
            <View style={s.filePick}>
              <Music size={30} color="#9aa79f" />
              <Pressable style={s.fileBtn} onPress={pickFile}>
                <Text style={s.fileBtnTxt}>{ar ? 'اختر ملفاً صوتياً' : 'Choisir un fichier audio'}</Text>
              </Pressable>
              <Text style={s.empty}>{ar ? 'ملف من هاتفك (حوالي دقيقة)' : 'Fichier de ton téléphone (environ une minute)'}</Text>
            </View>
          )}
        </Animated.View>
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
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tab: { flex: 1, height: 40, borderRadius: 20, backgroundColor: '#ece6d8', alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.primary },
  tabTxt: { fontWeight: '700', color: '#1d2b24', fontSize: 14 },
  tabTxtOn: { color: '#fff' },
  filePick: { alignItems: 'center', gap: 14, paddingVertical: 40 },
  fileBtn: { paddingHorizontal: 26, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  fileBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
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
