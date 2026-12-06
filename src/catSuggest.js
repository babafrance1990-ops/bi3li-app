// Catégorie proposée à partir du titre ou de la description de l'annonce.
// 1) Mots connus (gratuit, immédiat, sans internet). 2) Sinon, l'IA du serveur (petit modèle, presque gratuit).
import { api } from './api';

const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْـ]/g, '');

// [catégorie, type, mots] — un mot suffit ; les mots courts doivent être des mots entiers
const RULES = [
  ['phone', 'smart', 'iphone ايفون آيفون samsung سامسونج سامسونغ galaxy redmi xiaomi شاومي huawei هواوي oppo tecno itel infinix smartphone سمارت'],
  ['phone', 'tab', 'ipad tablette تابلت لوحي'],
  ['phone', 'acctel', 'chargeur شاحن ecouteur ecouteurs سماعه airpods coque'],
  ['multi', 'laptop', 'laptop pc portable macbook ordinateur حاسوب لابتوب كمبيوتر hp dell lenovo'],
  ['multi', 'tv', 'tv tele television تلفاز تلفزيون شاشه'],
  ['multi', 'console', 'ps4 ps5 playstation xbox console بلايستيشن'],
  ['multi', 'solar', 'solaire panneau batterie طاقه شمسيه لوح بطاريه'],
  ['multi', 'gen', 'groupe electrogene مولد'],
  ['menager', 'fridge', 'frigo refrigerateur ثلاجه فريكو frigidaire tallaja'],
  ['menager', 'washer', 'machine a laver lave غساله'],
  ['menager', 'clim', 'clim climatiseur مكيف كليم'],
  ['menager', 'freezer', 'congelateur كونجيلاتير مجمد'],
  ['menager', 'cooker', 'gaziniere cuisiniere طباخه بوتاجاز'],
  ['menager', 'micro', 'micro-ondes microonde ميكروويف'],
  ['menager', 'fan', 'ventilateur مروحه'],
  ['maison', 'salon', 'salon صالون كنبه canape'],
  ['maison', 'ameub', 'lit armoire matelas سرير دولاب فراش matela'],
  ['maison', 'tapis', 'tapis moquette سجاد زربيه'],
  ['maison', 'cuisine', 'theiere كاس اتاي براد marmite casserole اواني'],
  ['auto', 'car', 'voiture toyota corolla hilux rav4 avensis mercedes hyundai kia sorento سياره وته كورولا هيلكس افنسيس مرسيدس'],
  ['auto', 'moto', 'moto scooter موتو دراجه ناريه'],
  ['auto', 'truck', 'camion شاحنه كاميو'],
  ['auto', 'parts', 'pneu jante moteur piece pieces كاوتشو اطار محرك قطع غيار'],
  ['immo', '', 'maison appartement villa terrain duplex chambre immeuble dar دار منزل شقه فيلا قطعه ارض ابرتماه بيت غرفه عماره'],
  ['anim', 'mouton', 'mouton belier خروف كبش نعجه'],
  ['anim', 'chevre', 'chevre ماعز عنز اغيار'],
  ['anim', 'chameau', 'chameau جمل ناقه بعير'],
  ['anim', 'vache', 'vache بقره ثور'],
  ['anim', 'volaille', 'poulet poule دجاج'],
  ['mode', 'tradF', 'melhfa ملحفه'],
  ['mode', 'tradM', 'daraa دراعه'],
  ['mode', 'watches', 'montre ساعه'],
  ['mode', 'shoesM', 'chaussure chaussures حذاء نعال'],
  ['mode', 'bags', 'sac valise حقيبه شنطه'],
  ['beaute', 'parfum', 'parfum عطر بخور encens'],
  ['beaute', 'meches', 'meche perruque خصلات باروكه'],
  ['beaute', 'henne', 'henne حناء'],
  ['alim', 'dattes', 'dattes تمر تمور'],
  ['alim', 'cereales', 'riz ارز farine دقيق'],
  ['equip', 'constr', 'ciment sable brique fer اسمنت رمل طوب حديد بريك'],
  ['equip', 'sanit', 'carrelage زليج بلاط'],
  ['fam', 'jouets', 'jouet jouets العاب لعبه'],
  ['fam', 'bebeEquip', 'poussette عربه اطفال'],
  ['serv', 'cours', 'cours professeur prof دروس استاذ'],
  ['serv', 'transport', 'demenagement ترحيل'],
  ['job', 'offer', 'recrute recrutement emploi نبحث عن موظف توظيف وظيفه'],
];
const COMPILED = RULES.map(([cat, sub, words]) => [cat, sub, words.split(/\s+/).map(norm).filter(Boolean)]);

// Cherche d'abord dans le titre, puis dans la description
export function suggestLocal(title, desc) {
  for (const txt of [title, desc]) {
    const t = ' ' + norm(txt).replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ';
    if (t.trim().length < 2) continue;
    for (const [cat, sub, words] of COMPILED) {
      if (words.some((w) => (w.length <= 4 ? t.includes(' ' + w + ' ') : t.includes(w)))) {
        if (cat === 'immo') return { cat, deal: /اكر|كراء|ايجار|location|louer/.test(t) ? 'rent' : 'sale' };
        return { cat, sub };
      }
    }
  }
  return null;
}

// Mot connu, sinon IA (une seule fois par texte)
const asked = new Map();
export async function suggestCat(title, desc) {
  const local = suggestLocal(title, desc);
  if (local) return local;
  const text = [title, desc].filter(Boolean).join(' — ').trim().slice(0, 300);
  if (text.length < 4) return null;
  if (asked.has(text)) return asked.get(text);
  let out = null;
  try { const r = await api.aiCat(text); if (r && r.cat) out = r; } catch (e) { /* pas de réseau : pas de proposition */ }
  asked.set(text, out);
  return out;
}
