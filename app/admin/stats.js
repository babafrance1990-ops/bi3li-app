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
    legAds: 'Annonces', legUsers: 'Inscrits', legMsgs: 'Messages', cats: 'Catégories (en ligne)', cities: 'Villes des inscrits', none: 'Pas encore de données.',
    funnel: 'Entonnoir', fReg: 'Inscrits', fPost: 'Ont publié', fCont: 'Ont reçu un contact', fSold: 'Ont vendu',
    convRate: 'Taux de contact', convSub: 'contacts ÷ vues (annonces en ligne)', topRate: 'Annonces qui convertissent le mieux (10 vues min.)', views: 'vues', contactsL: 'contacts',
    searches: 'Recherches sans résultat (30 j)', noSearch: 'Aucune recherche sans résultat.',
    sales: 'Ventes', sPub: 'Annonces publiées', sSold: 'Annonces vendues', sRate: 'Taux de vente', sDays: 'Délai moyen avant la vente',
    ret: 'Rétention à 7 jours', retSub: 'inscrits de plus de 7 j revenus depuis', resp: 'Première réponse du vendeur', respSub: 'conversations (30 j)',
    min: 'min', h: 'h', jours: 'j', pct: (a, b) => (b ? Math.round((a / b) * 100) + ' %' : '—') },
  ar: { title: 'الإحصائيات', users: 'المسجّلون', online: 'إعلانات منشورة', sold: 'إعلانات مباعة', shops: 'المتاجر',
    sellers7: 'بائعون نشطون (7 أيام)', talkers7: 'أشخاص يتراسلون (7 أيام)', reported: 'إعلانات مبلّغ عنها',
    contacts: 'التواصل (7 أيام)', call: 'اتصال', wa: 'واتساب', msg: 'رسائل', days: 'آخر 14 يوماً',
    legAds: 'إعلانات', legUsers: 'مسجلون', legMsgs: 'رسائل', cats: 'الفئات (المنشورة)', cities: 'مدن المسجلين', none: 'لا توجد بيانات بعد.',
    funnel: 'مسار المستخدم', fReg: 'المسجّلون', fPost: 'نشروا إعلاناً', fCont: 'تلقّوا تواصلاً', fSold: 'باعوا', 
    convRate: 'نسبة التواصل', convSub: 'التواصل ÷ المشاهدات (الإعلانات المنشورة)', topRate: 'أفضل الإعلانات تحويلاً (10 مشاهدات على الأقل)', views: 'مشاهدة', contactsL: 'تواصل',
    searches: 'بحث بدون نتائج (30 يوماً)', noSearch: 'لا توجد عمليات بحث بدون نتائج.',
    sales: 'المبيعات', sPub: 'إعلانات منشورة', sSold: 'إعلانات مباعة', sRate: 'نسبة البيع', sDays: 'متوسط المدة قبل البيع',
    ret: 'الاحتفاظ بالمستخدمين (7 أيام)', retSub: 'مسجّلون منذ أكثر من 7 أيام عادوا', resp: 'أول ردّ من البائع', respSub: 'محادثات (30 يوماً)',
    min: 'د', h: 'س', jours: 'يوم', pct: (a, b) => (b ? Math.round((a / b) * 100) + ' %' : '—') },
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
  const [ov, setOv] = useState(null); // compteurs du jour (anciens chiffres de l'accueil admin)
  const [msg, setMsg] = useState('');

  useFocusEffect(useCallback(() => {
    if (!user?.admin) return;
    api.adminStats().then(setData).catch(() => setMsg(t('err')));
    api.adminOverview().then((o) => setOv(o.counts || {})).catch(() => {});
  }, [user?.admin]));

  const today = [[ov?.users, t('total')], [ov?.users24, t('new24')], [ov?.online, t('online')], [ov?.ads24, t('ads24')], [ov?.msgs24, t('msgs24')]];

  const tot = data?.totals || {};
  const f = data?.funnel || {};
  const cv = data?.conv || {};
  const sl = data?.sales || {};
  const rt = data?.retention || {};
  const rp = data?.response || {};
  const respText = rp.ms != null ? (rp.ms < 3600000 ? Math.round(rp.ms / 60000) + ' ' + k.min : (Math.round((rp.ms / 3600000) * 10) / 10) + ' ' + k.h) : '—';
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
              {today.map(([n, l]) => (
                <View key={l} style={s.card}>
                  <Text style={s.big}>{fmt(n)}</Text>
                  <Text style={[s.small, al]}>{l}</Text>
                </View>
              ))}
            </View>

            <View style={s.grid}>
              {totals.map(([n, l]) => (
                <View key={l} style={s.card}>
                  <Text style={s.big}>{fmt(n)}</Text>
                  <Text style={[s.small, al]}>{l}</Text>
                </View>
              ))}
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.funnel}</Text>
              {[[f.registered, k.fReg], [f.posted, k.fPost], [f.contacted, k.fCont], [f.sold, k.fSold]].map(([n, l]) => (
                <View key={l} style={[s.catRow, row]}>
                  <Text style={[s.catName, al]} numberOfLines={1}>{l}</Text>
                  <View style={s.catBarBox}><View style={[s.catBar, { width: k.pct(n, f.registered) === '—' ? '0%' : Math.max(2, (n / (f.registered || 1)) * 100) + '%' }]} /></View>
                  <Text style={s.dayN}>{fmt(n)} · {k.pct(n, f.registered)}</Text>
                </View>
              ))}
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.convRate}</Text>
              <Text style={[s.big, al]}>{k.pct(cv.contacts, cv.views)}</Text>
              <Text style={[s.small, al]}>{k.convSub} · {fmt(cv.views)} {k.views} · {fmt(cv.contacts)} {k.contactsL}</Text>
              {(data.topRate || []).length > 0 && <Text style={[s.small, al, { marginTop: 4, fontWeight: '700' }]}>{k.topRate}</Text>}
              {(data.topRate || []).map((a, i) => (
                <View key={i} style={[s.catRow, row]}>
                  <Text style={[s.catName, al, { width: undefined, flex: 1 }]} numberOfLines={1}>{a.title || '—'}</Text>
                  <Text style={s.dayN}>{k.pct(a.contacts, a.views)} · {a.contacts}/{a.views}</Text>
                </View>
              ))}
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.searches}</Text>
              {(data.searches || []).length === 0 && <Text style={[s.small, al]}>{k.noSearch}</Text>}
              {(data.searches || []).map((x, i) => (
                <View key={i} style={[s.catRow, row]}>
                  <Text style={[s.catName, al, { width: undefined, flex: 1 }]} numberOfLines={1}>{x.q}</Text>
                  <Text style={s.dayN}>{fmt(x.n)}</Text>
                </View>
              ))}
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.sales}</Text>
              <View style={[s.contacts, row]}>
                <View style={s.cChip}><Text style={s.cN}>{fmt(sl.published)}</Text><Text style={s.small}>{k.sPub}</Text></View>
                <View style={s.cChip}><Text style={s.cN}>{fmt(sl.sold)}</Text><Text style={s.small}>{k.sSold}</Text></View>
              </View>
              <Text style={[s.small, al]}>{k.sRate}: {k.pct(sl.sold, sl.published)} · {k.sDays}: {sl.avgDays != null ? (Math.round(sl.avgDays * 10) / 10) + ' ' + k.jours : '—'}</Text>
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.ret}</Text>
              <Text style={[s.big, al]}>{k.pct(rt.back, rt.base)}</Text>
              <Text style={[s.small, al]}>{fmt(rt.back)} / {fmt(rt.base)} {k.retSub}</Text>
            </View>

            <View style={s.panel}>
              <Text style={[s.h, al]}>{k.resp}</Text>
              <Text style={[s.big, al]}>{respText}</Text>
              <Text style={[s.small, al]}>{fmt(rp.n)} {k.respSub}</Text>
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
