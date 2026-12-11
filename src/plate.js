// Cacher la plaque d'immatriculation d'une photo de véhicule : le rectangle choisi par le vendeur
// est recouvert par l'autocollant vert « بيعلي BI3LI ». Tout se fait sur le téléphone (sans IA ni réseau).
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';
import { STICKER_B64 } from './plateSticker';

const MAX_SIDE = 1280; // même taille que les autres photos d'annonce
const GREEN = [11, 107, 58];

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LUT = new Uint8Array(256); for (let i = 0; i < 64; i++) LUT[B64.charCodeAt(i)] = i;
function b64bytes(s) {
  s = s.replace(/[^A-Za-z0-9+/]/g, '');
  const n = Math.floor((s.length * 3) / 4), out = new Uint8Array(n);
  let o = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = LUT[s.charCodeAt(i)], b = LUT[s.charCodeAt(i + 1)], c = LUT[s.charCodeAt(i + 2)], d = LUT[s.charCodeAt(i + 3)];
    if (o < n) out[o++] = (a << 2) | (b >> 4);
    if (o < n) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (o < n) out[o++] = ((c & 3) << 6) | d;
  }
  return out;
}
function bytesB64(u8) {
  let out = '', i = 0;
  for (; i + 2 < u8.length; i += 3) { const n = (u8[i] << 16) | (u8[i + 1] << 8) | u8[i + 2]; out += B64[n >> 18] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63]; }
  const r = u8.length - i;
  if (r === 1) { const n = u8[i] << 16; out += B64[n >> 18] + B64[(n >> 12) & 63] + '=='; }
  else if (r === 2) { const n = (u8[i] << 16) | (u8[i + 1] << 8); out += B64[n >> 18] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + '='; }
  return out;
}

let sticker = null;
const stickerImg = () => sticker || (sticker = jpeg.decode(b64bytes(STICKER_B64), { useTArray: true, formatAsRGBA: true }));

// Pose l'autocollant dans le rectangle (x0, y0, w, h) d'une image RGBA (width × height), sur place
export function paintSticker(data, width, height, x0, y0, w, h) {
  const S = stickerImg();
  x0 = Math.max(0, Math.round(x0)); y0 = Math.max(0, Math.round(y0));
  const x1 = Math.min(width, Math.round(x0 + w)), y1 = Math.min(height, Math.round(y0 + h));
  const rw = x1 - x0, rh = y1 - y0;
  if (rw < 2 || rh < 2) return;
  // l'autocollant garde ses proportions, centré ; le reste du rectangle est vert
  const k = Math.min(rw / S.width, rh / S.height);
  const sw = S.width * k, sh = S.height * k, ox = x0 + (rw - sw) / 2, oy = y0 + (rh - sh) / 2;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const o = (y * width + x) * 4;
      const sx = (x + 0.5 - ox) / k, sy = (y + 0.5 - oy) / k;
      if (sx >= 0 && sy >= 0 && sx < S.width && sy < S.height) {
        const so = ((sy | 0) * S.width + (sx | 0)) * 4;
        data[o] = S.data[so]; data[o + 1] = S.data[so + 1]; data[o + 2] = S.data[so + 2];
      } else { data[o] = GREEN[0]; data[o + 1] = GREEN[1]; data[o + 2] = GREEN[2]; }
      data[o + 3] = 255;
    }
  }
}

// p : photo (uri, width, height) ; r : rectangle en proportions de l'image (0 à 1).
// Renvoie la nouvelle photo { uri: data:image/jpeg…, data, width, height }
export async function hidePlate(p, r) {
  const big = Math.max(p.width || 0, p.height || 0);
  const ctx = ImageManipulator.manipulate(p.uri);
  if (!big || big > MAX_SIDE) ctx.resize((p.width || 0) >= (p.height || 0) ? { width: MAX_SIDE } : { height: MAX_SIDE });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
  const dec = jpeg.decode(b64bytes(out.base64), { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 256 });
  paintSticker(dec.data, dec.width, dec.height, r.x * dec.width, r.y * dec.height, r.w * dec.width, r.h * dec.height);
  // jpeg-js termine par Buffer.from(…), absent sur le téléphone (Hermes) : petit remplaçant le temps de l'encodage
  const hadBuffer = typeof global.Buffer !== 'undefined';
  if (!hadBuffer) global.Buffer = { from: (a) => Uint8Array.from(a) };
  let enc;
  try { enc = jpeg.encode({ data: dec.data, width: dec.width, height: dec.height }, 80); }
  finally { if (!hadBuffer) delete global.Buffer; }
  const uri = 'data:image/jpeg;base64,' + bytesB64(enc.data);
  return { uri, data: uri, width: dec.width, height: dec.height };
}
