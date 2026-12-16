import { brandOpts } from './brandsAr';
// Détails des véhicules au dépôt, comme sur le site.
// Voiture → champs « car » de l'annonce ; autres types → champs « veh ». Noms des champs identiques au site.

export const CAR_BRANDS = ['Toyota', 'Mercedes', 'Hyundai', 'Renault', 'Peugeot', 'Nissan', 'Land Rover', 'Mitsubishi', 'Ford', 'Volkswagen', 'Autre'];
export const VBRANDS = {
  bus: ['Toyota', 'Mercedes', 'Hyundai', 'Nissan', 'Mitsubishi', 'Autre'],
  truck: ['Mercedes', 'Renault', 'Volvo', 'MAN', 'Scania', 'DAF', 'Iveco', 'Mitsubishi', 'Autre'],
  moto: ['Yamaha', 'TVS', 'Bajaj', 'Haojue', 'KTM', 'Autre'],
};

// Modèles de voiture par marque, comme sur le site
// Nom arabe des modèles (réservé à l'affichage de l'annonce, non utilisé dans les listes)
export const MODEL_AR = {"Avensis": "أفينسيس", "RAV4": "راف فور", "Hilux": "هايلكس", "Land Cruiser TX": "لاند كروزر تي إكس", "Land Cruiser VX": "لاند كروزر في إكس", "Corolla Drogba": "كورولا دروغبا", "Corolla S": "كورولا إس", "Corolla LE": "كورولا إل إي", "Corolla 2013": "كورولا 2013", "Corolla SE": "كورولا إس إي", "Yaris": "ياريس", "RAV4 (2026)": "راف فور (2026)", "RAV4 Hybrid": "راف فور هايبرد", "RAV4 Plug-in": "راف فور بلج إن", "Corolla Cross": "كورولا كروس", "Corolla Cross Hybrid": "كورولا كروس هايبرد", "Corolla Cross GR Sport": "كورولا كروس جي آر سبورت", "Land Cruiser 300": "لاند كروزر 300", "Land Cruiser FJ": "لاند كروزر إف جي", "Hilux GR Sport": "هايلكس جي آر سبورت", "Highlander": "هايلاندر", "4Runner": "فور رانر", "Prado": "برادو", "Prado TX": "برادو تي إكس", "Prado VX": "برادو في إكس", "Camry": "كامري", "Corolla": "كورولا", "Fortuner": "فورتشنر", "Hiace": "هايس", "Rush": "راش", "Land Cruiser": "لاند كروزر", "Accent": "أكسنت", "Elantra": "إلانترا", "Tucson": "توسان", "Santa Fe": "سانتا في", "i10": "آي 10", "i20": "آي 20", "Creta": "كريتا", "Sonata": "سوناتا", "H-1": "إتش 1", "Classe C": "كلاس سي", "Classe E": "كلاس إي", "Classe S": "كلاس إس", "Classe A": "كلاس إيه", "ML / GLE": "إم إل / جي إل إي", "GLK / GLC": "جي إل كي / جي إل سي", "Sprinter": "سبرينتر", "Vito": "فيتو", "240D": "240 دي", "W201": "دبليو 201", "W202": "دبليو 202", "W210": "دبليو 210", "Navara": "نافارا", "Patrol": "باترول", "X-Trail": "إكس تريل", "Sunny": "صني", "Qashqai": "قشقاي", "Pathfinder": "باثفايندر", "Hardbody": "هاردبودي", "Urvan": "يوفان", "Partner": "بارتنر", "Boxer": "بوكسر", "Clio": "كليو", "Logan": "لوغان", "Symbol": "سيمبول", "Megane": "ميغان", "Duster": "داستر", "Kangoo": "كانغو", "Master": "ماستر", "R4": "آر 4", "R5": "آر 5", "Super 5": "سوبر 5", "R9": "آر 9", "R11": "آر 11", "R12": "آر 12", "R18": "آر 18", "R19": "آر 19", "R21": "آر 21", "R25": "آر 25", "R30": "آر 30", "Twingo": "توينغو", "Express": "إكسبريس", "Trafic": "ترافيك", "Espace": "إسباس", "Safrane": "سافران", "Laguna": "لاغونا", "Pajero": "باجيرو", "L200": "إل 200", "Lancer": "لانسر", "Outlander": "أوتلاندر", "Canter": "كانتر", "Ranger": "رينجر", "Focus": "فوكس", "Fiesta": "فيستا", "Explorer": "إكسبلورر", "Escape": "إسكيب", "Transit": "ترانزيت", "Range Rover": "رينج روفر", "Range Rover Sport": "رينج روفر سبورت", "Evoque": "إيفوك", "Discovery": "ديسكفري", "Defender": "ديفندر", "Golf": "غولف", "Polo": "بولو", "Passat": "باسات", "Jetta": "جيتا", "Tiguan": "تيجوان", "Touareg": "توارغ"};
// Libellé « Français · عربي » d'un modèle
// Listes de modèles : nom français seul
export const mlab = (m) => m;

