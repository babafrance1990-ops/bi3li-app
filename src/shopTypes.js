// Types de boutique (Bi3li). Même liste que sur le site et sur le serveur (SHOP_TYPES dans Souki).
// badge : texte du badge après vérification facultative ; null = pas de badge (particulier).
// Ordre d'affichage : بورصة, وكالة عقارية, متجر تجاري, puis les autres
export const SHOP_TYPES = [
  { v: 'bourse', fr: 'Concessionnaire auto', ar: 'بورصة', badge: { fr: 'Concession vérifiée', ar: 'بورصة موثّقة' } },
  { v: 'agency', fr: 'Agence immobilière', ar: 'وكالة عقارية', badge: { fr: 'Agence vérifiée', ar: 'وكالة موثّقة' } },
  { v: 'shop', fr: 'Magasin', ar: 'متجر تجاري', badge: { fr: 'Magasin vérifié', ar: 'متجر موثّق' } },
  { v: 'trader', fr: 'Commerçant', ar: 'تاجر', badge: { fr: 'Commerçant vérifié', ar: 'تاجر موثّق' } },
  { v: 'traderf', fr: 'Commerçante', ar: 'تاجرة', badge: { fr: 'Commerçante vérifiée', ar: 'تاجرة موثّقة' } },
  { v: 'phone', fr: 'Boutique de téléphones', ar: 'متجر هواتف', badge: { fr: 'Boutique vérifiée', ar: 'متجر موثّق' } },
  { v: 'appliance', fr: 'Électroménager', ar: 'متجر أجهزة منزلية', badge: { fr: 'Boutique vérifiée', ar: 'متجر موثّق' } },
  { v: 'food', fr: 'Alimentation', ar: 'متجر مواد غذائية', badge: { fr: 'Boutique vérifiée', ar: 'متجر موثّق' } },
  { v: 'fashion', fr: 'Mode', ar: 'متجر ملابس وموضة', badge: { fr: 'Boutique vérifiée', ar: 'متجر موثّق' } },
  { v: 'furniture', fr: 'Meubles et maison', ar: 'متجر أثاث منزلي', badge: { fr: 'Boutique vérifiée', ar: 'متجر موثّق' } },
  { v: 'services', fr: 'Services et artisans', ar: 'خدمات وحرفيون', badge: { fr: 'Boutique vérifiée', ar: 'متجر موثّق' } },
  { v: 'particulier', fr: 'Particulier', ar: 'فرد', badge: null },
];

// Type d'une boutique, y compris les anciennes boutiques qui ont seulement le drapeau « agence »
export const typeOf = (shop) => (shop && (shop.type || (shop.agency ? 'agency' : 'shop'))) || 'shop';

export const typeInfo = (v) => SHOP_TYPES.find((x) => x.v === v) || SHOP_TYPES[0];

// Photos des types (planche Gemini, 256 px WebP). Si une photo manque, on affiche l'icône.
export const TYPE_PHOTO = {
  bourse: require('../assets/types/bourse.webp'),
  agency: require('../assets/types/agency.webp'),
  shop: require('../assets/types/shop.webp'),
  trader: require('../assets/types/trader.webp'),
  traderf: require('../assets/types/trader.webp'), // pas encore de photo dédiée : même photo que « Commerçant »
  particulier: require('../assets/types/particulier.webp'),
  phone: require('../assets/types/phone.webp'),
  appliance: require('../assets/types/appliance.webp'),
  food: require('../assets/types/food.webp'),
  fashion: require('../assets/types/fashion.webp'),
  furniture: require('../assets/types/furniture.webp'),
  services: require('../assets/types/services.webp'),
};
