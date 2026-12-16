// Photo d'annonce → catégorie, type, marque et modèle proposés.
// Garde-fous : seules les valeurs de nos listes sont acceptées, et rien n'est appliqué sans l'accord de l'utilisateur.
import { api } from './api';
import { CAR_BRANDS, MODELS } from './details/vehicles';
import { PHONE_MODELS } from './details/electronics';

const PHONE_BRANDS = ['Samsung', 'Apple', 'Tecno', 'Infinix', 'Itel', 'Xiaomi', 'Huawei', 'Oppo'];
const AUTO_TYPES = ['car', 'moto', 'bus', 'truck', 'bike'];
const PHONE_TYPES = ['smart', 'basic'];
const MULTI_TYPES = ['laptop', 'tv', 'console'];

const same = (list, v) => list.find((x) => x.toLowerCase() === String(v || '').trim().toLowerCase()) || '';
const modelOf = (list, v) => same(list || [], v);

// Renvoie { cat, sub, brand, model } ou null si la reconnaissance n'est pas assez sûre
export async function suggestFromPhoto(img) {
  let r;
  try { r = await api.aiPhoto(img); } catch (e) { return null; }
  if (!r || !r.cat || (r.conf || 0) < 0.6) return null;
  if (r.cat === 'auto') {
    const sub = same(AUTO_TYPES, r.type);
    if (!sub) return null;
    const brand = same(CAR_BRANDS.filter((b) => b !== 'Autre'), r.brand);
    return { cat: 'auto', sub, brand, model: brand ? modelOf(MODELS[brand], r.model) : '' };
  }
  if (r.cat === 'phone') {
    const sub = same(PHONE_TYPES, r.type);
    if (!sub) return null;
    const brand = same(PHONE_BRANDS, r.brand);
    return { cat: 'phone', sub, brand, model: brand ? modelOf(PHONE_MODELS[brand], r.model) : '' };
  }
  if (r.cat === 'multi') {
    const sub = same(MULTI_TYPES, r.type);
    return sub ? { cat: 'multi', sub, brand: '', model: '' } : null;
  }
  return null;
}