export const MODELS = {
  "Toyota": ["Avensis", "RAV4", "Hilux", "Land Cruiser TX", "Land Cruiser VX", "Corolla Drogba", "Corolla S", "Corolla LE", "Corolla 2013", "Corolla SE", "Yaris", "RAV4 (2026)", "RAV4 Hybrid", "RAV4 Plug-in", "Corolla Cross", "Corolla Cross Hybrid", "Corolla Cross GR Sport", "Land Cruiser 300", "Land Cruiser FJ", "Hilux GR Sport", "Highlander", "4Runner", "Prado", "Prado TX", "Prado VX", "Camry", "Corolla", "Fortuner", "Hiace", "Rush", "Land Cruiser"],
  "Hyundai": ["Accent", "Elantra", "Tucson", "Santa Fe", "i10", "i20", "Creta", "Sonata", "H-1"],
  "Mercedes": ["Classe C", "Classe E", "Classe S", "Classe A", "190", "ML / GLE", "GLK / GLC", "Sprinter", "Vito", "200", "230", "240D", "250", "280", "300", "124", "126", "W201", "W202", "W210"],
  "Nissan": ["Navara", "Patrol", "X-Trail", "Sunny", "Qashqai", "Pathfinder", "Hardbody", "Urvan"],
  "Peugeot": ["206", "207", "208", "301", "307", "308", "406", "407", "508", "3008", "Partner", "Boxer"],
  "Renault": ["Clio", "Logan", "Symbol", "Megane", "Duster", "Kangoo", "Master", "R4", "R5", "Super 5", "R9", "R11", "R12", "R18", "R19", "R21", "R25", "R30", "Twingo", "Express", "Trafic", "Espace", "Safrane", "Laguna"],
  "Mitsubishi": ["Pajero", "L200", "Lancer", "Outlander", "Canter"],
  "Ford": ["Ranger", "Focus", "Fiesta", "Explorer", "Escape", "Transit"],
  "Land Rover": ["Range Rover", "Range Rover Sport", "Evoque", "Discovery", "Defender"],
  "Volkswagen": ["Golf", "Polo", "Passat", "Jetta", "Tiguan", "Touareg"],
};

