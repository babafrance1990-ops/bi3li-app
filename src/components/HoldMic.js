// Bouton micro façon WhatsApp : on maintient le doigt pour enregistrer, on relâche pour envoyer,
// on glisse vers le côté pour annuler. Le bouton vert grossit dès que le doigt se pose.
// Utilise expo-audio (déjà dans l'appli) : aucun module natif en plus.
import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet } from 'react-native';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import Mic from 'lucide-react-native/icons/mic';
import { notify } from '../notify';
import { colors } from '../theme';

const MAX_SEC = 60;       // 1 minute au plus
const CANCEL_PX = 80;     // glisser de plus de 80 px pour annuler
const MIN_SEC = 1;        // moins d'une seconde : pas envoyé
const SIZE = 52;

export default function HoldMic({ onSend, onState, t, rtl }) {
  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const [rec, setRec] = useState(false);
  const [sec, setSec] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const timer = useRef(null);
  const count = useRef(0);
  const started = useRef(false);   // enregistrement réellement lancé
  const pressing = useRef(false);  // doigt posé
  const cancelRef = useRef(false); // glissé pour annuler
  const grow = useRef(new Animated.Value(1)).current;

  // Réaction immédiate au toucher : le bouton grossit, il revient à la taille normale au relâchement
  function press(on) {
    Animated.spring(grow, { toValue: on ? 1.3 : 1, friction: 5, tension: 180, useNativeDriver: true }).start();
  }

  // Remonte l'état à l'écran (barre d'enregistrement)
  useEffect(() => { if (onState) onState({ rec, sec, cancelling }); }, [rec, sec, cancelling]); // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    pressing.current = true;
    cancelRef.current = false;
    setCancelling(false);
    press(true);
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) { notify(t('recDenied')); return; }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      if (!pressing.current) return; // doigt relâché pendant la préparation : rien à enregistrer
      recorder.record();
      started.current = true;
      count.current = 0;
      setSec(0);
      setRec(true);
      timer.current = setInterval(() => {
        count.current += 1;
        setSec(count.current);
        if (count.current >= MAX_SEC) latest.current.finish();
      }, 1000);
    } catch {
      notify(t('voiceErr'));
    }
  }

  async function finish() {
    pressing.current = false;
    press(false);
    if (!started.current) return;
    started.current = false;
    clearInterval(timer.current);
    setRec(false);
    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (cancelRef.current) return;
      if (!uri) { notify(t('voiceErr')); return; }
      if (count.current < MIN_SEC) { notify(t('voiceShort')); return; }
      onSend(uri);
    } catch {
      notify(t('voiceErr'));
    } finally {
      setCancelling(false);
    }
  }

  // Les gestes appellent toujours les dernières fonctions (évite les valeurs périmées)
  const latest = useRef({});
  latest.current = { start, finish };

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { latest.current.start(); },
    onPanResponderMove: (_, g) => {
      const c = rtl ? g.dx > CANCEL_PX : g.dx < -CANCEL_PX;
      if (c !== cancelRef.current) { cancelRef.current = c; setCancelling(c); }
    },
    onPanResponderRelease: () => { latest.current.finish(); },
    onPanResponderTerminate: () => { cancelRef.current = true; latest.current.finish(); },
  })).current;

  useEffect(() => () => clearInterval(timer.current), []);

  return (
    <Animated.View
      {...pan.panHandlers}
      style={[s.btn, { transform: [{ scale: grow }] }, rec && s.btnRec]}
      accessibilityLabel={t('voiceRec')}
    >
      <Mic size={24} color="#fff" strokeWidth={2} />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  btn: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  btnRec: { backgroundColor: colors.primaryDark },
});
