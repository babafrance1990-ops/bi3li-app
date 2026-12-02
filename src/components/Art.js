// Dessin d'une catégorie, d'une sous-catégorie ou d'un type de bien immobilier.
// Style plat (Fluent) dans un carré arrondi coloré ; l'ancien dessin sert seulement si aucun dessin Fluent n'existe.
import { SvgXml } from 'react-native-svg';
import { ART } from '../artwork';
import { FLUENT } from '../fluentArt';
import { KIND_ART, KIND_BG } from '../kindArt';

const tile = (body, bg, size) => (
  <SvgXml width={size} height={size}
    xml={`<svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" rx="16" fill="${bg}"/><g transform="translate(12 12) scale(1.25)">${body}</g></svg>`} />
);

export function KindArt({ kind, size = 52 }) {
  if (FLUENT.kinds[kind]) return tile(FLUENT.kinds[kind], ART.bg.immo || KIND_BG, size);
  const inner = KIND_ART[kind];
  if (!inner) return null;
  return <SvgXml xml={`<svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" fill="${KIND_BG}"/>${inner}</svg>`} width={size} height={size} />;
}

export function CatArt({ cat, size = 56 }) {
  if (FLUENT.cats[cat]) return tile(FLUENT.cats[cat], ART.bg[cat] || '#ECEEEC', size);
  const inner = ART.cats[cat];
  if (!inner) return null;
  return <SvgXml xml={`<svg viewBox="0 0 64 64" width="${size}" height="${size}">${inner}</svg>`} width={size} height={size} />;
}

export function SubArt({ cat, sub, size = 56 }) {
  const bg = ART.bg[cat] || '#ECEEEC';
  const f = FLUENT.subs[cat]?.[sub];
  if (f) return tile(f, bg, size);
  const inner = ART.subs[cat]?.[sub];
  if (!inner) return null;
  return <SvgXml xml={`<svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" fill="${bg}"/>${inner}</svg>`} width={size} height={size} />;
}
