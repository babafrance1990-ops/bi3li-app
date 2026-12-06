// Panneau « تدقيق / Affiner » : lieu, prix, date, options, filtres de la catégorie, tri
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { singleCat } from '../catGroups';
import KeyboardScroll from './KeyboardScroll';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PickSheet from './PickSheet';
import { useLang } from '../i18n';
import { CITY_OPTS, HOOD_AR, NKC } from '../places';
import { countFilters, EMPTY_FILTERS } from '../search';
import { colors, radius } from '../theme';
import { Camera, Handshake, Truck, X } from 'lucide-react-native';
import { Ic, IconText } from './Icon';

const T = {
  fr: {
    title: 'Affiner', reset: 'Effacer', show: 'Voir {n} annonce(s)', place: 'Lieu', all: 'Toute la Mauritanie', allNkc: 'Tout Nouakchott',
    allW: 'Tout {w}', price: 'Prix (MRU)', min: 'Minimum', max: 'Maximum', date: 'Date', d_: 'Toutes', d_today: 'Aujourd’hui',
    d_7d: '7 jours', d_30d: '30 jours', opts: 'Options', photo: 'Avec photo', nego: 'Prix à discuter', deliv: 'Livraison possible',
    seller: 'Vendeur', s_: 'Tous', s_part: 'Particuliers', s_pro: 'Commerçants', sort: 'Trier', so_new: 'Plus récentes',
    so_pa: 'Prix croissant', so_pd: 'Prix décroissant', deal: 'Vente ou location', sale: 'Vente', rent: 'Location', kind: 'Type de bien',
    brand: 'Marque (ex. Toyota)', yearMin: 'Année minimum', fuel: 'Carburant', gear: 'Boîte de vitesses',
    size: 'Taille', color: 'Couleur', minCap: 'Prix minimum', maxCap: 'Prix maximum', kmMax: 'Kilométrage maximum (km)', cond: 'État', storageMin: 'Stockage minimum', dcond: 'État', surfaceMin: 'Surface minimum (m²)', roomsMin: 'Pièces minimum', anyP: 'Peu importe',
  },
  ar: {
    title: 'تدقيق', reset: 'مسح', show: 'عرض الإعلانات ({n})', place: 'المكان', all: 'كل موريتانيا', allNkc: 'كل نواكشوط',
    allW: 'كل {w}', price: 'السعر (أوقية جديدة)', min: 'من', max: 'إلى', date: 'التاريخ', d_: 'الكل', d_today: 'اليوم',
    d_7d: '7 أيام', d_30d: '30 يوماً', opts: 'خيارات', photo: 'مع صور', nego: 'السعر قابل للنقاش', deliv: 'التوصيل ممكن',
    seller: 'البائع', s_: 'الكل', s_part: 'الأفراد', s_pro: 'التجار', sort: 'الترتيب', so_new: 'الأحدث',
    so_pa: 'السعر تصاعدياً', so_pd: 'السعر تنازلياً', deal: 'بيع أم إيجار', sale: 'بيع', rent: 'إيجار', kind: 'نوع العقار',
    brand: 'الماركة (مثلاً تويوتا)', yearMin: 'أقل سنة', fuel: 'الوقود', gear: 'ناقل الحركة',
    size: 'المقاس', color: 'اللون', minCap: 'أقل سعر', maxCap: 'أعلى سعر', kmMax: 'أقصى عدد كيلومترات', cond: 'الحالة', storageMin: 'أقل سعة تخزين', dcond: 'الحالة', surfaceMin: 'أقل مساحة (م²)', roomsMin: 'أقل عدد غرف', anyP: 'لا يهم',
  },
};
const KINDS = ['apt', 'house', 'villa', 'duplex', 'land', 'room', 'shop', 'office', 'warehouse', 'building', 'farm'];
const KIND_L = {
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
const digits = (v) => String(v || '').replace(/\D/g, '');

const Chip = ({ on, label, onPress }) => (
  <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]}>
    <Text style={[s.chipTxt, on && { color: '#fff' }]}>{label}</Text>
  </Pressable>
);

