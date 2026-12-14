// Utilisateurs : recherche par numéro, tri (récents, annonces), filtres, vérification, recruteur, code à 4 chiffres, blocage
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../../src/components/KeyboardScroll';
import { ask } from '../../src/notify';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../src/api';
import { ltr } from '../../src/ltr';
import { adminT, runAdmin } from '../../src/adminShared';
import AdminGate from '../../src/components/AdminGate';
import { useAuth } from '../../src/auth';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';

const UT = {
  fr: { sortNew: 'Plus récents', sortAds: 'Plus d’annonces', all: 'Tous', noads: 'Sans annonce', shop: 'Boutiques', verified: 'Vérifiés', unverified: 'Non vérifiés', blocked: 'Bloqués', team: 'Équipe', more: 'Charger plus', sortName: 'Nom (A à Z)', profile: 'Voir le profil', d1: 'Aujourd’hui', d7: '7 jours', d30: '30 jours' },
  ar: { sortNew: 'الأحدث', sortAds: 'الأكثر إعلانات', all: 'الكل', noads: 'بلا إعلانات', shop: 'متاجر', verified: 'موثّقون', unverified: 'غير موثّقين', blocked: 'محظورون', team: 'الفريق', more: 'تحميل المزيد', sortName: 'الاسم (أ إلى ي)', profile: 'عرض الملف', d1: 'اليوم', d7: '7 أيام', d30: '30 يومًا' },
};
const SORTS = ['new', 'ads', 'name'];
const PERIODS = ['', '1', '7', '30'];
const FILTERS = ['', 'noads', 'shop', 'verified', 'unverified', 'blocked', 'team'];

