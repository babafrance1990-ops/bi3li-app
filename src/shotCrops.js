// Capture d'écran d'une annonce (Facebook, WhatsApp, TikTok) → photos du produit découpées,
// haut de la publication (nom du vendeur) et miniature. Même méthode que le site (rcCrops dans public/index.html) :
// on garde les zones « photo » (beaucoup de couleurs) et on enlève le texte et l'interface.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import jpeg from 'jpeg-js';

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

async function jpegOf(uri, ops, quality) {
  const ctx = ImageManipulator.manipulate(uri);
  ops(ctx);
  const img = await ctx.renderAsync();
  return img.saveAsync({ format: SaveFormat.JPEG, compress: quality, base64: true });
}

// Zones « photo » dans l'image décodée (W×H, RGBA) → rectangles [x0, y0, x1, y1]
function findTiles(FD, W, H) {
  const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const fp = (i, j) => { const k = (j * W + i) * 4; return [FD[k], FD[k + 1], FD[k + 2]]; };
  // petite copie (360 px de large) pour repérer les bandes
  const sc = Math.min(1, 360 / W), w = Math.max(1, Math.round(W * sc)), h = Math.max(1, Math.round(H * sc));
  const px = (i, j) => fp(Math.min(W - 1, Math.floor(i / sc)), Math.min(H - 1, Math.floor(j / sc)));
  function lineScore(get, n) {
    let tex = 0, run = 0, flat = 0, prev = get(0);
    for (let t = 1; t < n; t++) { const p = get(t), d = dist(p, prev); if (d < 6) { run++; if (run > n * 0.04) flat++; } else run = 0; if (d > 4) tex++; prev = p; }
    return { tex: tex / n, flat: flat / n };
  }
  // 1) bandes de lignes « photo »
  const rows = [];
  for (let j = 0; j < h; j++) { const s = lineScore((t) => px(t, j), w); rows.push(s.flat < 0.35 && s.tex > 0.25); }
  const gap = Math.max(3, Math.round(h * 0.012));
  let bands = [], start = -1, last = -1;
  for (let j = 0; j < h; j++) { if (rows[j]) { if (start < 0) start = j; last = j; } else if (start >= 0 && j - last > gap) { bands.push([start, last]); start = -1; } }
  if (start >= 0) bands.push([start, last]);
  const minH = Math.max(30, h * 0.06);
  bands = bands.filter((b) => b[1] - b[0] >= minH);
  if (!bands.length) return [];
  // 2) colonnes « photo » de chaque bande (plusieurs photos côte à côte)
  const boxes = [];
  bands.forEach((b) => {
    const cols = [];
    for (let i = 0; i < w; i++) { const s = lineScore((t) => px(i, b[0] + t), b[1] - b[0] + 1); cols.push(s.flat < 0.35 && s.tex > 0.25); }
    const g = Math.max(2, Math.round(w * 0.01));
    let cs = -1, cl = -1;
    for (let i2 = 0; i2 <= w; i2++) {
      const on = i2 < w && cols[i2];
      if (on) { if (cs < 0) cs = i2; cl = i2; } else if (cs >= 0 && (i2 === w || i2 - cl > g)) { if (cl - cs >= w * 0.18) boxes.push([cs, b[0], cl, b[1]]); cs = -1; }
    }
  });
  // 3) découpe de chaque boîte sur les fines lignes de séparation (grille de photos)
  function uni(get, n) { const a = get(Math.floor(n / 2)), b = Math.floor(n * 0.04), st = Math.max(1, Math.floor(n / 150)); let ok = 0, tot = 0; for (let t = b; t < n - b; t += st) { tot++; if (dist(get(t), a) < 40) ok++; } return tot > 0 && ok / tot > 0.9; }
  function cuts(n, isSep) {
    const segs = []; let s0 = 0, t = 0;
    while (t < n) {
      if (t > n * 0.12 && t < n * 0.88 && isSep(t)) { let e = t; while (e < n && isSep(e)) e++; if (e - t <= Math.max(14, n * 0.03)) { segs.push([s0, t - 1]); s0 = e; } t = e; } else t++;
    }
    segs.push([s0, n - 1]); return segs;
  }
  function splitBox(bx) {
    const X0 = Math.round(bx[0] / sc), Y0 = Math.round(bx[1] / sc), X1 = Math.min(W - 1, Math.round(bx[2] / sc)), Y1 = Math.min(H - 1, Math.round(bx[3] / sc)), out = [];
    const rs = cuts(Y1 - Y0 + 1, (t) => uni((u) => fp(X0 + u, Y0 + t), X1 - X0 + 1));
    rs.forEach((r) => {
      const a = Y0 + r[0], z = Y0 + r[1]; if (z - a < (Y1 - Y0) * 0.15) return;
      const cs = cuts(X1 - X0 + 1, (t) => uni((u) => fp(X0 + t, a + u), z - a + 1));
      cs.forEach((c) => { if (c[1] - c[0] < (X1 - X0) * 0.15) return; out.push([X0 + c[0], a, X0 + c[1], z]); });
    });
    return out.length ? out : [[X0, Y0, X1, Y1]];
  }
  let tiles = [];
  boxes.forEach((b) => { tiles = tiles.concat(splitBox(b)); });
  return tiles.filter((t) => (t[2] - t[0]) >= W * 0.18 && (t[3] - t[1]) >= Math.max(80, H * 0.05)).slice(0, 6);
}

