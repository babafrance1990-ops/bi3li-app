// Mon compte : identité, puis les accès regroupés par thème (annonces, activité, découvrir, aide), déconnexion
import SiteLogo from '../../src/components/SiteLogo';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { BadgeCheck, BellRing, Eye, Heart, Info, MapPin, Megaphone, Pencil, Phone, ShieldCheck, Store, Trash2, UserX } from 'lucide-react-native';
import { IconText } from '../../src/components/Icon';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { api, mediaUrl } from '../../src/api';
import { cityName } from '../../src/places';
import { useAlertCount } from '../../src/alerts';
import VerifyBanner from '../../src/components/VerifyBanner';
import { useAuth } from '../../src/auth';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';

// Logo WhatsApp (absent des icônes Lucide)
const WaIcon = ({ size }) => <Ionicons name="logo-whatsapp" size={size} color="#25D366" />;

export default function Compte() {
  const { user, ready, logout } = useAuth();
  const { t, lang, rtl } = useLang(); // la langue se change sur l'accueil (en haut)
  const align = rtl ? { textAlign: 'right' } : null;
  const fresh = useAlertCount();
  const nAlerts = (user?.searches || []).length;
  const ar = lang === 'ar';
  // Numéro WhatsApp de l'équipe Bi3li (réglage du serveur, comme sur le site)
  const [support, setSupport] = useState('');
  useEffect(() => { api.config().then((c) => setSupport(String(c.support || '').replace(/\D/g, ''))).catch(() => {}); }, []);
  const contactWa = () => Linking.openURL('https://wa.me/222' + support.slice(-8) + '?text=' + encodeURIComponent(ar ? 'السلام عليكم، لدي سؤال حول بيعلي.' : 'Bonjour, j’ai une question sur Bi3li.')).catch(() => {});

  // Un accès = un bouton ; un bloc = un titre et ses accès (les blocs vides ne s'affichent pas)
  const Item = ({ Icon, label, onPress, color }) => (
    <Pressable style={s.item} onPress={onPress}>
      <View style={[s.itemRow, rtl && { flexDirection: 'row-reverse' }]}>
        <Icon size={22} color={color || colors.primary} strokeWidth={1.8} />
        <Text style={[s.itemTxt, rtl && { textAlign: 'right' }, color && { color }]}>{label}</Text>
      </View>
      <Text style={s.chev}>{rtl ? '‹' : '›'}</Text>
    </Pressable>
  );
  const Block = ({ title, children }) => (
    <View style={s.block}>
      <Text style={[s.blockTitle, align]}>{title}</Text>
      <View style={s.blockBox}>{children}</View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView contentContainerStyle={[s.wrap, { flex: 0, paddingBottom: 60 }, !user && { justifyContent: 'center', flexGrow: 1 }]}>
      {!ready ? null : user ? (
        <View style={s.card}>
          {user.avatar ? <Image source={mediaUrl(user.avatar)} style={[s.avatar, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]} /> : null}
          <Text style={[s.name, align]}>{user.name}</Text>
          <IconText icon={Phone} rtl={rtl} style={s.line} text={'\u2066' + user.phone + '\u2069'} />
          <IconText icon={BadgeCheck} rtl={rtl} style={[s.line, { color: user.verified ? colors.primaryDark : colors.muted }]}
            text={(user.verified ? t('verifiedNum') : t('notVerified')).replace(' ✓', '')} />
          {user.shop?.name && <IconText icon={Store} rtl={rtl} style={s.line} text={user.shop.name} />}
          {!!user.city && <IconText icon={MapPin} rtl={rtl} style={s.line} text={cityName(user.city, lang)} />}
          <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap: 14, marginTop: 6 }}>
            <Pressable onPress={() => router.push('/profil')}><IconText icon={Pencil} rtl={rtl} size={15} style={s.link} text={ar ? 'تعديل ملفي' : 'Modifier mon profil'} /></Pressable>
            <Pressable onPress={() => router.push('/vendeur/' + user.id)}><IconText icon={Eye} rtl={rtl} size={15} style={s.link} text={ar ? 'صفحتي كما يراها المشترون' : 'Ma page vendeur'} /></Pressable>
          </View>
        </View>
      ) : (
        <>
        <SiteLogo style={{ marginBottom: 18 }} />
        <Pressable style={s.btn} onPress={() => router.push('/connexion')}>
          <Text style={s.btnTxt}>{t('login')}</Text>
        </Pressable>
        </>
      )}

      {user?.admin && (
        <Block title={ar ? 'الإدارة' : 'Administration'}>
          <Item Icon={ShieldCheck} label={ar ? 'لوحة الإدارة' : 'Tableau de bord'} onPress={() => router.push('/admin')} />
        </Block>
      )}

      <VerifyBanner />

      {user && (
        <Block title={ar ? 'إعلاناتي ومتجري' : 'Mes annonces et ma boutique'}>
          <Item Icon={Megaphone} label={ar ? 'إعلاناتي' : 'Mes annonces'} onPress={() => router.push('/mes-annonces')} />
          <Item Icon={Store} label={user.shop ? (ar ? 'متجري: ' : 'Ma boutique : ') + user.shop.name : (ar ? 'افتح متجري (مجاناً)' : 'Ouvrir ma boutique (gratuit)')} onPress={() => router.push('/boutique')} />
        </Block>
      )}

      {user && (
        <Block title={ar ? 'نشاطي' : 'Mon activité'}>
          <Item Icon={Heart} label={(ar ? 'المفضلة' : 'Mes favoris') + (user.favs?.length ? ' (' + user.favs.length + ')' : '')} onPress={() => router.push('/favoris')} />
          <Item Icon={BellRing} label={(ar ? 'تنبيهاتي' : 'Mes alertes') + (nAlerts ? ' (' + nAlerts + ')' : '') + (fresh > 0 ? '  ·  ' + (fresh > 50 ? '50+' : fresh) + ' ' + (ar ? 'جديد' : 'nouvelles') : '')} onPress={() => router.push('/alertes')} />
          <Item Icon={Eye} label={ar ? 'شاهدتها مؤخراً' : 'Vus récemment'} onPress={() => router.push('/vus')} />
        </Block>
      )}

      <Block title={ar ? 'اكتشف' : 'Découvrir'}>
        <Item Icon={Store} label={ar ? 'المتاجر' : 'Boutiques'} onPress={() => router.push('/boutiques')} />
      </Block>

      <Block title={ar ? 'المساعدة والتواصل' : 'Aide et contact'}>
        <Item Icon={Info} label={ar ? 'عن بيعلي' : 'À propos de Bi3li'} onPress={() => router.push('/about')} />
        {!!support && <Item Icon={WaIcon} label={ar ? 'اتصل بنا (واتساب)' : 'Nous contacter (WhatsApp)'} onPress={contactWa} />}
      </Block>

      {user && (
        <Block title={ar ? 'حسابي' : 'Mon compte'}>
          <Item Icon={UserX} label={ar ? 'الأشخاص المحظورون' : 'Personnes bloquées'} onPress={() => router.push('/bloques')} />
          <Item Icon={Trash2} color={colors.danger} label={ar ? 'حذف حسابي' : 'Supprimer mon compte'} onPress={() => router.push('/supprimer-compte')} />
        </Block>
      )}

      {user && (
        <Pressable style={[s.item, s.logout]} onPress={logout}>
          <Text style={[s.itemTxt, { color: colors.danger, textAlign: 'center', flex: 1 }]}>{t('logout')}</Text>
        </Pressable>
      )}
    </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16, gap: 14 },
  card: { backgroundColor: colors.white, borderRadius: radius.l, padding: 18, gap: 6, borderWidth: 1, borderColor: colors.border },
  name: { fontSize: 22, fontWeight: '800', color: colors.text },
  line: { fontSize: 15, color: colors.text },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, padding: 16, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  link: { color: colors.primaryDark, fontWeight: '700', fontSize: 14 },
  avatar: { width: 64, height: 64, borderRadius: 32, marginBottom: 4 },
  block: { gap: 6 },
  blockTitle: { fontSize: 13, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', marginStart: 4 },
  blockBox: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  itemRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemTxt: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  chev: { fontSize: 22, color: colors.muted, marginStart: 8 },
  logout: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, borderBottomWidth: 1, marginTop: 4 },
});