export default function Users() {
  const bottomInset = useSafeAreaInsets().bottom; // fin de liste au-dessus des boutons du téléphone
  const { user } = useAuth();
  const { lang, rtl } = useLang();
  const t = adminT(lang);
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const [users, setUsers] = useState(null);
  const [q, setQ] = useState('');
  const [pwFor, setPwFor] = useState(null);
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [cfg, setCfg] = useState({ sort: 'new', f: '', days: '' }); // tri, filtre et période choisis
  const [more, setMore] = useState(false); // il reste des comptes à charger
  const [counts, setCounts] = useState({}); // nombre de comptes par filtre et par période
  const cnt = (k) => (counts[k] != null ? ' (' + counts[k] + ')' : '');
  const timer = useRef(null);
  const ut = UT[lang] || UT.fr;

  const load = useCallback(async (text, c) => {
    const r = await api.adminUsers(text, { sort: c.sort, f: c.f, days: c.days });
    setUsers(r.users || []);
    setMore(!!r.more);
    setCounts(r.counts || {});
  }, []);

  useFocusEffect(useCallback(() => {
    if (!user?.admin) return;
    load(q, cfg).catch(() => setMsg(t('err')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.admin, load]));

  // La recherche attend une courte pause pendant la frappe
  function typeSearch(v) {
    setQ(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => load(v, cfg).catch(() => setMsg(t('err'))), 300);
  }
  useEffect(() => () => clearTimeout(timer.current), []);

  async function act(fn) {
    setBusy(true); setMsg('');
    setMsg(await runAdmin(fn, () => load(q, cfg), t('err')));
    setBusy(false);
  }

  // Changer de tri ou de filtre recharge la liste depuis le début
  function pick(kind, v) {
    const c = { ...cfg, [kind]: v };
    setCfg(c); setUsers(null);
    load(q, c).catch(() => setMsg(t('err')));
  }

  // Charger la suite de la liste (50 de plus)
  async function loadMore() {
    setBusy(true); setMsg('');
    try {
      const r = await api.adminUsers(q, { sort: cfg.sort, f: cfg.f, days: cfg.days, offset: (users || []).length });
      setUsers((l) => [...(l || []), ...(r.users || [])]);
      setMore(!!r.more);
    } catch { setMsg(t('err')); }
    setBusy(false);
  }

  return (
    <AdminGate title={t('users')}>
      <KeyboardScroll style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + bottomInset }} keyboardShouldPersistTaps="handled">
        <TextInput value={q} onChangeText={typeSearch} placeholder={t('search')} placeholderTextColor={colors.muted} keyboardType="number-pad"
          style={[s.input, al]} />
        <View style={[s.fGrid, row]}>
          {SORTS.map((k) => (
            <Pressable key={'s' + k} style={[s.fCell, cfg.sort === k && s.on]} onPress={() => pick('sort', k)}>
              <Text style={[s.fTxt, cfg.sort === k && s.onTxt]} numberOfLines={2}>{k === 'new' ? ut.sortNew : k === 'ads' ? ut.sortAds : ut.sortName}</Text>
            </Pressable>
          ))}
        </View>
        <View style={[s.fGrid, row]}>
          {FILTERS.map((k) => (
            <Pressable key={'f' + k} style={[s.fCell, cfg.f === k && s.on]} onPress={() => pick('f', k)}>
              <Text style={[s.fTxt, cfg.f === k && s.onTxt]} numberOfLines={2}>{(k === '' ? ut.all : ut[k]) + cnt(k)}</Text>
            </Pressable>
          ))}
        </View>
        <View style={[s.fGrid, row]}>
          {PERIODS.map((k) => (
            <Pressable key={'p' + k} style={[s.fCell, cfg.days === k && s.on]} onPress={() => pick('days', k)}>
              <Text style={[s.fTxt, cfg.days === k && s.onTxt]} numberOfLines={2}>{(k === '' ? ut.all : ut['d' + k]) + cnt(k === '' ? '' : 'd' + k)}</Text>
            </Pressable>
          ))}
        </View>
        {!!msg && <Text style={[s.msg, al]}>{msg}</Text>}
        {!users && <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />}
        {users && users.length === 0 && <Text style={[s.muted, al]}>{t('noUser')}</Text>}
        {(users || []).map((u) => (
          <View key={u.id} style={s.card}>
            <View style={[s.between, row]}>
              <Text style={[s.b, { flexShrink: 1 }, al]}>{u.name}{u.blocked ? '  · ' + t('blocked') : ''}</Text>
              <Text style={s.muted}>{ltr('+222 ' + u.phone)}</Text>
            </View>
            <Text style={[s.muted, al]}>{t('adsN', { n: u.ads || 0 })}</Text>
            <View style={[s.btns, row]}>
              {/* Profil, annonces et boutique (si elle existe) : même page que pour un vendeur */}
              <Pressable disabled={busy} style={s.btn} onPress={() => router.push('/vendeur/' + u.id)}>
                <Text style={s.btnTxt}>{ut.profile}</Text>
              </Pressable>
              <Pressable disabled={busy} style={[s.btn, u.verified && s.on]} onPress={() => act(() => api.adminVerify(u.id, !u.verified))}>
                <Text style={[s.btnTxt, u.verified && s.onTxt]}>{u.verified ? '✓ ' + t('verified') + ' · ' + t('unverify') : t('verify')}</Text>
              </Pressable>
              {u.id !== user.id && (
                <Pressable disabled={busy} style={[s.btn, u.role === 'recruiter' && s.on]} onPress={() => act(() => api.adminRole(u.id, u.role === 'recruiter' ? '' : 'recruiter'))}>
                  <Text style={[s.btnTxt, u.role === 'recruiter' && s.onTxt]}>{u.role === 'recruiter' ? t('recruiterOn') : t('recruiterSet')}</Text>
                </Pressable>
              )}
              <Pressable disabled={busy} style={s.btn} onPress={() => { setPwFor(pwFor === u.id ? null : u.id); setPw(''); }}>
                <Text style={s.btnTxt}>{t('pw')}</Text>
              </Pressable>
              {u.id !== user.id && (
                <Pressable disabled={busy} style={[s.btn, !u.blocked && s.danger]} onPress={() => ask(t('confirmBlock'), '', [
                  { text: t('cancel'), style: 'cancel' },
                  { text: 'OK', style: 'destructive', onPress: () => act(() => api.adminBlock(u.id, !u.blocked)) },
                ])}>
                  <Text style={[s.btnTxt, !u.blocked && s.btnTxtW]}>{u.blocked ? t('unblock') : t('block')}</Text>
                </Pressable>
              )}
              {/* Supprimer le compte : double confirmation, jamais pour soi ni pour un autre administrateur */}
              {u.id !== user.id && u.role !== 'admin' && (
                <Pressable disabled={busy} style={[s.btn, s.danger]} onPress={() => ask(t('confirmDelUser'), t('confirmDelUser2'), [
                  { text: t('cancel'), style: 'cancel' },
                  { text: t('delUser'), style: 'destructive', onPress: () => act(async () => { await api.adminDeleteUser(u.id); setUsers((l) => (l || []).filter((x) => x.id !== u.id)); }) },
                ])}>
                  <Text style={[s.btnTxt, s.btnTxtW]}>{t('delUser')}</Text>
                </Pressable>
              )}
            </View>
            {pwFor === u.id && (
              <View style={[s.btns, row]}>
                <TextInput value={pw} onChangeText={(v) => setPw(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" maxLength={4}
                  placeholder="0000" placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
                <Pressable disabled={busy} style={[s.btn, s.on]} onPress={() => {
                  if (!/^\d{4}$/.test(pw)) { setMsg(t('pwHelp')); return; }
                  act(async () => { await api.adminPassword(u.id, pw); setPwFor(null); setPw(''); });
                }}>
                  <Text style={s.onTxt}>{t('pwSave')}</Text>
                </Pressable>
              </View>
            )}
          </View>
        ))}
        {more && (
          <Pressable disabled={busy} style={[s.btn, s.on, { alignSelf: 'center' }]} onPress={loadMore}>
            <Text style={[s.btnTxt, s.onTxt]}>{ut.more}</Text>
          </Pressable>
        )}
      </KeyboardScroll>
    </AdminGate>
  );
}

const s = StyleSheet.create({
  msg: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  muted: { color: colors.muted, fontSize: 14 },
  b: { fontSize: 15, fontWeight: '700', color: colors.text },
  card: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 6 },
  between: { justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  btns: { flexWrap: 'wrap', gap: 8, marginTop: 4 },
  btn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  btnTxt: { fontSize: 13, fontWeight: '700', color: colors.text },
  fGrid: { flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  fCell: { width: '23.5%', alignItems: 'center', justifyContent: 'center', minHeight: 44, paddingVertical: 6, paddingHorizontal: 3, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  fTxt: { fontSize: 12, fontWeight: '700', color: colors.text, textAlign: 'center' },
  btnTxtW: { fontSize: 13, fontWeight: '700', color: '#fff' },
  danger: { backgroundColor: colors.danger, borderColor: colors.danger },
  on: { backgroundColor: colors.primary, borderColor: colors.primary },
  onTxt: { color: '#fff' },
  input: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: colors.text },
});
