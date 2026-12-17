// Détails de l'annonce affichés sur la fiche (marque, année, kilométrage, pièces, surface…),
// à partir des mêmes définitions de champs que le formulaire de dépôt.
import { adToDraft } from './components/AdForm';
import { detailFields, detailTitle } from './details';

const LTR = (s) => '⁦' + s + '⁩'; // nombres et unités toujours lus de gauche à droite
const num = (v) => Number(v).toLocaleString('fr-FR').replace(/[  ]/g, ' ');

export function adDetailRows(ad, lang) {
  const ar = lang === 'ar';
  let d;
  try { d = adToDraft(ad); } catch { return null; }
  const fields = detailFields(d);
  const rows = [];
  fields.forEach((f) => {
    if (!f || f.type === 'note' || !f.label) return;
    const v = d[f.k];
    if (v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && !v.length)) return;
    if (f.type === 'counters' && !(Number(v) > 0)) return; // compteur à 0 = inconnu : pas affiché
    const label = Array.isArray(f.label) ? f.label[ar ? 1 : 0] : String(f.label);
    let val;
    const opt = (x) => (f.opts || []).find((o) => String(o.v) === String(x));
    if (f.type === 'check') val = ar ? 'نعم' : 'Oui';
    else if (f.type === 'checks') val = v.map((x) => { const o = opt(x); return o ? (ar ? o.ar : o.fr) : x; }).join('، ');
    else if (f.type === 'chips') { const o = opt(v); val = o ? (ar ? o.ar : o.fr) : String(v); }
    else if (/km$/.test(f.k)) val = LTR(num(v) + ' km');
    else if (f.type === 'num' && String(v).length > 4) val = LTR(num(v));
    else if (f.type === 'num' || f.type === 'date' || f.type === 'time' || f.numeric) val = LTR(String(v));
    else val = String(v);
    if (val) rows.push({ k: f.k, label: label.replace(/\s*\((km|tonnes)\)$/, ''), val });
  });
  if (!rows.length) return null;
  return { title: detailTitle(d, ar), rows };
}

// Critères clés affichés en cases sous le prix (comme Leboncoin) : au plus 4
const KEY_ORDER = ['year', 'vyear', 'km', 'vkm', 'fuel', 'vfuel', 'gear', 'surface', 'rooms', 'baths', 'pbrand', 'mbrand', 'pstorage', 'mstorage', 'pram', 'mram', 'pcond', 'mcond', 'cond', 'vcond'];
export function adKeyFacts(det) {
  if (!det) return [];
  const by = Object.fromEntries(det.rows.map((r) => [r.k, r]));
  return KEY_ORDER.filter((k) => by[k]).slice(0, 4).map((k) => by[k]);
}

// « il y a 2 heures » / « منذ ساعتين »
export function timeAgo(t, lang) {
  const ar = lang === 'ar';
  const m = Math.max(1, Math.round((Date.now() - t) / 60000));
  if (m < 60) return ar ? 'منذ ' + m + ' دقيقة' : 'il y a ' + m + ' min';
  const h = Math.round(m / 60);
  if (h < 24) return ar ? (h === 1 ? 'منذ ساعة' : h === 2 ? 'منذ ساعتين' : 'منذ ' + h + ' ساعات') : 'il y a ' + h + ' h';
  const d = Math.round(h / 24);
  if (d === 1) return ar ? 'أمس' : 'hier';
  if (d < 30) return ar ? (d === 2 ? 'منذ يومين' : 'منذ ' + d + ' أيام') : 'il y a ' + d + ' jours';
  return new Date(t).toLocaleDateString(ar ? 'ar' : 'fr-FR');
}
