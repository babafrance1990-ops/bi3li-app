// Panneau « فرز / Filtrer » (volet du bas, champs déroulants sur deux colonnes) : lieu, prix, date, options, filtres de la catégorie, tri
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { GROUPS, groupById, groupOf, singleCat } from '../catGroups';
import { CATEGORIES } from '../categories';
import KeyboardScroll from './KeyboardScroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PickSheet from './PickSheet';
import { useLang } from '../i18n';
import { CITY_OPTS, HOOD_AR, NKC } from '../places';
import { countFilters, EMPTY_FILTERS } from '../search';
import { colors, radius } from '../theme';
import { MBRANDS } from '../details/electronics';
import { Car, ChevronDown, LayoutGrid, Monitor, Smartphone, X } from 'lucide-react-native';
import { SvgXml } from 'react-native-svg';
import { BRAND_LOGO } from '../brandLogos';
import { BEAUTY_BRANDS, COLORS, EQUIP_BRANDS, MODE_BRANDS } from '../details/lists';
import { Ic } from './Icon';

const T = {
  fr: {
    moreOn: 'Voir d’autres critères', moreOff: 'Masquer les autres critères', title: 'Filtrer', reset: 'Effacer', ok: 'Valider', catL: 'Catégorie', subL: 'Sous-catégorie', allCat: 'Toutes', hood: 'Quartier', price2: 'Prix', show: 'Voir {n} annonce(s)', place: 'Lieu', all: 'Toute la Mauritanie', allNkc: 'Tout Nouakchott',
    allW: 'Tout {w}', price: 'Prix (MRU)', min: 'Minimum', max: 'Maximum', date: 'Date', d_: 'Toutes', d_today: 'Aujourd’hui',
    d_7d: '7 jours', d_30d: '30 jours', opts: 'Options', photo: 'Avec photo', nego: 'Prix à discuter', deliv: 'Livraison possible',
    seller: 'Vendeur', s_: 'Tous', s_part: 'Particuliers', s_pro: 'Commerçants', sort: 'Trier', so_new: 'Plus récentes',
    so_pa: 'Prix croissant', so_pd: 'Prix décroissant', deal: 'Vente ou location', sale: 'Vente', rent: 'Location', kind: 'Type de bien',
    brand: 'Marque', yearMin: 'Année minimum', fuel: 'Carburant', gear: 'Boîte de vitesses',
    size: 'Taille', color: 'Couleur', minCap: 'Prix minimum', maxCap: 'Prix maximum', kmMax: 'Kilométrage maximum (km)', cond: 'État', storageMin: 'Stockage minimum', dcond: 'État', surfaceMin: 'Surface minimum (m²)', roomsMin: 'Pièces minimum', anyP: 'Peu importe',
  },
  ar: {
    moreOn: 'عرض معايير أخرى', moreOff: 'إخفاء المعايير الأخرى', title: 'فلاتر', reset: 'مسح', ok: 'تأكيد', catL: 'الفئة', subL: 'الفئة الفرعية', allCat: 'الكل', hood: 'الحي', price2: 'السعر', show: 'عرض {n} إعلان', place: 'المكان', all: 'كل موريتانيا', allNkc: 'كل نواكشوط',
    allW: 'كل {w}', price: 'السعر (أوقية جديدة)', min: 'من', max: 'إلى', date: 'التاريخ', d_: 'الكل', d_today: 'اليوم',
    d_7d: '7 أيام', d_30d: '30 يوماً', opts: 'خيارات', photo: 'مع صور', nego: 'السعر قابل للنقاش', deliv: 'التوصيل ممكن',
    seller: 'البائع', s_: 'الكل', s_part: 'الأفراد', s_pro: 'التجار', sort: 'الترتيب', so_new: 'الأحدث',
    so_pa: 'السعر تصاعدياً', so_pd: 'السعر تنازلياً', deal: 'بيع أم إيجار', sale: 'بيع', rent: 'إيجار', kind: 'نوع العقار',
    brand: 'الماركة', yearMin: 'أقل سنة', fuel: 'الوقود', gear: 'ناقل الحركة',
    size: 'المقاس', color: 'اللون', minCap: 'أقل سعر', maxCap: 'أعلى سعر', kmMax: 'أقصى عدد كيلومترات', cond: 'الحالة', storageMin: 'أقل سعة تخزين', dcond: 'الحالة', surfaceMin: 'أقل مساحة (م²)', roomsMin: 'أقل عدد غرف', anyP: 'لا يهم',
  },
};
export const KINDS = ['apt', 'house', 'villa', 'duplex', 'land', 'room', 'shop', 'office', 'warehouse', 'building', 'farm'];
export const KIND_L = {
  apt: ['Appartement', 'شقة'], house: ['Maison', 'منزل'], villa: ['Villa', 'فيلا'], duplex: ['Duplex', 'دوبلكس'],
  room: ['Chambre', 'غرفة'], shop: ['Boutique', 'محل'], office: ['Bureau', 'مكتب'], warehouse: ['Entrepôt', 'مستودع'],
  land: ['Terrain', 'قطعة أرضية'], building: ['Immeuble', 'عمارة'], farm: ['Ferme', 'مزرعة'],
};
const VL = {
  fuel: { petrol: ['Essence', 'بنزين'], diesel: ['Diesel', 'ديزل'] },
  gear: { manual: ['Manuelle', 'يدوي'], automatic: ['Automatique', 'أوتوماتيك'] },
  cond: { new: ['Neuf', 'جديدة'], vgood: ['Très bon', 'ممتازة'], good: ['Bon', 'جيدة'], fair: ['Correct', 'مقبولة'], repair: ['À réparer', 'تحتاج إصلاح'] },
  beau: { new: ['Neuf', 'جديد'], used: ['Occasion', 'مستعمل'] },
  pcond: { sealed: ['Neuf sous emballage', 'جديد في علبته'], likenew: ['Comme neuf', 'كالجديد'], good: ['Bon état', 'حالة جيدة'], scratch: ['Rayures visibles', 'به خدوش'], broken: ['Écran cassé / à réparer', 'شاشة مكسورة / يحتاج إصلاح'] },
};
const HAS = { mode: ['brand', 'size', 'color', 'cond'], maison: ['cond'], menager: ['cond'], fam: ['size', 'cond'], beaute: ['brand', 'cond'], equip: ['brand', 'cond'] };
const STORAGE_OPTS = ['32', '64', '128', '256', '512'];
// Marques de voitures : les plus utilisées en Mauritanie d'abord, puis quelques autres
const BRANDS = ['Toyota', 'Mercedes', 'Hyundai', 'Peugeot', 'Renault', 'Nissan', 'BMW', 'Kia', 'Honda', 'Suzuki', 'Mitsubishi', 'Volkswagen'];
// Tranches de choix (listes déroulantes, sans saisie)
const PRICE_MIN = [50000, 100000, 200000, 500000];
const PRICE_MAX = [50000, 100000, 200000, 500000, 1000000];
const YEARS = [2000, 2005, 2010, 2015, 2020, 2024];
const KM = [50000, 100000, 150000, 200000];
const SURF = [50, 100, 150, 200, 300];
const CSIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'unique'];
const PHONE_BRANDS_F = ['Samsung', 'Apple', 'Tecno', 'Infinix', 'Itel', 'Xiaomi', 'Huawei', 'Oppo'];
// Marques de l'électronique selon la sous-catégorie choisie (PC portable, PC fixe, jeux vidéo, TV…) ; sans choix : toutes
const elecBrands = (sub) => (sub && MBRANDS[sub] ? MBRANDS[sub] : [...new Set(Object.values(MBRANDS).flat())].filter((b) => b !== 'Autre'));
const BRAND_COLORS = { Toyota: '#EB0A1E', Mercedes: '#00A19C', Hyundai: '#002C5F', Peugeot: '#1B3F8B', Renault: '#EFDF00', Nissan: '#C3002F', BMW: '#1C69D4', Kia: '#05141F', Honda: '#CC0000', Suzuki: '#0056A4', Mitsubishi: '#E60012', Volkswagen: '#001E50' , Samsung: '#1428A0', Apple: '#000000', Xiaomi: '#FF6900', Huawei: '#FF0000', Oppo: '#2D683D', HP: '#0096D6', Dell: '#007DB8', Lenovo: '#E2231A', Asus: '#000000', Acer: '#83B81A', MSI: '#FF0000', Sony: '#000000', Valve: '#F74843', Toshiba: '#FF0000'};
const nfmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

