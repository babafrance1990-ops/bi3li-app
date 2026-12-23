// Vidéo et message vocal d'annonce, comme sur le site : vidéo de 2 minutes au plus (20 Mo après allègement),
// envoyée par morceaux ; message vocal de 1 minute au plus, envoyé avec l'annonce (data URL, 1,5 Mo au plus).
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { Video } from 'react-native-compressor';
import { trim as trimVideo } from 'react-native-video-trim';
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

// win = { start, end } : la minute choisie dans l'éditeur. Sans win, on garde les 60 premières secondes (annonces).
export async function uploadVideo(uri, onProgress, fullSec, win) {
  const full = Math.round(fullSec || 0);
  let cut = uri;
  if (win && win.end > win.start) {
    const s = Math.round(win.start), e = Math.round(win.end);
    if (s > 0 || e < full) cut = await cutWindow(uri, s, e);
  } else if (full > KEEP_SEC) {
    cut = await cutWindow(uri, 0, KEEP_SEC);
  }
  // Android : un clip de 60 s ou moins est envoyé sans compression (la compression plantait sur certains téléphones).
  // Si le fichier découpé dépasse 20 Mo, on le compresse quand même.
  const clipSec = win && win.end > win.start ? win.end - win.start : Math.min(full, KEEP_SEC);
  let small = cut;
  if (Platform.OS !== 'android' || clipSec > KEEP_SEC || !(Number(new File(cut).size) <= MAX_VIDEO_BYTES)) {
    small = await compressVideo(cut);
  }
  // Lecture morceau par morceau (le fichier entier n'est jamais chargé en mémoire : plantage Android au-delà de 80 %)
  const src = new File(small);
  const size = Number(src.size) || 0;
  if (size > MAX_VIDEO_BYTES) throw codeErr('big');
  const d = await api.videoStart('video/mp4', size);
  const h = src.open();
  try {
    for (let i = 0; i < d.n; i++) {
      onProgress?.(Math.round((i / d.n) * 100));
      await api.videoChunk(d.id, i, await h.readBytes(d.chunk));
    }
  } finally {
    try { h.close(); } catch {}
  }
  return '/api/videos/' + d.id;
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
