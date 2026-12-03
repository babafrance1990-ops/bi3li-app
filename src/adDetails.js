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