// Grille des marques : une pastille par marque (initiales + couleur), une seule sélection
function BrandTiles({ value, onPick, lang, rtl, list = BRANDS, Fallback = Car }) {
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const items = [{ id: '', label: lang === 'ar' ? 'الكل' : 'Toutes' }, ...list.map((b) => ({ id: b, label: b }))];
  return (
    <View style={[s.brandGrid, row]}>
      {items.map((it) => {
        const on = (value || '') === it.id;
        const c = BRAND_COLORS[it.id] || colors.muted;
        return (
          <Pressable key={it.id || 'all'} onPress={() => onPick(it.id)} style={[s.brandTile, on && s.brandTileOn]}>
            <View style={s.brandDot}>
              {!it.id ? <LayoutGrid size={20} color={colors.primary} />
                : BRAND_LOGO[it.id] ? <SvgXml width={26} height={26} xml={'<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="' + c + '" d="' + BRAND_LOGO[it.id] + '"/></svg>'} />
                : <Fallback size={20} color={colors.muted} />}
            </View>
            <Text style={[s.brandName, on && { color: colors.primary, fontWeight: '800' }]} numberOfLines={1}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const digits = (v) => String(v || '').replace(/\D/g, '');

// Champ déroulant : titre au-dessus, valeur + flèche, trait vert quand un choix est fait
function Drop({ label, value, options, onPick, rtl, ar, full }) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.v === value) || options[0];
  const on = !!value;
  const al = rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null;
  return (
    <View style={full ? s.cellFull : s.cell}>
      <Text style={[s.lbl, al]} numberOfLines={1}>{label}</Text>
      <Pressable onPress={() => setOpen(true)} style={[s.drop, { flexDirection: rtl ? 'row-reverse' : 'row' }, on && s.dropOn]}>
        <Text style={[s.dropTxt, al, on ? { color: colors.primary } : { color: colors.muted }]} numberOfLines={1}>{cur ? (ar ? cur.ar : cur.fr) : ''}</Text>
        <Ic as={ChevronDown} size={20} color={on ? colors.primary : colors.muted} />
      </Pressable>
      <PickSheet hideTrigger open={open} onOpenChange={setOpen} value={value} options={options} title={label} rtl={rtl} ar={ar} onPick={onPick} />
    </View>
  );
}

// Case à remplir (prix, marque…) : défini hors du panneau pour garder le clavier ouvert pendant la saisie
function Box({ label, value, onChangeText, placeholder, numeric, rtl, full }) {
  const al = rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null;
  return (
    <View style={full ? s.cellFull : s.cell}>
      {!!label && <Text style={[s.lbl, al]} numberOfLines={1}>{label}</Text>}
      <TextInput style={[s.box, al]} value={value} onChangeText={onChangeText} placeholder={placeholder}
        keyboardType={numeric ? 'number-pad' : 'default'} placeholderTextColor={colors.muted} maxFontSizeMultiplier={1.3} />
    </View>
  );
}

const O = (v, fr, ar, I, c) => ({ v, fr, ar, I, c });

export default function FiltersSheet({ visible, value, cat: sel, onCat, count, onChange, onClose }) {
  // Filtres détaillés selon la catégorie d'origine (grande catégorie à plusieurs : seulement « tech » garde les filtres téléphone)
  const cat = singleCat(sel) || (sel === 'tech' ? 'phone' : null);
  const { lang, rtl } = useLang();
  const ar = lang === 'ar';
  const t = (k, v = {}) => Object.entries(v).reduce((x, [a, b]) => x.replace('{' + a + '}', b), T[lang][k] ?? k);
  const tt = (k) => [T.fr[k], T.ar[k]];
  const insets = useSafeAreaInsets();
  const f = value;
  const set = (patch) => onChange({ ...f, ...patch });
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const L = ar ? 1 : 0;
  const P = { rtl, ar };
  const all = O('', ...tt('s_'));
  const fromMap = (m) => [all, ...Object.keys(m).map((k) => O(k, m[k][0], m[k][1]))];

  // Catégorie et sous-catégorie
  const grp = sel ? groupById(sel) || groupOf(sel) : null;
  const catOpts = [O('', ...tt('allCat')), ...GROUPS.map((g) => O(g.id, g.fr, g.ar, g.I, g.c))];
  const subOpts = grp && grp.cats.length > 1
    ? [O('', ...tt('allCat')), ...grp.cats.map((c) => { const x = CATEGORIES.find((y) => y.id === c) || {}; return O(c, x.fr || c, x.ar || c, x.I, x.c); })]
    : null;
  const subVal = grp && sel !== grp.id ? sel : '';

  // Quartiers de Nouakchott
  const hoodOpts = [O('', T.fr.allNkc, T.ar.allNkc)];
  NKC.forEach((g) => {
    hoodOpts.push(O('w:' + g.id, T.fr.allW.replace('{w}', g.fr), T.ar.allW.replace('{w}', g.ar)));
    g.h.forEach((h) => hoodOpts.push(O(h, h, HOOD_AR[h] || h)));
  });

  const has = (k) => (HAS[cat] || []).includes(k);
  const condOpts = cat === 'beaute' ? fromMap(VL.beau) : fromMap(VL.cond);
  const nf = countFilters(f);
  // Critères moins utilisés : toujours repliés par défaut (le bouton affiche combien sont choisis)
  const [moreOpen, setMoreOpen] = useState(false);
  const ADV = ['deal', 'kind', 'roomsMin', 'surfaceMin', 'brand', 'yearMin', 'fuel', 'gear', 'kmMax', 'cond', 'storageMin', 'dcond', 'size', 'color', 'date', 'seller'];
  const advN = ADV.filter((k) => f[k]).length;
  const advOpen = moreOpen;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.dim}>
        <Pressable style={{ height: insets.top + 24 }} onPress={onClose} />
        <View style={s.sheet}>
          <View style={s.handle} />
          <View style={[s.top, row]}>
            <Text style={s.title}>{t('title')}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={s.xBtn}><Ic as={X} size={22} color={colors.text} /></Pressable>
          </View>

          <KeyboardScroll contentContainerStyle={[s.body, row]} keyboardShouldPersistTaps="handled">
            {onCat && <Drop {...P} label={t('catL')} value={grp ? grp.id : ''} options={catOpts} onPick={(v) => onCat(v || null)} />}
            {onCat && subOpts && <Drop {...P} label={t('subL')} value={subVal} options={subOpts} onPick={(v) => onCat(v || grp.id)} />}

            <Drop {...P} label={t('sort')} value={f.sort === 'new' ? '' : f.sort || ''} options={[O('', ...tt('so_new')), O('pa', ...tt('so_pa')), O('pd', ...tt('so_pd'))]} onPick={(v) => set({ sort: v || 'new' })} />

            {/* Prix : l'unité est indiquée dans le titre */}
            <Text style={[s.lbl, s.cellFull, al]}>{t('price')}</Text>
            <Box {...P} value={f.pmin} onChangeText={(v) => set({ pmin: digits(v) })} placeholder={t('minCap')} numeric />
            <Box {...P} value={f.pmax} onChangeText={(v) => set({ pmax: digits(v) })} placeholder={t('maxCap')} numeric />

            <Drop {...P} label={t('place')} value={f.city || ''} options={[O('', T.fr.all, T.ar.all), ...CITY_OPTS]}
              onPick={(c) => set({ city: c, hood: c === f.city ? f.hood : '' })} />
            {f.city === 'Nouakchott' && <Drop {...P} label={t('hood')} value={f.hood || ''} options={hoodOpts} onPick={(h) => set({ hood: h })} />}

            <Pressable onPress={() => setMoreOpen(!advOpen)} style={[s.moreBtn, row]}>
              <Text style={[s.moreTxt, al]}>{advOpen ? t('moreOff') : t('moreOn') + (advN ? ' (' + advN + ')' : '')}</Text>
              <Ic as={ChevronDown} size={20} color={colors.primary} />
            </Pressable>
            {advOpen && (
              <>
            {cat === 'immo' && (
              <>
                <Drop {...P} label={t('deal')} value={f.deal || ''} options={[all, O('sale', ...tt('sale')), O('rent', ...tt('rent'))]} onPick={(v) => set({ deal: v })} />
                <Drop {...P} label={t('kind')} value={f.kind || ''} options={[all, ...KINDS.map((k) => O(k, KIND_L[k][0], KIND_L[k][1]))]} onPick={(v) => set({ kind: v })} />
                <Drop {...P} label={t('roomsMin')} value={f.roomsMin || ''} options={[all, ...['1', '2', '3', '4', '5'].map((n) => O(n, n + '+', n + '+'))]} onPick={(v) => set({ roomsMin: v })} />
                <Box {...P} label={t('surfaceMin')} value={f.surfaceMin} onChangeText={(v) => set({ surfaceMin: digits(v) })} placeholder={t('min')} numeric />
              </>
            )}
            {cat === 'auto' && (
              <>
                <Text style={[s.lbl, s.cellFull, al]}>{t('brand')}</Text>
                <View style={s.cellFull}><BrandTiles value={f.brand} onPick={(v) => set({ brand: v })} lang={lang} rtl={rtl} /></View>
                <Box {...P} label={t('yearMin')} value={f.yearMin} onChangeText={(v) => set({ yearMin: digits(v).slice(0, 4) })} placeholder={t('yearMin')} numeric />
                <Drop {...P} label={t('fuel')} value={f.fuel || ''} options={fromMap(VL.fuel)} onPick={(v) => set({ fuel: v })} />
                <Drop {...P} label={t('gear')} value={f.gear || ''} options={fromMap(VL.gear)} onPick={(v) => set({ gear: v })} />
                <Drop {...P} label={t('cond')} value={f.cond || ''} options={fromMap(VL.cond)} onPick={(v) => set({ cond: v })} />
                <Box {...P} label={t('kmMax')} value={f.kmMax} onChangeText={(v) => set({ kmMax: digits(v) })} placeholder={t('max')} numeric />
              </>
            )}
            {has('brand') && <Drop {...P} label={t('brand')} value={f.brand || ''} options={[all, ...({ mode: MODE_BRANDS, beaute: BEAUTY_BRANDS, equip: EQUIP_BRANDS }[cat] || []).map((b) => O(b, b, b))]} onPick={(v) => set({ brand: v })} />}
            {has('color') && <Drop {...P} label={t('color')} value={f.color || ''} options={[all, ...COLORS.map((c) => O(c, c, c))]} onPick={(v) => set({ color: v })} />}
            {has('size') && <Drop {...P} label={t('size')} value={f.size || ''} options={[all, ...CSIZES.map((z) => O(z, z === 'unique' ? 'Taille unique' : z, z === 'unique' ? 'مقاس واحد' : z))]} onPick={(v) => set({ size: v })} />}
            {has('cond') && <Drop {...P} label={t('cond')} value={f.cond || ''} options={condOpts} onPick={(v) => set({ cond: v })} />}
            {(cat === 'phone' || cat === 'multi') && (
              <>
                <View style={s.cellFull}><BrandTiles value={f.brand} onPick={(v) => set({ brand: v })} lang={lang} rtl={rtl} list={cat === 'phone' ? PHONE_BRANDS_F : elecBrands(f.sub)} Fallback={cat === 'phone' ? Smartphone : Monitor} /></View>
                <Drop {...P} label={t('storageMin')} value={f.storageMin || ''} options={[all, ...STORAGE_OPTS.map((n) => O(n, n + ' Go', n + ' GB'))]} onPick={(v) => set({ storageMin: v })} />
                <Drop {...P} label={t('dcond')} value={f.dcond || ''} options={fromMap(VL.pcond)} onPick={(v) => set({ dcond: v })} />
              </>
            )}

            <Drop {...P} label={t('date')} value={f.date || ''} options={['', 'today', '7d', '30d'].map((d) => O(d, ...tt('d_' + d)))} onPick={(v) => set({ date: v })} />
            <Drop {...P} label={t('seller')} value={f.seller || ''} options={['', 'part', 'pro'].map((d) => O(d, ...tt('s_' + d)))} onPick={(v) => set({ seller: v })} />
              </>
            )}

          </KeyboardScroll>

          <View style={[s.foot, row, { paddingBottom: 12 + insets.bottom }]}>
            <Pressable style={s.resetBtn} onPress={() => { onChange({ ...EMPTY_FILTERS, sort: f.sort }); }}><Text style={s.resetTxt}>{t('reset')}</Text></Pressable>
            <Pressable style={s.btn} onPress={onClose}><Text style={s.btnTxt}>{typeof count === 'number' ? t('show', { n: count }) : t('ok')}</Text></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { flex: 1, backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#D6D6D6', marginTop: 8 },
  top: { alignItems: 'center', justifyContent: 'space-between', marginHorizontal: 20, paddingTop: 10, paddingBottom: 14, borderBottomWidth: 1, borderColor: colors.border },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  xBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EDEDED', alignItems: 'center', justifyContent: 'center' },
  body: { flexWrap: 'wrap', paddingHorizontal: 20, paddingTop: 14, paddingBottom: 30, columnGap: 16, rowGap: 18 },
  cell: { width: '47%', flexGrow: 1 },
  cellFull: { width: '100%' },
  lbl: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 6 },
  drop: { alignItems: 'center', gap: 6, height: 50, paddingHorizontal: 14, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.white },
  dropOn: { borderColor: colors.primary },
  dropTxt: { flex: 1, fontSize: 15 },
  box: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 14, height: 50, fontSize: 16, color: colors.text, backgroundColor: colors.white, includeFontPadding: false },
  opt: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  optTxt: { fontSize: 15, color: colors.text, flex: 1 },
  brandGrid: { flexWrap: 'wrap', gap: 8 },
  brandTile: { width: '23%', alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white },
  brandTileOn: { borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  brandDot: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border },
  brandDotTxt: { color: '#fff', fontWeight: '900', fontSize: 13 },
  brandName: { fontSize: 11.5, color: colors.text, fontWeight: '600' },
  moreBtn: { alignItems: 'center', justifyContent: 'space-between', width: '100%', height: 46, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  moreTxt: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.primary },
  foot: { gap: 12, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderColor: colors.border },
  resetBtn: { flex: 1, backgroundColor: '#ECECEC', borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  resetTxt: { color: colors.text, fontSize: 17, fontWeight: '800' },
  btn: { flex: 2.4, backgroundColor: colors.primary, borderRadius: 16, paddingVertical: 15, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
