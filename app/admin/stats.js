// Statistiques de l'appli : totaux, activité sur 14 jours, contacts (7 jours), catégories et villes
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { api } from '../../src/api';
import { adminT } from '../../src/adminShared';
import AdminGate from '../../src/components/AdminGate';
import { useAuth } from '../../src/auth';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';
import { catById } from '../../src/categories';
import { cityName } from '../../src/places';

const L = {
  fr: { title: 'Statistiques', users: 'Inscrits', online: 'Annonces en ligne', sold: 'Annonces vendues', shops: 'Boutiques',
    sellers7: 'Vendeurs actifs (7 j)', talkers7: 'Personnes qui écrivent (7 j)', reported: 'Annonces signalées',
    contacts: 'Contacts (7 j)', call: 'Appels', wa: 'WhatsApp', msg: 'Messages', days: 'Les 14 derniers jours',
    legAds: 'Annonces', legUsers: 'Inscrits', legMsgs: 'Messages', cats: 'Catégories (en ligne)', cities: 'Villes des inscrits', none: 'Pas encore de données.' },
  ar: { title: 'الإحصائيات', users: 'المسجّلون', online: 'إعلانات منشورة', sold: 'إعلانات مباعة', shops: 'المتاجر',
    sellers7: 'بائعون نشطون (7 أيام)', talkers7: 'أشخاص يتراسلون (7 أيام)', reported: 'إعلانات مبلّغ عنها',
    contacts: 'التواصل (7 أيام)', call: 'اتصال', wa: 'واتساب', msg: 'رسائل', days: 'آخر 14 يوماً',
    legAds: 'إعلانات', legUsers: 'مسجلون', legMsgs: 'رسائل', cats: 'الفئات (المنشورة)', cities: 'مدن المسجلين', none: 'لا توجد بيانات بعد.' },
};

const fmt = (n) => (n || 0).toLocaleString('fr-FR');
const dayLabel = (ts) => { const d = new Date(ts); return String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0'); };

export default function Stats() {
  const bottomInset = useSafeAreaInsets().bottom;
  const { user } = useAuth();
  const { lang, rtl } = useLang();
  const t = adminT(lang);
  const k = L[lang];
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const [data, setData] = useState(null);
  const [msg, setMsg] = useState('');

  useFocusEffect(useCallback(() => {
    if (!user?.admin) return;
    api.adminStats().then(setData).catch(() => setMsg(t('err')));
  }, [user?.admin]));

  const tot = data?.totals || {};
  const totals = [[tot.users, k.users], [tot.online, k.online], [tot.sold, k.sold], [tot.shops, k.shops],
    [tot.sellers7, k.sellers7], [tot.talkers7, k.talkers7], [tot.reported, k.reported]];
  // échelle commune pour les barres des 14 jours
  const maxDay = Math.max(1, ...(data?.days || []).flatMap((d) => [d.ads, d.users, d.msgs]));
  const maxCat = Math.max(1, ...(data?.cats || []).map((c) => c.n));
  const bar = (n, color) => <View style={[s.barBox]}><View style={[s.bar, { width: Math.max(2, (n / maxDay) * 100) + '%', backgroundColor: color }]} /></View>;

  return (
    <AdminGate title={k.title}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + bottomInset }}>
        {!!msg && <Text style={[s.msg, al]}>{msg}</Text>}
        {!data && !msg && <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} />}

        {data && (
          <>
            <View style={s.grid}>
              {totals.map(([n, l]) => (
                <View key={l} style={s.card}>
                  <Text style={s.big}>{fmt(n)}</Text>
                  <Text style={[s.small, al]}>{l}</Text>
                </View>
              ))}
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.contacts}</Text>
              <View style={[s.contacts, row]}>
                {[['call', k.call], ['wa', k.wa], ['msg', k.msg]].map(([key, l]) => (
                  <View key={key} style={s.cChip}>
                    <Text style={s.cN}>{fmt((data.contacts || {})[key])}</Text>
                    <Text style={s.small}>{l}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.days}</Text>
              <View style={[s.legend, row]}>
                <Text style={[s.leg, { color: colors.primary }]}>■ {k.legAds}</Text>
                <Text style={[s.leg, { color: '#F2B705' }]}>■ {k.legUsers}</Text>
                <Text style={[s.leg, { color: '#2563EB' }]}>■ {k.legMsgs}</Text>
              </View>
              {data.days.map((d) => (
                <View key={d.t} style={[s.dayRow, row]}>
                  <Text style={s.dayLbl}>{dayLabel(d.t)}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    {bar(d.ads, colors.primary)}
                    {bar(d.users, '#F2B705')}
                    {bar(d.msgs, '#2563EB')}
                  </View>
                  <Text style={s.dayN}>{d.ads}·{d.users}·{d.msgs}</Text>
                </View>
              ))}
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.cats}</Text>
              {(data.cats || []).length === 0 && <Text style={[s.small, al]}>{k.none}</Text>}
              {(data.cats || []).map((c) => (
                <View key={c.cat} style={[s.catRow, row]}>
                  <Text style={[s.catName, al]} numberOfLines={1}>{(catById(c.cat) || {})[lang] || c.cat || '—'}</Text>
                  <View style={s.catBarBox}><View style={[s.catBar, { width: (c.n / maxCat) * 100 + '%' }]} /></View>
                  <Text style={s.dayN}>{fmt(c.n)}</Text>
                </View>
              ))}
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.cities}</Text>
              {(data.cities || []).length === 0 && <Text style={[s.small, al]}>{k.none}</Text>}
              {(data.cities || []).map((c) => (
                <View key={c.city} style={[s.catRow, row]}>
                  <Text style={[s.catName, al]} numberOfLines={1}>{cityName(c.city, lang)}</Text>
                  <Text style={s.dayN}>{fmt(c.n)}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </AdminGate>
  );
}

const s = StyleSheet.create({
  msg: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { flexGrow: 1, flexBasis: '30%', backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, alignItems: 'center', gap: 4 },
  big: { fontSize: 22, fontWeight: '800', color: colors.primaryDark },
  small: { fontSize: 12, color: colors.muted, textAlign: 'center' },
  panel: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 8 },
  h: { fontSize: 15, fontWeight: '800', color: colors.text },
  contacts: { gap: 8 },
  cChip: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.s || 8, padding: 10, alignItems: 'center', gap: 2 },
  cN: { fontSize: 18, fontWeight: '800', color: colors.primary },
  legend: { gap: 12, flexWrap: 'wrap' },
  leg: { fontSize: 12, fontWeight: '700' },
  dayRow: { alignItems: 'center', gap: 8 },
  dayLbl: { width: 44, fontSize: 12, color: colors.muted },
  dayN: { minWidth: 60, fontSize: 12, color: colors.muted, textAlign: 'right' },
  barBox: { height: 6, backgroundColor: colors.bg, borderRadius: 3, overflow: 'hidden' },
  bar: { height: 6, borderRadius: 3 },
  catRow: { alignItems: 'center', gap: 8 },
  catName: { width: 110, fontSize: 13, color: colors.text, fontWeight: '600' },
  catBarBox: { flex: 1, height: 8, backgroundColor: colors.bg, borderRadius: 4, overflow: 'hidden' },
  catBar: { height: 8, backgroundColor: colors.primary, borderRadius: 4 },
});