// p : photo choisie (uri, width, height). Renvoie { img (pour l'IA), uri, W, H }
export async function prepareShot(p) {
  const big = Math.max(p.width || 0, p.height || 0);
  const r = await jpegOf(p.uri, (ctx) => { if (!big || big > 1400) ctx.resize((p.width || 0) >= (p.height || 0) ? { width: 1400 } : { height: 1400 }); }, 0.85);
  return { img: 'data:image/jpeg;base64,' + r.base64, uri: r.uri, W: r.width, H: r.height, b64: r.base64 };
}

// Photos du produit (data:image/jpeg, 900 px maximum), comme sur le site
export async function cropPhotos(shot) {
  const dec = jpeg.decode(b64bytes(shot.b64), { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 256 });
  const tiles = findTiles(dec.data, dec.width, dec.height);
  const kx = shot.W / dec.width, ky = shot.H / dec.height, out = [];
  for (const t of tiles) {
    const m = 4, x = Math.round((t[0] + m) * kx), y = Math.round((t[1] + m) * ky);
    const cw = Math.max(1, Math.round((t[2] - t[0] - 2 * m) * kx)), ch = Math.max(1, Math.round((t[3] - t[1] - 2 * m) * ky));
    const f = Math.min(1, 900 / Math.max(cw, ch));
    const r = await jpegOf(shot.uri, (ctx) => { ctx.crop({ originX: x, originY: y, width: Math.min(cw, shot.W - x), height: Math.min(ch, shot.H - y) }); if (f < 1) ctx.resize({ width: Math.round(cw * f) }); }, 0.8);
    out.push('data:image/jpeg;base64,' + r.base64);
  }
  return out;
}

// Haut de la publication (17 %) pour lire le nom du vendeur et du groupe
export async function topOfShot(shot) {
  const hh = Math.round(shot.H * 0.17), f = Math.min(2, 1100 / shot.W);
  const r = await jpegOf(shot.uri, (ctx) => { ctx.crop({ originX: 0, originY: 0, width: shot.W, height: hh }); ctx.resize({ width: Math.round(shot.W * f) }); }, 0.85);
  return 'data:image/jpeg;base64,' + r.base64;
}

// Miniature de la capture (112 px)
export async function thumbOfShot(shot) {
  const r = await jpegOf(shot.uri, (ctx) => { ctx.resize(shot.W >= shot.H ? { width: 112 } : { height: 112 }); }, 0.7);
  return 'data:image/jpeg;base64,' + r.base64;
}

// Nom du vendeur à partir des lignes lues en haut de la publication : 1re ligne = groupe, 2e ligne = personne (sans l'heure)
function rcClean(x) {
  return String(x || '').replace(/[·•|‏‎,،]/g, ' ').replace(/\d{1,2}[:h]\d{2}/g, ' ').replace(/(^|\s)(à|at|في|le)(?=\s|$)/gi, ' ')
    .replace(/(^|\s)\d+\s*(h|hr|hrs|min|mn|j|d|s|sem|w|m|y|an|ans)(?=\s|$)/gi, ' ')
    .replace(/(منذ\s*)?\d+\s*(ساعة|ساعات|دقيقة|دقائق|يوم|أيام|أسبوع|د|س)(?=\s|$)/g, ' ')
    .replace(/(^|\s)(h|min|hier|yesterday|أمس|suivre|follow|متابعة|sponsoris[ée]|admin|مشرف)(?=\s|$)/gi, ' ')
    .replace(/(^|\s)\d+(?=\s|$)/g, ' ').replace(/^[^\w؀-ۿ]+|[^\w؀-ۿ]+$/g, '').replace(/\s+/g, ' ').trim();
}
export function nameFromLines(lines) {
  const all = (lines || []).map((x) => String(x || '').trim()).filter(Boolean);
  if (all.some((x) => /\+?222\s*\d|^\W*</.test(x))) return {};
  const L = all.filter((x) => {
    if (/^\W*\d{1,2}[:h]\d{2}\b/.test(x) && (x.match(/[A-Za-z؀-ۿ]/g) || []).length < 3) return false;
    if (/^(compte professionnel|business account|حساب تجاري|en ligne|online|متصل)$/i.test(x)) return false;
    return true;
  });
  if (!L.length) return {};
  const c1 = rcClean(L[0]), c2 = L[1] ? rcClean(L[1]) : '';
  if (c2 && c2 !== c1 && (c2.match(/[A-Za-z؀-ۿ]/g) || []).length >= 2) return { group: c1, seller: c2.slice(0, 30) };
  return { seller: c1.slice(0, 30) };
}
