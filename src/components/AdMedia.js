// Vidéo et message vocal sur la fiche d'une annonce (comme sur le site)
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { VideoView, useVideoPlayer } from 'expo-video';
import { videoPoster } from '../videoPoster';
import { useVoiceUri } from '../voiceHooks';
import VoicePlayer from './VoicePlayer';
import { colors, radius } from '../theme';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import Maximize from 'lucide-react-native/icons/maximize';
import Play from 'lucide-react-native/icons/play';

// Vidéo : on affiche une image de la vidéo ; la lecture ne démarre qu'à l'appui (économie de données)
export function AdVideo({ url, width, label }) {
  const [poster, setPoster] = useState(null);
  const [started, setStarted] = useState(false);
  const viewRef = useRef(null); // pour ouvrir le plein écran avec le bouton ⛶
  const player = useVideoPlayer(started ? url : null, (p) => { p.loop = false; });

  useEffect(() => {
    let on = true;
    videoPoster(url).then((u) => { if (on) setPoster(u); });
    return () => { on = false; };
  }, [url]);

  useEffect(() => { if (started && player) player.play(); }, [started, player]);

  return (
    <View style={[styles.video, { width, height: width * 0.75 }]}>
      {started ? (
        <>
          <VideoView ref={viewRef} player={player} style={StyleSheet.absoluteFill} nativeControls contentFit="contain" fullscreenOptions={{ enable: true }} />
          {/* Plein écran : bouton explicite (le menu natif ne l'affiche pas toujours) */}
          <Pressable hitSlop={10} onPress={() => viewRef.current?.enterFullscreen()} accessibilityLabel="Plein écran" style={styles.full}>
            <Maximize size={18} color="#fff" strokeWidth={2} />
          </Pressable>
        </>
      ) : (
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setStarted(true)}>
          {poster && <Image source={poster} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />}
          <View style={styles.playWrap}>
            <View style={styles.play}><Play size={26} color="#fff" fill="#fff" /></View>
          </View>
          <View style={[styles.tag, { flexDirection: 'row', alignItems: 'center', gap: 5 }]}><Clapperboard size={14} color="#fff" strokeWidth={2} /><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{label}</Text></View>
        </Pressable>
      )}
    </View>
  );
}

// Message vocal sur la fiche : lecteur complet (pause, 10 s, barre)
export function AdVoice({ adId, dataUrl }) {
  const uri = useVoiceUri(adId, dataUrl);
  if (!dataUrl) return null;
  return <View style={styles.voice}><VoicePlayer uri={uri} mime={(/^data:([^;,]*)/.exec(dataUrl) || [])[1]} /></View>;
}

const styles = StyleSheet.create({
  video: { backgroundColor: '#2b2b2b', overflow: 'hidden' },
  // Bouton ▶ au centre : position calculée (moitié de la taille), sans dépendre du conteneur
  playWrap: { position: 'absolute', top: '50%', left: '50%', width: 64, height: 64, marginLeft: -32, marginTop: -32 },
  play: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  playTxt: { color: '#fff', fontSize: 26, marginLeft: 4 },
  full: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8, padding: 6 },
  tag: { position: 'absolute', bottom: 10, left: 10, color: '#fff', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden', fontWeight: '700' },
  voice: { backgroundColor: '#EEF5F0', borderRadius: radius.m, padding: 12, marginTop: 10 },
  voiceTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 16 },
});