// Libellés (fr / ar) des valeurs de liste, comme sur le site
export const L = {
  vtype: { berline: ['Berline', 'سيدان'], suv: ['4x4 / SUV', 'دفع رباعي'], pickup: ['Pick-up', 'بيك أب'], citadine: ['Citadine', 'سيارة صغيرة'], utilitaire: ['Utilitaire', 'سيارة نفعية'], monospace: ['Monospace', 'ميني فان'] },
  color: { blanc: ['Blanc', 'أبيض'], noir: ['Noir', 'أسود'], gris: ['Gris', 'رمادي'], argent: ['Argent', 'فضي'], bleu: ['Bleu', 'أزرق'], rouge: ['Rouge', 'أحمر'], vert: ['Vert', 'أخضر'], beige: ['Beige', 'بيج'], marron: ['Marron', 'بني'], autre: ['Autre', 'آخر'] },
  cond: { new: ['Neuf', 'جديدة'], vgood: ['Très bon', 'ممتازة'], good: ['Bon', 'جيدة'], fair: ['Correct', 'مقبولة'], repair: ['À réparer', 'تحتاج إصلاح'] },
  fuel: { petrol: ['Essence', 'بنزين'], diesel: ['Diesel', 'ديزل'] },
  gear: { manual: ['Manuelle', 'يدوي'], automatic: ['Automatique', 'أوتوماتيك'] },
  m2: { moto: ['Moto', 'دراجة نارية'], scooter: ['Scooter', 'سكوتر'], tricycle: ['Tricycle (triporteur)', 'دراجة ثلاثية (تريبورتور)'] },
  bt: { adult: ['Vélo adulte', 'دراجة للكبار'], child: ['Vélo enfant', 'دراجة للأطفال'], vtt: ['VTT', 'دراجة جبلية'], electric: ['Vélo électrique', 'دراجة كهربائية'] },
  part: { engine: ['Pièces moteur', 'قطع المحرك'], tires: ['Pneus et jantes', 'إطارات وجنوط'], battery: ['Batterie', 'بطارية'], body: ['Carrosserie', 'هيكل'], lights: ['Phares et éclairage', 'أضواء'], interior: ['Intérieur et sièges', 'داخلية ومقاعد'], audio: ['Autoradio et électronique', 'راديو وإلكترونيات'], oil: ['Huiles et filtres', 'زيوت وفلاتر'], tools: ['Outillage', 'عدة وأدوات'], other_p: ['Autre', 'أخرى'] },
  svc: { mech: ['Mécanique générale', 'ميكانيك عام'], oil: ['Vidange et entretien', 'تغيير الزيت والصيانة'], body: ['Carrosserie et peinture', 'سمكرة وطلاء'], elec: ['Électricité auto', 'كهرباء السيارات'], ac: ['Climatisation auto', 'مكيف السيارات'], tires: ['Pneus et vulcanisation', 'إطارات وفلكنة'], tow: ['Dépannage et remorquage', 'إنقاذ وسحب'], wash: ['Lavage', 'غسيل'], diag: ['Diagnostic électronique', 'تشخيص إلكتروني'] },
  tt: { benne: ['Benne', 'قلابة'], plateau: ['Plateau', 'مسطحة'], citerne: ['Citerne', 'صهريج'], frigo: ['Frigorifique', 'مبردة'], tracteur: ['Tracteur routier', 'رأس قاطرة'], autre_t: ['Autre', 'أخرى'] },
};
const LABEL = {
  brand: ['Marque', 'الماركة'], model: ['Modèle', 'الموديل'], vtype: ['Type de véhicule', 'نوع السيارة'], color: ['Couleur', 'اللون'],
  seats: ['Nombre de places', 'عدد المقاعد'], doors: ['Nombre de portes', 'عدد الأبواب'], year: ['Année', 'السنة'],
  km: ['Kilométrage (km)', 'عدد الكيلومترات'], fuel: ['Carburant', 'الوقود'], gear: ['Boîte de vitesses', 'ناقل الحركة'],
  cond: ['État général', 'الحالة العامة'], mtype: ['Type de deux-roues', 'نوع الدراجة'], cc: ['Cylindrée', 'سعة المحرك'],
  btype: ['Type de vélo', 'نوع الدراجة'], part: ['Pièce ou équipement', 'القطعة أو المعدات'], compat: ['Compatible avec', 'متوافق مع'],
  service: ['Type de service', 'نوع الخدمة'], ttype: ['Type de camion', 'نوع الشاحنة'], load: ['Charge utile (tonnes)', 'الحمولة (طن)'],
  hours: ['Horaires', 'أوقات العمل'], driver: ['Avec chauffeur', 'مع سائق'], home: ['Se déplace à domicile', 'يتنقل إلى المنزل'],
  vmodel: ['Modèle', 'الموديل'],
};
const ch = (map) => Object.entries(map).map(([v, [fr, ar]]) => ({ v, fr, ar }));
const plain = (list) => list.map((x) => ({ v: x, fr: x, ar: x === 'Autre' ? 'أخرى' : x }));
const SEATS = ['2', '4', '5', '7', '8', '9+'];

