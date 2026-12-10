// Lecture d'une capture d'annonce (Facebook, WhatsApp, TikTok) pour « النشر لرقم بائع » :
// photos du produit découpées, texte lu par l'IA, titre et description tirés du texte du vendeur
// SANS le changer ni le traduire (hassaniya gardé), numéro et nom du vendeur si on les trouve.
import { api } from './api';
import { CATEGORIES } from './categories';
import { SUB_KEY, subsOf } from './subcategories';
import { cropPhotos, nameFromLines, prepareShot, topOfShot } from './shotCrops';

export const SCHEMA = CATEGORIES.filter((c) => c.id !== 'covoit').map((c) => c.id + ' (' + c.fr + ') : ' + (subsOf(c.id).map((x) => x.id).join(', ') || '—')).join('\n') + '\nimmo : préciser deal = sale (vente) ou rent (location)';

export const phoneFrom = (txt) => {
  const m = String(txt || '').replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).match(/(?:\+?222[\s.-]*)?([234]\d)[\s.-]?(\d{2})[\s.-]?(\d{2})[\s.-]?(\d{2})\b/);
  return m ? m[1] + m[2] + m[3] + m[4] : '';
};
// Titre = 1re vraie ligne du vendeur ; description = tout son texte (sans le numéro), tels quels
export const rawOf = (tx) => {
  const clean = String(tx || '').replace(/(\+?222)?[\s.]*[234]\d([\s.-]?\d{2}){3}/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const first = (clean.split(/\n/).map((x) => x.trim()).filter((x) => x.replace(/[^\w؀-ۿ]/g, '').length > 2)[0] || '');
  return { title: first.length > 70 ? first.slice(0, 70).replace(/\s+\S*$/, '') : first, desc: clean.slice(0, 1000) };
};
export function toItem(it, desc) {
  const cat = it && CATEGORIES.some((c) => c.id === it.cat && c.id !== 'covoit') ? it.cat : '';
  const sub = cat && subsOf(cat).some((x) => x.id === it.type) ? it.type : '';
  return { cat, title: it?.title || '', desc: desc || it?.desc || '', price: it?.price || 0, city: it?.city || '', hood: it?.hood || '', ...(sub && SUB_KEY[cat] ? { [SUB_KEY[cat]]: sub } : {}) };
}

// p : photo choisie. Renvoie { item, photos (adresses /api/media déjà envoyées), phone, seller } ou { limit } / { empty }
export async function readAdShot(p, lang) {
  const shot = await prepareShot(p);
  const read = api.aiRead({ img: shot.img, lang: lang === 'ar' ? 'ar' : 'fr', schema: SCHEMA });
  const who = topOfShot(shot).then((img) => api.aiWho({ img })).then((d) => nameFromLines(d.lines)).catch(() => ({}));
  let crops = [];
  try { crops = await cropPhotos(shot); } catch { crops = []; }
  const ups = Promise.all(crops.map((c) => api.uploadMedia(c).then((r) => r.url).catch(() => null)));
  const r = await read;
  if (r.limit) return { limit: true };
  const it = (r.items || [])[0];
  const tx = String(r.text || '').trim();
  const photos = (await ups).filter(Boolean);
  if (!it && !tx && !photos.length) return { empty: true };
  const raw = rawOf(tx);
  const item = toItem(it, raw.desc || tx);
  if (raw.title) item.title = raw.title; // texte du vendeur, jamais celui réécrit par l'IA
  let phone = String(it?.phone || '').replace(/\D/g, '').slice(-8);
  if (!/^[234]\d{7}$/.test(phone)) phone = phoneFrom(tx);
  const w = await who;
  const seller = (w && w.seller) || String(it?.seller || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  return { item, photos, phone, seller };
}
