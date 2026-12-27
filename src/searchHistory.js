// Historique des recherches de reels, gardé sur le téléphone seulement (10 derniers, sans doublon)
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'bi3li_reel_searches';

export async function loadSearches() {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(KEY)) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export async function addSearch(text) {
  const t = String(text || '').trim();
  if (!t) return null;
  const next = [t, ...(await loadSearches()).filter((x) => x !== t)].slice(0, 10);
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  return next;
}

export async function removeSearch(text) {
  const next = (await loadSearches()).filter((x) => x !== text);
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  return next;
}
