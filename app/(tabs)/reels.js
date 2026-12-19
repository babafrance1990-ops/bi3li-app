// Reels : vidéos courtes en plein écran, à faire défiler vers le haut ou le bas.
// Chaque reel ne joue que sa partie choisie (start / dur), puis revient au début de cette partie.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { rotStyle } from '../../src/reelRot';
import { VideoView, useVideoPlayer } from 'expo-video';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clapperboard, Flag, Plus, Trash2 } from 'lucide-react-native';
import { api, mediaUrl } from '../../src/api';
import { useAuth } from '../../src/auth';
import { useLang } from '../../src/i18n';
import { colors } from '../../src/theme';

const REPORT_REASONS = ['Contenu inapproprié', 'Arnaque ou fausse annonce', 'Spam', 'Autre'];

function ReelItem({ reel, height, active, mine, onReport, onDelete, ar }) {
  const { width: winW } = useWindowDimensions();
  const player = useVideoPlayer(mediaUrl(reel.video), (p) => { p.loop = false; p.muted = false; });
  useEffect(() => {
    if (!active) { player.pause(); return; }
    const start = reel.start || 0, end = start + (reel.dur || 45);
    player.currentTime = start;
    player.play();
    // Bouclage sur la partie choisie
    const id = setInterval(() => { if (player.currentTime >= end - 0.2) player.currentTime = start; }, 250);
    return () => clearInterval(id);
  }, [active, player, reel.start, reel.dur]);

  return (
    <View style={[s.item, { height }]}>
      <VideoView player={player} style={rotStyle(reel.rotate, winW, height)} contentFit="contain" nativeControls={false} />
      <Pressable style={StyleSheet.absoluteFill} onPress={() => (player.playing ? player.pause() : player.play())} />
      {!!reel.overlay && <View style={s.overlayWrap} pointerEvents="none"><Text style={s.overlay}>{reel.overlay}</Text></View>}
      <View style={s.bottom} pointerEvents="none">
        <Text style={s.seller}>{reel.seller?.name || ''}</Text>
        {!!reel.caption && <Text style={s.caption}>{reel.caption}</Text>}
      </View>
      <View style={s.side}>
        {mine ? (
          <Pressable style={s.sideBtn} onPress={() => onDelete(reel)} accessibilityLabel={ar ? 'حذف' : 'Supprimer'}>
            <Trash2 size={24} color="#fff" />
          </Pressable>
        ) : (
          <Pressable style={s.sideBtn} onPress={() => onReport(reel)} accessibilityLabel={ar ? 'إبلاغ' : 'Signaler'}>
            <Flag size={24} color="#fff" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function Reels() {
  const { user, ready } = useAuth();
  const { lang } = useLang();
  const ar = lang === 'ar';
  const insets = useSafeAreaInsets();
  const [list, setList] = useState(null);
  const [height, setHeight] = useState(0);
  const [idx, setIdx] = useState(0);

  const load = useCallback(() => {
    api.reels().then((d) => setList(d.reels || [])).catch(() => setList([]));
  }, []);
  useEffect(() => { if (ready && user) { setList(null); load(); } }, [ready, user, load]);

  const onViewable = useRef(({ viewableItems }) => { if (viewableItems[0]) setIdx(viewableItems[0].index); }).current;

  function report(reel) {
    Alert.alert(ar ? 'إبلاغ عن هذا الريل' : 'Signaler ce reel', ar ? 'اختر السبب' : 'Choisissez la raison', [
      ...REPORT_REASONS.map((r) => ({ text: r, onPress: () => api.reelReport(reel.id, r).then(() => Alert.alert(ar ? 'شكراً' : 'Merci', ar ? 'تم إرسال البلاغ.' : 'Signalement envoyé.')).catch(() => {}) })),
      { text: ar ? 'إلغاء' : 'Annuler', style: 'cancel' },
    ]);
  }
  function remove(reel) {
    Alert.alert(ar ? 'حذف الريل؟' : 'Supprimer ce reel ?', '', [
      { text: ar ? 'إلغاء' : 'Annuler', style: 'cancel' },
      { text: ar ? 'حذف' : 'Supprimer', style: 'destructive', onPress: () => api.reelDelete(reel.id).then(() => setList((l) => l.filter((x) => x.id !== reel.id))).catch(() => {}) },
    ]);
  }

  let body;
  if (!ready) body = <ActivityIndicator style={{ flex: 1 }} color="#fff" />;
  else if (!user) body = (
    <View style={s.center}>
      <Text style={s.empty}>{ar ? 'سجّل الدخول لمشاهدة الريلز' : 'Connecte-toi pour voir les reels'}</Text>
      <Pressable style={s.btn} onPress={() => router.push('/connexion')}><Text style={s.btnText}>{ar ? 'تسجيل الدخول' : 'Se connecter'}</Text></Pressable>
    </View>
  );
  else if (list === null) body = <ActivityIndicator style={{ flex: 1 }} color="#fff" />;
  else if (!list.length) body = (
    <View style={s.center}>
      <Clapperboard size={48} color="#fff" />
      <Text style={s.empty}>{ar ? 'لا توجد ريلز بعد' : 'Aucun reel pour le moment'}</Text>
    </View>
  );
  else body = (
    <FlatList
      data={list}
      keyExtractor={(r) => r.id}
      renderItem={({ item, index }) => (
        <ReelItem reel={item} height={height} active={index === idx && height > 0} mine={item.mine} onReport={report} onDelete={remove} ar={ar} />
      )}
      pagingEnabled
      snapToInterval={height}
      snapToAlignment="start"
      decelerationRate="fast"
      showsVerticalScrollIndicator={false}
      getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
      viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
      onViewableItemsChanged={onViewable}
    />
  );

  return (
    <View style={s.root} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && body}
      {user && (
        <Pressable style={[s.publish, { top: insets.top + 8 }]} onPress={() => router.push('/reel-publier')}>
          <Plus size={18} color="#fff" />
          <Text style={s.publishText}>{ar ? 'نشر ريل' : 'Publier un reel'}</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  item: { width: '100%', backgroundColor: '#000', overflow: 'hidden' },
  bottom: { position: 'absolute', left: 16, right: 80, bottom: 24 },
  seller: { color: '#fff', fontWeight: '700', fontSize: 16, marginBottom: 6, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  caption: { color: '#fff', fontSize: 15, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  overlayWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 24 },
  overlay: { color: '#fff', fontSize: 26, fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 6 },
  side: { position: 'absolute', right: 12, bottom: 24, gap: 18 },
  sideBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  publish: { position: 'absolute', right: 12, zIndex: 5, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  publishText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  empty: { color: '#fff', fontSize: 16, textAlign: 'center' },
  btn: { backgroundColor: colors.primary, borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10 },
  btnText: { color: '#fff', fontWeight: '700' },
});
