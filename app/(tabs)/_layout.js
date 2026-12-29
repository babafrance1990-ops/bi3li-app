// Barre d'onglets en bas : Accueil, Recherche, Déposer, Messages, Mon compte
import { Tabs, usePathname } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import CirclePlus from 'lucide-react-native/icons/circle-plus';
import CircleUser from 'lucide-react-native/icons/circle-user';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import House from 'lucide-react-native/icons/house';
import MessageCircleMore from 'lucide-react-native/icons/message-circle-more';
import Search from 'lucide-react-native/icons/search';
import AddTabButton from '../../src/components/AddTabButton';
import { useAlertCount } from '../../src/alerts';
import { useConvs } from '../../src/chat';
import { useLang } from '../../src/i18n';
import { colors } from '../../src/theme';

// Bouton « Déposer » : caché pendant le dépôt (adresse /deposer), visible partout ailleurs
function DeposerTab(props) {
  const path = usePathname() || '';
  const { t } = useLang();
  if (path.startsWith('/deposer')) return (
    <View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 6 }}>
      <CirclePlus size={24} color={colors.primary} strokeWidth={2.2} />
      <Text style={{ fontSize: 12, color: colors.primary, marginTop: 2 }}>{t('post')}</Text>
    </View>
  );
  // Sur les reels : à plat, mais toujours cliquable pour ouvrir le dépôt
  if (path.startsWith('/reels')) return (
    <Pressable {...props} style={[props.style, { alignItems: 'center', justifyContent: 'center', paddingTop: 6 }]} accessibilityRole="button" accessibilityLabel={t('post')}>
      <CirclePlus size={24} color={colors.primary} strokeWidth={2.2} />
      <Text style={{ fontSize: 12, color: colors.primary, marginTop: 2 }}>{t('post')}</Text>
    </Pressable>
  );
  return <AddTabButton {...props} />;
}

// Icônes Lucide en traits ; trait plus épais et léger remplissage quand l'onglet est ouvert
const icon = (Comp) => ({ color, focused }) => <Comp size={24} color={color} strokeWidth={focused ? 2.3 : 1.8} fill={focused ? color + '22' : 'none'} />;

// Onglets dans l'ordre français (l'arabe inverse la liste)
const TABS = [
  { name: 'index', options: (lang, t) => ({ title: t('home'), headerShown: false, tabBarIcon: icon(House) }) },
  { name: 'reels', options: (lang) => ({ title: lang === 'ar' ? 'ريلز' : 'Reels', headerShown: false, tabBarIcon: icon(Clapperboard) }) },
  { name: 'deposer', options: (lang, t) => ({ title: t('post'), tabBarIcon: icon(CirclePlus), tabBarButton: (props) => <DeposerTab {...props} /> }) },
  { name: 'recherche', options: (lang) => ({ title: lang === 'ar' ? 'بحث' : 'Recherche', headerShown: false, tabBarIcon: icon(Search) }) },
  // Messages : accessibles depuis Mon compte, plus dans la barre du bas
  { name: 'messages', options: (lang, t) => ({ href: null, title: t('messages'), tabBarIcon: icon(MessageCircleMore) }) },
  { name: 'compte', options: (lang, t, fresh) => ({ title: t('account'), tabBarIcon: icon(CircleUser), tabBarBadge: fresh > 0 ? (fresh > 50 ? '50+' : fresh) : undefined }) },
];

export default function TabsLayout() {
  const { t, lang } = useLang();
  const { unread } = useConvs(60000); // pastille rouge sur « Messages »
  const fresh = useAlertCount();       // pastille sur « Mon compte » : nouvelles annonces de mes alertes
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary, headerTitleAlign: 'center', sceneStyle: { backgroundColor: colors.bg }, headerTransparent: false, headerStyle: { backgroundColor: colors.white } }}>
      {/* En arabe, l'ordre des onglets est inversé : Accueil à droite */}
      {(lang === 'ar' ? [...TABS].reverse() : TABS).map((tb) => <Tabs.Screen key={tb.name} name={tb.name} options={tb.options(lang, t, fresh)} />)}
    </Tabs>
  );
}
