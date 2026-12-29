// Liste des conversations, comme sur le site : la plus récente en haut, pastille verte = messages non lus
import SiteLogo from '../../src/components/SiteLogo';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { mediaUrl } from '../../src/api';
import { useAuth } from '../../src/auth';
import { shortTime, useConvs } from '../../src/chat';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';
import Check from 'lucide-react-native/icons/check';
import MessageCircleMore from 'lucide-react-native/icons/message-circle-more';
import ShoppingCart from 'lucide-react-native/icons/shopping-cart';
import Tag from 'lucide-react-native/icons/tag';
import { Badge, Ic, IconText } from '../../src/components/Icon';

const T = {
  fr: { login: 'Connectez-vous pour parler avec les vendeurs et les acheteurs.', loginBtn: 'Se connecter / Créer un compte',
    empty: 'Aucun message pour l’instant', emptyTip: 'Sur une annonce, touchez « Message » pour écrire au vendeur.',
    you: 'Vous : ', photo: 'Photo', buying: 'Achat', selling: 'Vente', err: 'Connexion impossible',
    f_all: 'Tout', f_unread: 'Non lus', f_buy: 'Mes achats', f_sell: 'Mes ventes', none: 'Aucune conversation dans ce filtre.' },
  ar: { login: 'سجّل الدخول للتحدث مع البائعين والمشترين.', loginBtn: 'تسجيل الدخول / إنشاء حساب',
    empty: 'لا توجد رسائل بعد', emptyTip: 'في أي إعلان، اضغط «رسالة» لمراسلة البائع.',
    you: 'أنت: ', photo: 'صورة', buying: 'شراء', selling: 'بيع', err: 'تعذّر الاتصال',
    f_all: 'الكل', f_unread: 'غير مقروءة', f_buy: 'مشترياتي', f_sell: 'مبيعاتي', none: 'لا توجد محادثات في هذا التصنيف.' },
};

export default function Messages() {
  const { user } = useAuth();
  const { lang, rtl } = useLang();
  const t = (k) => T[lang][k];
  const { convs, error, refresh } = useConvs(8000);
  const [refreshing, setRefreshing] = useState(false);
  // Filtres comme sur le site : tout, non lus, mes achats, mes ventes
  const [filt, setFilt] = useState('all');
  const shown = (convs || []).filter((c) => (filt === 'unread' ? c.unread > 0 : filt === 'buy' ? c.buyer !== false : filt === 'sell' ? c.buyer === false : true));
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };

  if (!user) {
    return (
      <View style={s.center}>
        <SiteLogo />
        <Text style={s.muted}>{t('login')}</Text>
        <Pressable style={s.btn} onPress={() => router.push('/connexion')}><Text style={s.btnTxt}>{t('loginBtn')}</Text></Pressable>
      </View>
    );
  }

  return (
    <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
      data={shown}
      keyExtractor={(c) => c.id}
      contentContainerStyle={{ paddingBottom: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.primary]}
        onRefresh={() => { setRefreshing(true); refresh().catch(() => {}).finally(() => setRefreshing(false)); }} />}
      ListHeaderComponent={(
        <>
          {error && !convs ? <Text style={[s.err]}>{t('err')}</Text> : null}
          {(convs || []).length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[s.chips, row]}>
              {['all', 'unread', 'buy', 'sell'].map((k) => {
                const on = filt === k;
                const n = k === 'unread' ? (convs || []).filter((c) => c.unread > 0).length : 0;
                return (
                  <Pressable key={k} onPress={() => setFilt(k)} style={[s.chip, row, on && s.chipOn]}>
                    {on && <Check size={14} color="#fff" strokeWidth={3} />}
                    <Text style={[s.chipTxt, on && { color: '#fff' }]}>{t('f_' + k)}{n ? ' (' + n + ')' : ''}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </>
      )}
      ListEmptyComponent={convs && convs.length > 0 ? <Text style={[s.muted, { textAlign: 'center', marginTop: 30 }]}>{t('none')}</Text> : convs ? (
        <View style={s.center}>
          <Badge as={MessageCircleMore} />
          <Text style={s.emptyT}>{t('empty')}</Text>
          <Text style={s.muted}>{t('emptyTip')}</Text>
        </View>
      ) : null}
      renderItem={({ item: c }) => {
        const last = c.msgs[c.msgs.length - 1] || {};
        const preview = (last.me ? t('you') : '') + (last.txt || (last.img ? t('photo') : ''));
        // titre de l'annonce en premier ; sans titre, le début de la description
        const headline = (c.adTitle || '').trim() || (c.adDesc || '').trim() || c.title || '';
        return (
          <Pressable style={({ pressed }) => [s.item, row, pressed && { backgroundColor: colors.bg }]} onPress={() => router.push('/conversation/' + c.id)}>
            {c.adPhoto
              ? <Image source={mediaUrl(c.adPhoto)} style={s.thumb} contentFit="cover" />
              : <View style={[s.thumb, s.thumbEmpty]}><Ic as={c.buyer ? ShoppingCart : Tag} size={26} color={colors.muted} /></View>}
            <View style={{ flex: 1, gap: 2 }}>
              <View style={[row, { justifyContent: 'space-between', gap: 8 }]}>
                <Text style={[s.name, al, { flex: 1 }]} numberOfLines={1}>{headline}</Text>
                <Text style={[s.time, c.unread > 0 && { color: colors.primary, fontWeight: '700' }]}>{shortTime(c.updated, lang)}</Text>
              </View>
              <View style={[row, { gap: 8, alignItems: 'center' }]}>
                <Text style={[s.preview, al, { flex: 1 }, c.unread > 0 && { color: colors.text, fontWeight: '700' }]} numberOfLines={1}>{preview}</Text>
                {c.unread > 0 && <View style={s.badge}><Text style={s.badgeTxt}>{c.unread}</Text></View>}
              </View>
              <IconText icon={c.buyer ? ShoppingCart : Tag} rtl={rtl} size={13} gap={4} iconColor={colors.muted} style={s.title} numberOfLines={1} text={c.seller} />
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  chips: { gap: 8, paddingHorizontal: 10, paddingTop: 10 },
  chip: { alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipTxt: { fontSize: 14, fontWeight: '700', color: colors.text },
  // une carte par conversation, séparée des autres (comme sur Leboncoin)
  item: { gap: 12, marginHorizontal: 10, marginTop: 8, padding: 12, backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  thumb: { width: 76, height: 76, borderRadius: 10, backgroundColor: '#EEF5F0' },
  thumbEmpty: { alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  time: { fontSize: 12, color: colors.muted },
  title: { fontSize: 13, color: colors.primaryDark },
  preview: { fontSize: 14, color: colors.muted },
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeTxt: { color: '#fff', fontSize: 12, fontWeight: '800' },
  center: { alignItems: 'center', padding: 30, gap: 12, marginTop: 40 },
  emptyT: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, textAlign: 'center', fontSize: 15 },
  err: { color: colors.danger, textAlign: 'center', padding: 10 },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 14, paddingHorizontal: 20 },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
