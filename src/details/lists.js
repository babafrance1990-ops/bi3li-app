// Listes communes (formulaire de dépôt et filtres) : couleur et marques de la mode, beauté et équipement
export const COLORS = ['Noir', 'Blanc', 'Gris', 'Beige', 'Marron', 'Bleu', 'Vert', 'Rouge', 'Jaune', 'Autre'];
export const MODE_BRANDS = ['Zara', 'H&M', 'Nike', 'Adidas', 'Puma', 'Autre'];
export const BEAUTY_BRANDS = ["L'Oréal", 'Nivea', 'Dove', 'Garnier', 'Autre'];
// Marques les plus connues selon le produit (vêtements, chaussures, sacs, montres, lunettes)
const CLOTH_F = ['Zara', 'H&M', 'Mango', 'Shein', 'Nike', 'Adidas', 'Puma', 'Autre'];
const CLOTH_M = ['Zara', 'H&M', 'Nike', 'Adidas', 'Puma', 'Lacoste', 'Tommy Hilfiger', "Levi's", 'Autre'];
const MODE_BY_SUB = {
  clothesF: CLOTH_F, clothesM: CLOTH_M,
  shoesF: ['Nike', 'Adidas', 'Puma', 'New Balance', 'Converse', 'Skechers', 'Autre'],
  shoesM: ['Nike', 'Adidas', 'Puma', 'New Balance', 'Converse', 'Timberland', 'Clarks', 'Autre'],
  bags: ['Michael Kors', 'Guess', 'Coach', 'Samsonite', 'Autre'],
  watches: ['Casio', 'Seiko', 'Citizen', 'Fossil', 'Rolex', 'Autre'],
  glasses: ['Ray-Ban', 'Oakley', 'Gucci', 'Autre'],
};
export const modeBrands = (sb) => MODE_BY_SUB[sb] || MODE_BRANDS;
// Parfums : marques connues, y compris les parfums orientaux très demandés
// Parfums : marques françaises d'abord, puis européennes connues. Les autres marques s'écrivent via « Autre ».
export const PERFUME_BRANDS = ['Dior', 'Chanel', 'Guerlain', 'Yves Saint Laurent', 'Lancôme', 'Hermès', 'Givenchy', 'Jean Paul Gaultier',
  'Versace', 'Gucci', 'Armani', 'Dolce & Gabbana', 'Prada', 'Hugo Boss', 'Burberry', 'Davidoff', 'Montblanc', 'Paco Rabanne', 'Autre'];
export const beautyBrands = (sb) => (sb === 'parfum' ? PERFUME_BRANDS : BEAUTY_BRANDS);
export const EQUIP_BRANDS = ['Bosch', 'Makita', 'DeWalt', 'Stanley', 'Total', 'Autre'];

const AR = { Noir: 'أسود', Blanc: 'أبيض', Gris: 'رمادي', Beige: 'بيج', Marron: 'بني', Bleu: 'أزرق', Vert: 'أخضر', Rouge: 'أحمر', Jaune: 'أصفر', Autre: 'أخرى' };
// Options de choix (v = valeur enregistrée dans l'annonce)
export const listOpts = (list) => list.map((v) => ({ v, fr: v === 'Autre' ? 'Autre' : v, ar: AR[v] || v }));
