// Vidéo et message vocal d'annonce, comme sur le site : vidéo de 2 minutes au plus (20 Mo après allègement),
// envoyée par morceaux ; message vocal de 1 minute au plus, envoyé avec l'annonce (data URL, 1,5 Mo au plus).
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Video } from 'react-native-compressor';
import { trim as trimVideo } from 'react-native-video-trim';
import { createVideoPlayer } from 'expo-video';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { api } from './api';

export const MAX_VIDEO_SEC = 120;
export const MAX_VIDEO_BYTES = 20000000;
export const MAX_VOICE_BYTES = 1500000;

function codeErr(code) {
  const e = new Error(code); e.code = code; return e;
}

// Ouvre la caméra ou la galerie (vidéo de 2 minutes au plus, allégée à l'enregistrement) → { uri } ou null
export async function pickVideo(source) {
  const perm = source === 'camera'
    ? await ImagePicker.requestCameraPermissionsAsync()
    : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) throw codeErr('permission');
  const opts = {
    mediaTypes: ['videos'],
    videoMaxDuration: MAX_VIDEO_SEC,
    videoExportPreset: ImagePicker.VideoExportPreset.H264_1280x720, // 720p (avant : LowQuality, floue)
  };
  const r = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (r.canceled || !r.assets?.[0]) return null;
  return { uri: r.assets[0].uri };
}

// Envoi de la vidéo par morceaux → renvoie l'adresse /api/videos/ID (code « big » si plus de 20 Mo)
// Compression sur le téléphone avant l'envoi : 720p, débit modéré (60 s ≈ 13 Mo), sans métadonnées.
// En cas d'échec, on envoie le fichier d'origine.
export async function compressVideo(uri) {
  try {
    return await Video.compress(uri, { compressionMethod: 'manual', maxSize: 720, bitrate: 1800000, preserveMetadata: false });
  } catch {
    return uri;
  }
}

// Découpe de la fenêtre [start, end] choisie par l'utilisateur (sans réencodage, rapide)
export const KEEP_SEC = 60;
async function cutWindow(uri, startSec, endSec) {
  try {
    const t = await trimVideo(uri, {
      startTime: startSec * 1000, endTime: endSec * 1000, type: 'video', outputExt: 'mp4',
      saveToPhoto: false, removeAfterSavedToPhoto: false, removeAfterFailedToSavePhoto: false,
      enablePreciseTrimming: false, removeAudio: false, speed: 1,
    });
    return t.outputPath.startsWith('file://') ? t.outputPath : 'file://' + t.outputPath;
  } catch {
    return uri; // découpe impossible : on envoie l'original (la limite de 20 Mo protège)
  }
}

// Journal local : dernière étape atteinte pendant l'envoi (si l'appli se ferme, on la retrouve au redémarrage)
const STEP_KEY = 'bi3li_step';
export async function setStep(s) {
  try { await AsyncStorage.setItem(STEP_KEY, JSON.stringify({ s, at: Date.now() })); } catch {}
}
export async function clearStep() {
  try { await AsyncStorage.removeItem(STEP_KEY); } catch {}
}
export async function lastStep() {
  try { return JSON.parse((await AsyncStorage.getItem(STEP_KEY)) || 'null'); } catch { return null; }
}

// Clé de reprise : une vidéo envoyée à moitié peut repartir là où elle s'était arrêtée (après fermeture de l'appli)
const UPL_TTL = 50 * 60 * 1000; // le serveur supprime les envois inachevés après 1 h
async function loadUpl(key) {
  try { return JSON.parse((await AsyncStorage.getItem(key)) || 'null'); } catch { return null; }
}
async function saveUpl(key, st) {
  try { await AsyncStorage.setItem(key, JSON.stringify(st)); } catch {}
}

// Prépare le fichier à envoyer (découpe, compression) → chemin du fichier
async function prepareUpload(uri, fullSec, win) {
  const full = Math.round(fullSec || 0);
  let cut = uri;
  if (win && win.end > win.start) {
    const s = Math.round(win.start), e = Math.round(win.end);
    if (s > 0 || e < full) { await setStep('découpe'); cut = await cutWindow(uri, s, e); }
  } else if (full > KEEP_SEC) {
    await setStep('découpe'); cut = await cutWindow(uri, 0, KEEP_SEC);
  }
  // Android : un clip de 60 s ou moins est envoyé sans compression (sauf si plus de 20 Mo)
  const clipSec = win && win.end > win.start ? win.end - win.start : Math.min(full, KEEP_SEC);
  if (Platform.OS !== 'android' || clipSec > KEEP_SEC || !(Number(new File(cut).size) <= MAX_VIDEO_BYTES)) {
    await setStep('compression');
    return compressVideo(cut);
  }
  return cut;
}

