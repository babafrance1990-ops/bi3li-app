// Diagnostic des reels : note la dernière étape atteinte à l'ouverture d'une vidéo.
// Si l'appli plante, la note reste ; elle est affichée à la prochaine ouverture de l'écran des reels.
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'bi3li_reel_diag';

export async function markReel(s) {
  try { await AsyncStorage.setItem(KEY, String(s)); } catch {}
}
export async function clearReel() {
  try { await AsyncStorage.removeItem(KEY); } catch {}
}
export async function lastReel() {
  try { return (await AsyncStorage.getItem(KEY)) || ''; } catch { return ''; }
}
