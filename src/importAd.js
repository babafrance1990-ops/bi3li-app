// Importer une annonce (texte collé ou capture d'écran) : l'IA remplit le formulaire de dépôt, comme sur le site.
import { CATEGORIES } from './categories';
import { newDraft } from './draft';
import { SUB_KEY, subsOf } from './subcategories';

// Catalogue envoyé à l'IA (mêmes identifiants que le site)
export const IMPORT_SCHEMA = CATEGORIES.filter((c) => c.id !== 'covoit')
  .map((c) => c.id + ' (' + c.fr + ') : ' + (subsOf(c.id).map((x) => x.id).join(', ') || '—'))
  .join('\n') + '\nimmo : préciser deal = sale (vente) ou rent (location)';

// Brouillon de dépôt rempli à partir de la réponse de l'IA (base = dernier brouillon, pour garder ville et contacts)
export function draftFromImport(base, it, raw) {
  const cat = it && CATEGORIES.some((c) => c.id === it.cat && c.id !== 'covoit') ? it.cat : '';
  const sub = cat && subsOf(cat).some((x) => x.id === it.type) ? it.type : '';
  const d = newDraft({ city: base.city, hood: base.hood, wa: base.wa, call: base.call, msg: base.msg });
  d.cat = cat;
  d.sub = sub;
  d.title = it?.title || raw?.title || '';
  d.desc = it?.desc || raw?.desc || '';
  d.price = it?.price ? String(it.price) : '';
  d.city = it?.city || d.city;
  d.hood = it?.hood || '';
  if (cat === 'immo' && (it?.deal === 'sale' || it?.deal === 'rent')) d.deal = it.deal;
  if (sub && SUB_KEY[cat]) d[SUB_KEY[cat]] = sub;
  return d;
}