// win = { start, end } : la minute choisie dans l'éditeur. Sans win, on garde les 60 premières secondes (annonces).
// Envoi par morceaux, reprise possible si l'appli a été fermée pendant l'envoi.
// Délai maximum d'une étape réseau : au-delà, l'envoi est considéré comme coupé (et peut reprendre)
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), ms))]);

export async function uploadVideo(uri, onProgress, fullSec, win) {
  const key = 'bi3li_upl:' + String(uri) + ':' + (win ? Math.round(win.start) + '-' + Math.round(win.end) : 'def');
  await setStep('préparation');
  let st = await loadUpl(key);
  const resumed = !!(st && Date.now() - st.at < UPL_TTL && new File(st.small).exists);
  if (!resumed) {
    const small = await prepareUpload(uri, fullSec, win);
    const size = Number(new File(small).size) || 0;
    if (size > MAX_VIDEO_BYTES) throw codeErr('big');
    await setStep('création de l\'envoi');
    const d = await api.videoStart('video/mp4', size);
    st = { id: d.id, n: d.n, chunk: d.chunk, small, sent: 0, at: Date.now() };
    await saveUpl(key, st);
  }
  const h = new File(st.small).open();
  let cur = 'préparation';
  try {
    h.offset = st.sent * st.chunk;
    for (let i = st.sent; i < st.n; i++) {
      cur = 'morceau ' + (i + 1) + ' sur ' + st.n;
      onProgress?.(Math.round((i / st.n) * 100));
      await setStep(cur);
      const bytes = await withTimeout(h.readBytes(st.chunk), 30000);
      await withTimeout(api.videoChunk(st.id, i, bytes), 90000);
      st.sent = i + 1;
      await saveUpl(key, st);
    }
  } catch (err) {
    // Étape exacte gardée pour l'alerte ; le journal reste pour reprendre au bon morceau
    if (err && typeof err === 'object') { try { err.step = cur; } catch {} }
    // Envoi refusé définitivement par le serveur (introuvable ou expiré) : on repartira de zéro
    if (resumed && err && (err.status === 404 || err.status === 410)) { try { await AsyncStorage.removeItem(key); } catch {} }
    throw err;
  } finally {
    try { h.close(); } catch {}
  }
  try { await AsyncStorage.removeItem(key); } catch {}
  await clearStep();
  onProgress?.(100);
  return '/api/videos/' + st.id;
}

// Image d'aperçu du reel (une image prise à la seconde choisie, 480 px, JPEG) → adresse /api/media/ID, ou '' si échec
export async function makePoster(uri, sec) {
  // Deux essais : la vidéo peut être lente à s'ouvrir. Chaque échec est noté (étape + erreur) pour le diagnostic.
  let lastErr = null;
  for (let essai = 1; essai <= 2; essai++) {
    try {
      return await posterOnce(uri, sec, essai);
    } catch (e) {
      lastErr = e;
      await setStep('image : échec essai ' + essai + ' (' + (e?.message || 'erreur') + ')');
    }
  }
  throw lastErr;
}

async function posterOnce(uri, sec, essai) {
  // Étape notée : si l'image d'aperçu échoue, elle reste affichée à la prochaine ouverture de l'éditeur
  await setStep('image : lecture ' + essai);
  const p = createVideoPlayer(uri);
  try {
    if (p.status !== 'readyToPlay') {
      await new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), 30000);
        const sub = p.addListener('statusChange', ({ status }) => {
          if (status === 'readyToPlay') { clearTimeout(t); sub.remove(); res(); }
          else if (status === 'error') { clearTimeout(t); sub.remove(); rej(new Error('err')); }
        });
      });
    }
    await setStep('image : miniature');
    const [thumb] = await p.generateThumbnailsAsync(Math.max(0, Number(sec) || 0));
    const ctx = ImageManipulator.manipulate(thumb);
    ctx.resize({ width: 480 });
    const img = await ctx.renderAsync();
    const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
    await setStep('image : envoi');
    const r = await api.uploadMedia('data:image/jpeg;base64,' + out.base64);
    await clearStep();
    return (r && r.url) || '';
  } finally {
    try { p.release?.(); } catch {}
  }
}

// Message vocal enregistré sur le téléphone → data URL comme sur le site (code « voiceBig » si trop lourd)
export async function voiceDataUrl(uri) {
  const b64 = await readAsStringAsync(uri, { encoding: 'base64' });
  if ((b64.length * 3) / 4 > MAX_VOICE_BYTES) throw codeErr('voiceBig');
  return 'data:audio/mp4;base64,' + b64;
}

// Musique choisie sur le téléphone → data URL audio (limite à peu près 1 minute en mp3)
export async function musicDataUrl(uri, mime) {
  const b64 = await readAsStringAsync(uri, { encoding: 'base64' });
  if ((b64.length * 3) / 4 > 2200000) throw codeErr('musicBig');
  return 'data:' + (mime || 'audio/mpeg') + ';base64,' + b64;
}