// Messages si un champ obligatoire manque : [fr, ar]
export const VEH_ERR = {
  errBrand: ['Choisissez la marque.', 'اختر الماركة.'], errYear: ['Indiquez une année entre 1980 et 2027.', 'اكتب سنة بين 1980 و2027.'],
  errFuel: ['Choisissez le carburant.', 'اختر نوع الوقود.'], errGear: ['Choisissez la boîte de vitesses.', 'اختر ناقل الحركة.'],
  errCond: ['Choisissez l’état.', 'اختر الحالة.'], errVsel: ['Choisissez une option.', 'اختر خياراً.'], errVkind: ['Choisissez ce que vous proposez.', 'اختر ما تعرضه.'],
};

// Détails facultatifs : seules les valeurs saisies sont vérifiées (renvoie { champ: message })
export function vehicleErrors(kind, d, ar) {
  const e = {};
  const y = +d.year || +d.vyear;
  if (kind === 'car' && d.year && (y < 1980 || y > 2027)) e.year = VEH_ERR.errYear[ar ? 1 : 0];
  if (kind !== 'car' && d.vyear && (+d.vyear < 1980 || +d.vyear > 2027)) e.vyear = VEH_ERR.errYear[ar ? 1 : 0];
  return e;
}

// Y a-t-il déjà des détails saisis ?
export function hasVehDetails(d) {
  return ['brand', 'model', 'vtype', 'color', 'seats', 'doors', 'year', 'km', 'fuel', 'gear', 'cond', 'vbrand', 'vmodel', 'vmtype', 'vcc', 'vyear', 'vkm', 'vfuel', 'vseats', 'vttype', 'vload', 'vbtype', 'vpart', 'vcompat', 'vservice', 'vhours', 'vcond'].some((k) => !!d[k]) || !!d.vhome || !!d.vdriver;
}

