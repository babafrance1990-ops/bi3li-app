// 10 grandes catégories affichées (au lieu de 16). Les annonces gardent leur catégorie d'origine
// (ad.cat = 'phone', 'menager'…) : rien à convertir sur le serveur. Une grande catégorie regroupe
// une ou plusieurs catégories d'origine. Même liste sur le site (GROUPS dans public/index.html)
// et sur le serveur (CAT_GROUPS dans src/api.js).
import Briefcase from 'lucide-react-native/icons/briefcase';
import Car from 'lucide-react-native/icons/car';
import BrickWall from 'lucide-react-native/icons/brick-wall';
import House from 'lucide-react-native/icons/house';
import Package from 'lucide-react-native/icons/package';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Shirt from 'lucide-react-native/icons/shirt';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Sofa from 'lucide-react-native/icons/sofa';
import Wheat from 'lucide-react-native/icons/wheat';
import { CATEGORIES } from './categories';

export const GROUPS = [
  { id: 'auto', cats: ['auto'], I: Car, fr: 'Véhicules', ar: 'مركبات', c: '#9A3412' },
  { id: 'immo', cats: ['immo'], I: House, fr: 'Immobilier', ar: 'عقارات', c: '#0B6B3A' },
  { id: 'tech', cats: ['phone', 'multi'], I: Smartphone, fr: 'Téléphones & électronique', ar: 'هواتف وإلكترونيات', c: '#5B4BA8' },
  { id: 'home', cats: ['menager', 'maison'], I: Sofa, fr: 'Maison & électroménager', ar: 'أثاث وأجهزة منزلية', c: '#C2410C' },
  { id: 'style', cats: ['mode', 'beaute'], I: Shirt, fr: 'Mode & beauté', ar: 'موضة وجمال', c: '#8E3B76' },
  { id: 'anim', cats: ['anim'], I: PawPrint, fr: 'Animaux', ar: 'مواشي', c: '#8A5A12' },
  { id: 'alim', cats: ['alim'], I: Wheat, fr: 'Alimentation', ar: 'مواد غذائية', c: '#65A30D' },
  { id: 'equip', cats: ['equip'], I: BrickWall, fr: 'Matériaux & équipements', ar: 'معدات ومواد', c: '#B45309' },
  { id: 'pro', cats: ['serv', 'job', 'covoit'], I: Briefcase, fr: 'Services & emploi', ar: 'خدمات ووظائف', c: '#2F6F4E' },
  { id: 'other', cats: ['fam', 'autre'], I: Package, fr: 'Enfants & autres', ar: 'أطفال وأخرى', c: '#56625A' },
];

const BY_ID = Object.fromEntries(GROUPS.map((g) => [g.id, g]));
export const groupById = (id) => BY_ID[id];
// Grande catégorie d'une catégorie d'origine
export const groupOf = (cat) => GROUPS.find((g) => g.cats.includes(cat)) || null;
// La sélection (grande catégorie ou catégorie d'origine) contient-elle cette annonce ?
export function inCat(adCat, sel) {
  if (!sel) return true;
  const g = BY_ID[sel];
  return g ? g.cats.includes(adCat) : adCat === sel;
}
// Nom à afficher pour une sélection (grande catégorie ou catégorie d'origine)
export function selName(sel, lang) {
  const g = BY_ID[sel];
  if (g && (g.cats.length > 1 || g.cats[0] !== sel)) return g[lang];
  const c = CATEGORIES.find((x) => x.id === sel);
  return c ? c[lang] : '';
}
// Catégorie d'origine unique d'une sélection (pour les filtres détaillés), sinon null
export const singleCat = (sel) => { const g = BY_ID[sel]; return g ? (g.cats.length === 1 ? g.cats[0] : null) : sel || null; };
