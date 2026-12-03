// Liste d'annonces d'où l'on vient (accueil, recherche, favoris…), pour passer à l'annonce suivante
// ou précédente en glissant sur la fiche, comme sur Leboncoin.
import { adCache } from './api';

let list = [];
export function setAdList(ads) {
  list = (ads || []).filter((a) => a && a.id && !a.unavailable);
  list.forEach((a) => adCache.set(a.id, a));
}
export function adNeighbors(id) {
  const i = list.findIndex((a) => a.id === id);
  if (i < 0) return { prev: null, next: null, pos: 0, total: 0 };
  return { prev: list[i - 1] || null, next: list[i + 1] || null, pos: i + 1, total: list.length };
}
// Pages de la fiche : la liste d'origine si l'annonce y est, sinon l'annonce seule
export function adListAround(id) {
  return list.some((a) => a.id === id) ? list : [{ id }];
}