// Champs par type de véhicule : k = nom du champ dans l'annonce (et dans le brouillon), type : chips | text | num | check
export function vehicleFields(kind) {
  if (kind === 'car') return [
    { k: 'brand', label: LABEL.brand, type: 'chips', opts: brandOpts(CAR_BRANDS), req: true, err: 'errBrand', row: true },
    { k: 'model', label: LABEL.model, type: 'model' },
    { k: 'vtype', label: LABEL.vtype, type: 'chips', opts: ch(L.vtype) },
    { k: 'year', label: LABEL.year, type: 'num', len: 4, req: true, err: 'errYear' },
    { k: 'km', label: LABEL.km, type: 'num' },
    { k: 'fuel', label: LABEL.fuel, type: 'chips', opts: ch(L.fuel), req: true, err: 'errFuel' },
    { k: 'gear', label: LABEL.gear, type: 'chips', opts: ch(L.gear), req: true, err: 'errGear' },
    { k: 'cond', label: LABEL.cond, type: 'chips', opts: ch(L.cond), req: true, err: 'errCond' },
    { k: 'color', label: LABEL.color, type: 'chips', opts: ch(L.color) },
    { k: 'seats', label: LABEL.seats, type: 'chips', opts: plain(SEATS) },
    { k: 'doors', label: LABEL.doors, type: 'chips', opts: plain(['2', '3', '4', '5']) },
  ];
  const cond = { k: 'vcond', label: LABEL.cond, type: 'chips', opts: ch(L.cond), req: true, err: 'errCond' };
  if (kind === 'rental') return [
    { k: 'vbrand', label: LABEL.brand, type: 'chips', opts: brandOpts(CAR_BRANDS), req: true, err: 'errBrand', row: true },
    { k: 'vmodel', label: LABEL.model, type: 'model', bk: 'vbrand' },
    { k: 'vdriver', label: LABEL.driver, type: 'check' },
  ];
  if (kind === 'bus') return [
    { k: 'vbrand', label: LABEL.brand, type: 'chips', opts: plain(VBRANDS.bus), req: true, err: 'errBrand', row: true },
    { k: 'vmodel', label: LABEL.model, type: 'text' },
    { k: 'vyear', label: LABEL.year, type: 'num', len: 4, req: true, err: 'errYear' },
    { k: 'vkm', label: LABEL.km, type: 'num' },
    { k: 'vfuel', label: LABEL.fuel, type: 'chips', opts: ch(L.fuel) },
    { k: 'vseats', label: LABEL.seats, type: 'chips', opts: plain(['15', '18', '22', '26', '30', '35', '50']) },
    cond,
  ];
  if (kind === 'truck') return [
    { k: 'vbrand', label: LABEL.brand, type: 'chips', opts: plain(VBRANDS.truck), req: true, err: 'errBrand', row: true },
    { k: 'vmodel', label: LABEL.model, type: 'text' },
    { k: 'vyear', label: LABEL.year, type: 'num', len: 4, req: true, err: 'errYear' },
    { k: 'vkm', label: LABEL.km, type: 'num' },
    { k: 'vfuel', label: LABEL.fuel, type: 'chips', opts: ch(L.fuel) },
    { k: 'vttype', label: LABEL.ttype, type: 'chips', opts: ch(L.tt) },
    { k: 'vload', label: LABEL.load, type: 'text', numeric: true },
    cond,
  ];
  if (kind === 'moto') return [
    { k: 'vmtype', label: LABEL.mtype, type: 'chips', opts: ch(L.m2), req: true, err: 'errVsel' },
    { k: 'vbrand', label: LABEL.brand, type: 'chips', opts: plain(VBRANDS.moto), req: true, err: 'errBrand', row: true },
    { k: 'vmodel', label: LABEL.model, type: 'text' },
    { k: 'vcc', label: LABEL.cc, type: 'chips', opts: plain(['50', '110', '125', '150', '200', '250']) },
    { k: 'vyear', label: LABEL.year, type: 'num', len: 4 },
    { k: 'vkm', label: LABEL.km, type: 'num' },
    cond,
  ];
  if (kind === 'bike') return [
    { k: 'vbtype', label: LABEL.btype, type: 'chips', opts: ch(L.bt), req: true, err: 'errVsel' },
    cond,
  ];
  if (kind === 'parts') return [
    { k: 'vpart', label: LABEL.part, type: 'chips', opts: ch(L.part), req: true, err: 'errVsel' },
    { k: 'vcompat', label: LABEL.compat, type: 'chips', opts: [{ v: 'Universel', fr: 'Universel', ar: 'عام' }, ...brandOpts(CAR_BRANDS)] },
    cond,
  ];
  if (kind === 'service') return [
    { k: 'vservice', label: LABEL.service, type: 'chips', opts: ch(L.svc), req: true, err: 'errVsel' },
    { k: 'vhours', label: LABEL.hours, type: 'chips', opts: [['Jour', 'نهاراً'], ['Nuit', 'ليلاً'], ['24h/24', '24 ساعة'], ['Week-end', 'عطلة نهاية الأسبوع'], ['Sur rendez-vous', 'عند الموعد']].map(([fr, ar]) => ({ v: fr, fr, ar })) },
    { k: 'vhome', label: LABEL.home, type: 'check' },
  ];
  return [];
}

// Champs du véhicule à enregistrer dans l'annonce (site : car pour la voiture, veh pour le reste)
export function vehicleAdObject(kind, d) {
  if (kind === 'car') return { car: { brand: d.brand, model: d.model.trim(), vtype: d.vtype, color: d.color, seats: d.seats, doors: d.doors, year: d.year, km: d.km, fuel: d.fuel, gear: d.gear, cond: d.cond } };
  const v = { kind,
    brand: d.vbrand, model: (d.vmodel || '').trim(), mtype: d.vmtype, cc: d.vcc, year: d.vyear, km: d.vkm, fuel: d.vfuel,
    seats: d.vseats, ttype: d.vttype, load: d.vload, btype: d.vbtype, part: d.vpart, compat: (d.vcompat || '').trim(),
    service: d.vservice, hours: (d.vhours || '').trim(), home: !!d.vhome, driver: !!d.vdriver, cond: d.vcond };
  // Champs vides retirés, comme sur le site
  Object.keys(v).forEach((k) => { if (v[k] === '' || v[k] === undefined || v[k] === null || v[k] === false) delete v[k]; });
  return { veh: v };
}
