// Mon compte : identité, puis les accès regroupés par thème (annonces, activité, découvrir, aide), déconnexion
import SiteLogo from '../../src/components/SiteLogo';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import Bell from 'lucide-react-native/icons/bell';
import Languages from 'lucide-react-native/icons/languages';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import Eye from 'lucide-react-native/icons/eye';
import Heart from 'lucide-react-native/icons/heart';
import Info from 'lucide-react-native/icons/info';
import Megaphone from 'lucide-react-native/icons/megaphone';
import MessageCircleMore from 'lucide-react-native/icons/message-circle-more';
import Settings from 'lucide-react-native/icons/settings';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import Store from 'lucide-react-native/icons/store';
import Trash2 from 'lucide-react-native/icons/trash-2';
import UserX from 'lucide-react-native/icons/user-x';
import Users from 'lucide-react-native/icons/users';
import FilePenLine from 'lucide-react-native/icons/file-pen-line';
import { IconText } from '../../src/components/Icon';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { api, mediaUrl } from '../../src/api';
import { cityName } from '../../src/places';
import VerifyBanner from '../../src/components/VerifyBanner';
import { useAuth } from '../../src/auth';
import { useAlertCount } from '../../src/alerts';
import { useConvs } from '../../src/chat';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';

// Logo WhatsApp (absent des icônes Lucide)

