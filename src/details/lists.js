// Listes communes (formulaire de dépôt et filtres) : couleur et marques de la mode, beauté et équipement
export const COLORS = ['Noir', 'Blanc', 'Gris', 'Beige', 'Marron', 'Bleu', 'Vert', 'Rouge', 'Jaune', 'Autre'];
export const MODE_BRANDS = ['Zara', 'H&M', 'Nike', 'Adidas', 'Puma', 'Autre'];
export const BEAUTY_BRANDS = ["L'Oréal", 'Nivea', 'Dove', 'Garnier', 'Autre'];
export const EQUIP_BRANDS = ['Bosch', 'Makita', 'DeWalt', 'Stanley', 'Total', 'Autre'];

const AR = { Noir: 'أسود', Blanc: 'أبيض', Gris: 'رمادي', Beige: 'بيج', Marron: 'بني', Bleu: 'أزرق', Vert: 'أخضر', Rouge: 'أحمر', Jaune: 'أصفر', Autre: 'أخرى' };
// Options de choix (v = valeur enregistrée dans l'annonce)
export const listOpts = (list) => list.map((v) => ({ v, fr: v === 'Autre' ? 'Autre' : v, ar: AR[v] || v }));
