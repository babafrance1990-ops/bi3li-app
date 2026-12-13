// Infos utiles qui manquent à une annonce. Rien n'est obligatoire au dépôt : le vendeur peut compléter plus tard
// pour vendre plus vite. Retourne la liste des infos manquantes (libellés fr / ar).
const has = (v) => v !== undefined && v !== null && String(v).trim() !== '' && v !== 0 && v !== false;

export function missingInfo(ad) {
  const out = [];
  if ((ad.photos || []).length < 3) out.push({ k: 'photos', fr: 'photos (3 minimum)', ar: 'صور (3 على الأقل)' });
  if (!has(ad.desc)) out.push({ k: 'desc', fr: 'description', ar: 'وصف' });
  if (ad.cat === 'auto' && ad.vkind === 'car') {
    const v = ad.car || ad.veh || {};
    if (!has(v.brand)) out.push({ k: 'brand', fr: 'marque', ar: 'الماركة' });
    if (!has(v.year)) out.push({ k: 'year', fr: 'année', ar: 'السنة' });
    if (!has(v.fuel)) out.push({ k: 'fuel', fr: 'carburant', ar: 'الوقود' });
    if (!has(v.gear)) out.push({ k: 'gear', fr: 'boîte', ar: 'ناقل الحركة' });
    if (!has(v.km)) out.push({ k: 'km', fr: 'kilométrage', ar: 'عدد الكيلومترات' });
  }
  if (ad.cat === 'phone' || ad.cat === 'multi') {
    const d = ad.dev || ad.mm || {};
    if (!has(d.brand)) out.push({ k: 'brand', fr: 'marque', ar: 'الماركة' });
    if (!has(d.cond)) out.push({ k: 'cond', fr: 'état', ar: 'الحالة' });
  }
  if (ad.cat === 'immo') {
    const e = ad.estate || {};
    if (!has(e.rooms)) out.push({ k: 'rooms', fr: 'pièces', ar: 'الغرف' });
    if (!has(e.surface)) out.push({ k: 'surface', fr: 'surface', ar: 'المساحة' });
  }
  return out;
}