export default function Compte() {
  const { user, ready, logout } = useAuth();
  const { t, lang, rtl, setLang } = useLang(); // langue : ligne « Langue » dans les réglages du compte
  const align = rtl ? { textAlign: 'right' } : null;
  const rowS = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const ar = lang === 'ar';
  const { unread } = useConvs(20000);
  const fresh = useAlertCount(); // nouvelles annonces de mes alertes (même pastille que sur l'onglet « Mon compte »)
  // Démo de la future vérification : interrupteur local seulement, rien n'est enregistré sur le compte
  const [demoVerified, setDemoVerified] = useState(false);
  // « Paramètres et aide » : replié par défaut
  const [more, setMore] = useState(false);
  // Numéro WhatsApp de l'équipe Bi3li (réglage du serveur, comme sur le site)

  // Un accès = un bouton ; un bloc = un titre et ses accès (les blocs vides ne s'affichent pas)
  const Item = ({ Icon, label, onPress, color, count }) => (
    <Pressable style={s.item} onPress={onPress}>
      <View style={[s.itemRow, rtl && { flexDirection: 'row-reverse' }]}>
        <Icon size={22} color={color || colors.primary} strokeWidth={1.8} />
        <Text style={[s.itemTxt, rtl && { textAlign: 'right' }, color && { color }]}>{label}</Text>
        {count > 0 && <View style={s.count}><Text style={s.countTxt}>{count > 50 ? '50+' : count}</Text></View>}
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
        // Une seule carte qui fait bouton : photo (ou initiale), nom, numéro et « vérifié » → modifier mon profil
        <Pressable onPress={() => router.push('/profil')} style={({ pressed }) => [s.card, rowS, pressed && { opacity: 0.85 }]}>
          {user.avatar ? <Image source={mediaUrl(user.avatar)} style={s.avatar} />
            : <View style={[s.avatar, s.initial]}><Text style={s.initialTxt}>{String(user.name || '?').trim().charAt(0).toUpperCase()}</Text></View>}
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[s.name, align]} numberOfLines={1}>{user.name}</Text>
            <Text style={[s.line, align]}>{'\u2066+222 ' + String(user.phone).replace(/(\d{2})(?=\d)/g, '$1 ') + '\u2069'}</Text>
            <IconText icon={BadgeCheck} rtl={rtl} size={14} style={[s.small, { color: user.verified ? colors.primaryDark : colors.muted }]}
              text={(user.verified ? t('verifiedNum') : t('notVerified')).replace(' ✓', '')} />
          </View>
          <Text style={s.chev}>{rtl ? '‹' : '›'}</Text>
        </Pressable>
      ) : (
        <>
        <SiteLogo style={{ marginBottom: 18 }} />
        <Pressable style={s.btn} onPress={() => router.push('/connexion')}>
          <Text style={s.btnTxt}>{t('login')}</Text>
        </Pressable>
        </>
      )}

      {/* Recruteur (جالب بائعين) : accès direct à sa page, comme sur le site */}
      {user?.recruiter && !user?.admin && (
        <Block title={ar ? 'جلب البائعين' : 'Recrutement'}>
          <Item Icon={Users} label={ar ? 'جلب البائعين' : 'Recruter des vendeurs'} onPress={() => router.push('/admin/recruit')} />
          {/* Publier pour n'importe quel numéro (le compte du vendeur est créé s'il n'existe pas) */}
          <Item Icon={FilePenLine} label={ar ? 'النشر لرقم بائع' : 'Publier pour un numéro'} onPress={() => router.push('/admin/publish')} />
        </Block>
      )}

      {user?.admin && (
        <Block title={ar ? 'الإدارة' : 'Administration'}>
          <Item Icon={ShieldCheck} label={ar ? 'لوحة الإدارة' : 'Tableau de bord'} onPress={() => router.push('/admin')} />
        </Block>
      )}

      <VerifyBanner />

      {user && (
        <View style={s.blockBox}>
          <Item Icon={Store} label={user?.shop ? (ar ? 'متجري: ' : 'Ma boutique : ') + user.shop.name : (ar ? 'افتح متجري (مجاناً)' : 'Ouvrir ma boutique (gratuit)')} onPress={() => router.push('/boutique')} />
          <Item Icon={Megaphone} label={ar ? 'إعلاناتي ومتجري' : 'Mes annonces et ma boutique'} onPress={() => router.push('/mon-espace')} />
          <Item Icon={MessageCircleMore} label={ar ? 'الرسائل' : 'Messages'} count={unread} onPress={() => router.push('/mes-messages')} />
          <Item Icon={Heart} label={ar ? 'المفضلة' : 'Mes favoris'} onPress={() => router.push('/favoris-compte')} />
          <Item Icon={Bell} label={ar ? 'عمليات البحث والتنبيهات' : 'Mes recherches et alertes'} count={fresh} onPress={() => router.push('/alertes')} />
        </View>
      )}

      {/* Visiteur : boutiques et contact, sans les réglages du compte */}
      {!user && (
        <Block title={ar ? 'المزيد' : 'Plus'}>
          <Item Icon={Store} label={ar ? 'المتاجر' : 'Boutiques'} onPress={() => router.push('/boutiques')} />
          <Item Icon={Info} label={ar ? 'عن بيعلي والتواصل معنا' : 'À propos et contact'} onPress={() => router.push('/about')} />
        </Block>
      )}

      {/* Connecté : les réglages sont repliés par défaut pour garder l'écran simple */}
      {user && (
        <View style={s.blockBox}>
          <Pressable style={s.item} onPress={() => setMore((m) => !m)}>
            <View style={[s.itemRow, rtl && { flexDirection: 'row-reverse' }]}>
              <Settings size={22} color={colors.primary} strokeWidth={1.8} />
              <Text style={[s.itemTxt, rtl && { textAlign: 'right' }]}>{ar ? 'الإعدادات والمساعدة' : 'Paramètres et aide'}</Text>
            </View>
            <Text style={[s.chev, { transform: [{ rotate: more ? (rtl ? '-90deg' : '90deg') : '0deg' }] }]}>{rtl ? '‹' : '›'}</Text>
          </Pressable>
          {more && (
            <>
              <View style={[s.item, rowS]}>
                <View style={[s.itemRow, rtl && { flexDirection: 'row-reverse' }]}>
                  <BadgeCheck size={22} color={colors.primary} strokeWidth={1.8} />
                  <Text style={[s.itemTxt, rtl && { textAlign: 'right' }]}>{ar ? 'حساب موثّق (تجربة)' : 'Compte vérifié (démo)'}</Text>
                </View>
                <Switch value={demoVerified} onValueChange={setDemoVerified} trackColor={{ true: colors.primary }} />
              </View>
              <Item Icon={Info} label={ar ? 'عن بيعلي والتواصل معنا' : 'À propos et contact'} onPress={() => router.push('/about')} />
              <Item Icon={Languages} label={ar ? 'اللغة : العربية' : 'Langue : Français'} onPress={() => setLang(ar ? 'fr' : 'ar')} />
              <Item Icon={UserX} label={ar ? 'الأشخاص المحظورون' : 'Personnes bloquées'} onPress={() => router.push('/bloques')} />
              <Item Icon={Trash2} color={colors.danger} label={ar ? 'حذف حسابي' : 'Supprimer mon compte'} onPress={() => router.push('/supprimer-compte')} />
            </>
          )}
        </View>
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
  card: { backgroundColor: colors.white, borderRadius: radius.l, padding: 16, gap: 14, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  line: { fontSize: 15, color: colors.text },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, padding: 16, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  link: { color: colors.primaryDark, fontWeight: '700', fontSize: 14 },
  avatar: { width: 58, height: 58, borderRadius: 29 },
  initial: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  initialTxt: { color: '#fff', fontSize: 24, fontWeight: '800' },
  small: { fontSize: 13 },
  block: { gap: 6 },
  blockTitle: { fontSize: 13, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', marginStart: 4 },
  blockBox: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  itemRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemTxt: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  chev: { fontSize: 22, color: colors.muted, marginStart: 8 },
  count: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  countTxt: { color: '#fff', fontWeight: '800', fontSize: 13 },
  logout: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, borderBottomWidth: 1, marginTop: 4 },
});