export default function FiltersSheet({ visible, value, cat: sel, count, onChange, onClose }) {
  // Filtres détaillés selon la catégorie d'origine (grande catégorie à plusieurs : seulement « tech » garde les filtres téléphone)
  const cat = singleCat(sel) || (sel === 'tech' ? 'phone' : null);
  const { lang, rtl } = useLang();
  const t = (k, v = {}) => Object.entries(v).reduce((x, [a, b]) => x.replace('{' + a + '}', b), T[lang][k] ?? k);
  const insets = useSafeAreaInsets();
  const f = value;
  const set = (patch) => onChange({ ...f, ...patch });
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const L = lang === 'ar' ? 1 : 0;

  const H = ({ children }) => <Text style={[s.h, al]}>{children}</Text>;
  const Opt = ({ k, label, icon }) => (
    <View style={[s.opt, row]}>
      <IconText icon={icon} rtl={rtl} text={label} style={[s.optTxt, al]} size={18} gap={8} />
      <Switch value={!!f[k]} onValueChange={(v) => set({ [k]: v })} trackColor={{ false: '#B9B4A6', true: colors.primary }} thumbColor="#fff" ios_backgroundColor="#B9B4A6" style={{ transform: [{ scale: 1.15 }] }} />
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[s.wrap, { paddingTop: insets.top }]}>
        <View style={[s.top, row]}>
          <Pressable onPress={onClose} hitSlop={10}><Ic as={X} size={24} color={colors.text} /></Pressable>
          <Text style={s.title}>{t('title')}{countFilters(f) ? ' (' + countFilters(f) + ')' : ''}</Text>
          <Pressable onPress={() => onChange({ ...EMPTY_FILTERS, sort: f.sort })} hitSlop={10}><Text style={s.reset}>{t('reset')}</Text></Pressable>
        </View>

        <KeyboardScroll contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <H>{t('place')}</H>
          <PickSheet value={f.city || ''} options={[{ v: '', fr: T.fr.all, ar: T.ar.all }, ...CITY_OPTS]} title={t('place')} rtl={rtl} ar={lang === 'ar'}
            onPick={(c) => set({ city: c, hood: c === f.city ? f.hood : '' })} />
          {f.city === 'Nouakchott' && (
            <View style={{ gap: 6 }}>
              <View style={[s.chips, row]}><Chip on={!f.hood} label={t('allNkc')} onPress={() => set({ hood: '' })} /></View>
              {NKC.map((g) => (
                <View key={g.id} style={[s.chips, row]}>
                  <Chip on={f.hood === 'w:' + g.id} label={t('allW', { w: g[lang] })} onPress={() => set({ hood: 'w:' + g.id })} />
                  {g.h.map((h) => <Chip key={h} on={f.hood === h} label={lang === 'ar' ? HOOD_AR[h] || h : h} onPress={() => set({ hood: f.hood === h ? '' : h })} />)}
                </View>
              ))}
            </View>
          )}

          {cat === 'immo' && (
            <>
              <H>{t('deal')}</H>
              <View style={[s.chips, row]}>
                {['', 'sale', 'rent'].map((d) => <Chip key={d} on={f.deal === d} label={d ? t(d) : t('s_')} onPress={() => set({ deal: d })} />)}
              </View>
              <H>{t('kind')}</H>
              <View style={[s.chips, row]}>
                <Chip on={!f.kind} label={t('s_')} onPress={() => set({ kind: '' })} />
                {KINDS.map((k) => <Chip key={k} on={f.kind === k} label={KIND_L[k][L]} onPress={() => set({ kind: f.kind === k ? '' : k })} />)}
              </View>
              <H>{t('surfaceMin')}</H>
              <TextInput style={[s.input, s.inputTxt, al]} value={f.surfaceMin} onChangeText={(v) => set({ surfaceMin: digits(v) })} placeholder={t('min')} keyboardType="number-pad" placeholderTextColor={colors.muted} />
              <H>{t('roomsMin')}</H>
              <View style={[s.chips, row]}>
                <Chip on={!f.roomsMin} label={t('s_')} onPress={() => set({ roomsMin: '' })} />
                {['1', '2', '3', '4', '5'].map((n) => <Chip key={n} on={f.roomsMin === n} label={n + '+'} onPress={() => set({ roomsMin: f.roomsMin === n ? '' : n })} />)}
              </View>
            </>
          )}
          {cat === 'auto' && (
            <View style={[row, { gap: 8, marginTop: 8 }]}>
              <TextInput style={[s.input, s.inputTxt, al, { flex: 2 }]} value={f.brand} onChangeText={(v) => set({ brand: v })} placeholder={t('brand')} placeholderTextColor={colors.muted} />
              <TextInput style={[s.input, s.inputTxt, al, { flex: 1 }]} value={f.yearMin} onChangeText={(v) => set({ yearMin: digits(v).slice(0, 4) })} placeholder={t('yearMin')} keyboardType="number-pad" placeholderTextColor={colors.muted} />
            </View>
          )}
          {cat === 'auto' && (
            <>
              <H>{t('fuel')}</H>
              <View style={[s.chips, row]}>
                <Chip on={!f.fuel} label={t('s_')} onPress={() => set({ fuel: '' })} />
                {Object.keys(VL.fuel).map((k) => <Chip key={k} on={f.fuel === k} label={VL.fuel[k][L]} onPress={() => set({ fuel: f.fuel === k ? '' : k })} />)}
              </View>
              <H>{t('gear')}</H>
              <View style={[s.chips, row]}>
                <Chip on={!f.gear} label={t('s_')} onPress={() => set({ gear: '' })} />
                {Object.keys(VL.gear).map((k) => <Chip key={k} on={f.gear === k} label={VL.gear[k][L]} onPress={() => set({ gear: f.gear === k ? '' : k })} />)}
              </View>
              <H>{t('cond')}</H>
              <View style={[s.chips, row]}>
                <Chip on={!f.cond} label={t('s_')} onPress={() => set({ cond: '' })} />
                {Object.keys(VL.cond).map((k) => <Chip key={k} on={f.cond === k} label={VL.cond[k][L]} onPress={() => set({ cond: f.cond === k ? '' : k })} />)}
              </View>
              <H>{t('kmMax')}</H>
              <TextInput style={[s.input, s.inputTxt, al]} value={f.kmMax} onChangeText={(v) => set({ kmMax: digits(v) })} placeholder={t('max')} keyboardType="number-pad" placeholderTextColor={colors.muted} />
            </>
          )}
          {HAS[cat] && (
            <>
              {HAS[cat].includes('brand') && (
                <>
                  <H>{t('brand')}</H>
                  <TextInput style={[s.input, s.inputTxt, al]} value={f.brand} onChangeText={(v) => set({ brand: v })} placeholder={t('brand')} placeholderTextColor={colors.muted} />
                </>
              )}
              {HAS[cat].includes('size') && (
                <>
                  <H>{t('size')}</H>
                  <TextInput style={[s.input, s.inputTxt, al]} value={f.size} onChangeText={(v) => set({ size: v.slice(0, 10) })} placeholder={t('size')} placeholderTextColor={colors.muted} />
                </>
              )}
              {HAS[cat].includes('color') && (
                <>
                  <H>{t('color')}</H>
                  <TextInput style={[s.input, s.inputTxt, al]} value={f.color} onChangeText={(v) => set({ color: v.slice(0, 20) })} placeholder={t('color')} placeholderTextColor={colors.muted} />
                </>
              )}
              {HAS[cat].includes('cond') && (
                <>
                  <H>{t('cond')}</H>
                  <View style={[s.chips, row]}>
                    <Chip on={!f.cond} label={t('s_')} onPress={() => set({ cond: '' })} />
                    {(cat === 'beaute' ? ['new', 'used'] : ['new', 'vgood', 'good', 'fair', 'repair']).map((k) => (
                      <Chip key={k} on={f.cond === k} label={(cat === 'beaute' ? VL.beau : VL.cond)[k][L]} onPress={() => set({ cond: f.cond === k ? '' : k })} />
                    ))}
                  </View>
                </>
              )}
            </>
          )}
          {(cat === 'phone' || cat === 'multi') && (
            <>
              <View style={[row, { gap: 8, marginTop: 8 }]}>
                <TextInput style={[s.input, s.inputTxt, al, { flex: 1 }]} value={f.brand} onChangeText={(v) => set({ brand: v })} placeholder={t('brand')} placeholderTextColor={colors.muted} />
              </View>
              <H>{t('storageMin')}</H>
              <View style={[s.chips, row]}>
                <Chip on={!f.storageMin} label={t('s_')} onPress={() => set({ storageMin: '' })} />
                {STORAGE_OPTS.map((n) => <Chip key={n} on={f.storageMin === n} label={n + ' Go'} onPress={() => set({ storageMin: f.storageMin === n ? '' : n })} />)}
              </View>
              <H>{t('dcond')}</H>
              <View style={[s.chips, row]}>
                <Chip on={!f.dcond} label={t('s_')} onPress={() => set({ dcond: '' })} />
                {Object.keys(VL.pcond).map((k) => <Chip key={k} on={f.dcond === k} label={VL.pcond[k][L]} onPress={() => set({ dcond: f.dcond === k ? '' : k })} />)}
              </View>
            </>
          )}

          <H>{t('price')}</H>
          <View style={[row, { gap: 8 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.capTxt, al]}>{t('minCap')}</Text>
              <TextInput style={[s.input, s.inputTxt, al]} value={f.pmin} onChangeText={(v) => set({ pmin: digits(v) })} placeholder={t('min')} keyboardType="number-pad" placeholderTextColor={colors.muted} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.capTxt, al]}>{t('maxCap')}</Text>
              <TextInput style={[s.input, s.inputTxt, al]} value={f.pmax} onChangeText={(v) => set({ pmax: digits(v) })} placeholder={t('max')} keyboardType="number-pad" placeholderTextColor={colors.muted} />
            </View>
          </View>

          <H>{t('date')}</H>
          <View style={[s.chips, row]}>
            {['', 'today', '7d', '30d'].map((d) => <Chip key={d} on={f.date === d} label={t('d_' + d)} onPress={() => set({ date: d })} />)}
          </View>

          <H>{t('seller')}</H>
          <View style={[s.chips, row]}>
            {['', 'part', 'pro'].map((d) => <Chip key={d} on={f.seller === d} label={t('s_' + d)} onPress={() => set({ seller: d })} />)}
          </View>

          <H>{t('opts')}</H>
          <Opt k="photo" icon={Camera} label={t('photo')} />
          <Opt k="nego" icon={Handshake} label={t('nego')} />
          <Opt k="deliv" icon={Truck} label={t('deliv')} />

          <H>{t('sort')}</H>
          <View style={[s.chips, row]}>
            {['new', 'pa', 'pd'].map((d) => <Chip key={d} on={f.sort === d} label={t('so_' + d)} onPress={() => set({ sort: d })} />)}
          </View>
        </KeyboardScroll>

        <View style={[s.foot, { paddingBottom: 12 + insets.bottom }]}>
          <Pressable style={s.btn} onPress={onClose}><Text style={s.btnTxt}>{t('show', { n: count })}</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.white },
  top: { alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: colors.border },
  close: { fontSize: 22, color: colors.muted },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  reset: { color: colors.primaryDark, fontWeight: '700' },
  body: { padding: 16, gap: 8, paddingBottom: 30 },
  h: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 12 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, padding: 12, backgroundColor: colors.bg, alignItems: 'center' },
  inputTxt: { fontSize: 16, color: colors.text },
  muted: { color: colors.muted },
  capTxt: { fontSize: 13, color: colors.muted, marginBottom: 4 },
  chips: { flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { fontSize: 14, fontWeight: '600', color: colors.text },
  opt: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
  optTxt: { fontSize: 15, color: colors.text, flex: 1 },
  foot: { padding: 12, borderTopWidth: 1, borderColor: colors.border },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 15, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
