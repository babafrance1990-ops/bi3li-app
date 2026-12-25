// Dessin d'une catégorie, d'une sous-catégorie ou d'un type de bien immobilier.
// Style plat (Fluent) dans un carré arrondi coloré ; l'ancien dessin sert seulement si aucun dessin Fluent n'existe.
import { SvgXml } from 'react-native-svg';
import { Image } from 'expo-image';
import { PHOTO_CATS, PHOTO_GROUPS, PHOTO_KINDS, PHOTO_SUBS } from '../catPhotos';
// Dessins chargés à la première utilisation, pas à l'ouverture de l'appli
const lazyArt = () => require('../artwork').ART;
const lazyFluent = () => require('../fluentArt').FLUENT;
import { KIND_ART, KIND_BG } from '../kindArt';

const tile = (body, bg, size) => (
  <SvgXml width={size} height={size}
    xml={`<svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" rx="16" fill="${bg}"/><g transform="translate(12 12) scale(1.25)">${body}</g></svg>`} />
);

// Photo réaliste dans un carré arrondi (même taille que les dessins)
const photo = (src, size, round) => (
  <Image source={src} style={{ width: size, height: size, borderRadius: round ? size / 2 : size * 0.22 }} contentFit="cover" transition={0} />
);

// Grande catégorie (auto, immo, tech, home…) : photo, sinon dessin de sa 1re catégorie
export function GroupArt({ group, cat, size = 56, round }) {
  if (PHOTO_GROUPS[group]) return photo(PHOTO_GROUPS[group], size, round);
  return <CatArt cat={cat} size={size} />;
}

export function KindArt({ kind, size = 52 }) {
  if (PHOTO_KINDS[kind]) return photo(PHOTO_KINDS[kind], size);
  if (lazyFluent().kinds[kind]) return tile(lazyFluent().kinds[kind], lazyArt().bg.immo || KIND_BG, size);
  const inner = KIND_ART[kind];
  if (!inner) return null;
  return <SvgXml xml={`<svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" fill="${KIND_BG}"/>${inner}</svg>`} width={size} height={size} />;
}

export function CatArt({ cat, size = 56 }) {
  if (PHOTO_CATS[cat]) return photo(PHOTO_CATS[cat], size);
  if (lazyFluent().cats[cat]) return tile(lazyFluent().cats[cat], lazyArt().bg[cat] || '#ECEEEC', size);
  const inner = lazyArt().cats[cat];
  if (!inner) return null;
  return <SvgXml xml={`<svg viewBox="0 0 64 64" width="${size}" height="${size}">${inner}</svg>`} width={size} height={size} />;
}

export function SubArt({ cat, sub, size = 56 }) {
  if (PHOTO_SUBS[cat]?.[sub]) return photo(PHOTO_SUBS[cat][sub], size);
  const bg = lazyArt().bg[cat] || '#ECEEEC';
  const f = lazyFluent().subs[cat]?.[sub];
  if (f) return tile(f, bg, size);
  const inner = lazyArt().subs[cat]?.[sub];
  if (!inner) return null;
  return <SvgXml xml={`<svg viewBox="0 0 64 64" width="${size}" height="${size}"><rect width="64" height="64" fill="${bg}"/>${inner}</svg>`} width={size} height={size} />;
}
