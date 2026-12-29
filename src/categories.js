import Baby from 'lucide-react-native/icons/baby';
import BrickWall from 'lucide-react-native/icons/brick-wall';
import Briefcase from 'lucide-react-native/icons/briefcase';
import Bus from 'lucide-react-native/icons/bus';
import Car from 'lucide-react-native/icons/car';
import House from 'lucide-react-native/icons/house';
import Laptop from 'lucide-react-native/icons/laptop';
import Package from 'lucide-react-native/icons/package';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Refrigerator from 'lucide-react-native/icons/refrigerator';
import Shirt from 'lucide-react-native/icons/shirt';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Sofa from 'lucide-react-native/icons/sofa';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Wheat from 'lucide-react-native/icons/wheat';
import Wrench from 'lucide-react-native/icons/wrench';
// Catégories Bi3li — mêmes identifiants et couleurs que le site (CATS dans public/index.html)
// I = icône Lucide de la catégorie ; icon = emoji gardé pour les textes partagés
export const CATEGORIES = [
  { I: Car, id: 'auto', fr: 'Véhicules', ar: 'مركبات', c: '#9A3412', icon: '🚗' },
  { I: House, id: 'immo', fr: 'Immobilier', ar: 'عقارات', c: '#0B6B3A', icon: '🏠' },
  { I: Smartphone, id: 'phone', fr: 'Téléphones', ar: 'هواتف', c: '#5B4BA8', icon: '📱' },
  { I: Refrigerator, id: 'menager', fr: 'Électroménager', ar: 'أجهزة منزلية', c: '#C2410C', icon: '🧊' },
  { I: Laptop, id: 'multi', fr: 'Électronique', ar: 'إلكترونيات', c: '#2563A8', icon: '💻' },
  { I: PawPrint, id: 'anim', fr: 'Animaux', ar: 'مواشي', c: '#8A5A12', icon: '🐐' },
  { I: Sofa, id: 'maison', fr: 'Meubles & maison', ar: 'أثاث ومنزل', c: '#B7791F', icon: '🛋️' },
  { I: BrickWall, id: 'equip', fr: 'Matériaux & équipements', ar: 'معدات ومواد', c: '#B45309', icon: '🧱' },
  { I: Wheat, id: 'alim', fr: 'Alimentation', ar: 'مواد غذائية', c: '#65A30D', icon: '🍚' },
  { I: Shirt, id: 'mode', fr: 'Mode', ar: 'ملابس وموضة', c: '#8E3B76', icon: '👗' },
  { I: Wrench, id: 'serv', fr: 'Services', ar: 'خدمات', c: '#2F6F4E', icon: '🛠️' },
  { I: Sparkles, id: 'beaute', fr: 'Beauté & santé', ar: 'صحة وجمال', c: '#C2185B', icon: '💄' },
  { I: Baby, id: 'fam', fr: 'Bébé & enfants', ar: 'الأطفال والرضّع', c: '#B4235A', icon: '🍼' },
  { I: Briefcase, id: 'job', fr: 'Emploi', ar: 'وظائف', c: '#3D5A80', icon: '💼' },
  { I: Bus, id: 'covoit', fr: 'Transport entre villes', ar: 'نقل بين المدن', c: '#0E7490', icon: '🚐' },
  { I: Package, id: 'autre', fr: 'Autres', ar: 'أخرى', c: '#56625A', icon: '📦' },
];

export const catById = (id) => CATEGORIES.find((c) => c.id === id);
