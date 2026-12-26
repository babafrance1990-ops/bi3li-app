// Barre d'onglets en bas : Accueil, Recherche, Déposer, Messages, Mon compte
import { Tabs, usePathname } from 'expo-router';
import { Text, View } from 'react-native';
import { CirclePlus, CircleUser, Clapperboard, House, MessageCircleMore, Search } from 'lucide-react-native';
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
  return <AddTabButton {...props} />;
}

// Icônes Lucide en traits ; trait plus épais et léger remplissage quand l'onglet est ouvert
const icon = (Comp) => ({ color, focused }) => <Comp size={24} color={color} strokeWidth={focused ? 2.3 : 1.8} fill={focused ? color + '22' : 'none'} />;

export default function TabsLayout() {
  const { t, lang } = useLang();
  const { unread } = useConvs(20000); // pastille rouge sur « Messages »
  const fresh = useAlertCount();       // pastille sur « Mon compte » : nouvelles annonces de mes alertes
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary, headerTitleAlign: 'center', ...(lang === 'ar' ? { tabBarStyle: { flexDirection: 'row-reverse' } } : {}), sceneStyle: { backgroundColor: colors.bg }, headerTransparent: false, headerStyle: { backgroundColor: colors.white } }}>
      <Tabs.Screen name="index" options={{ title: t('home'), headerShown: false, tabBarIcon: icon(House) }} />
      <Tabs.Screen name="reels" options={{ title: lang === 'ar' ? 'ريلز' : 'Reels', headerShown: false, tabBarIcon: icon(Clapperboard) }} />
      <Tabs.Screen name="deposer" options={{ title: t('post'), tabBarIcon: icon(CirclePlus), tabBarButton: (props) => <DeposerTab {...props} /> }} />
      <Tabs.Screen name="recherche" options={{ title: lang === 'ar' ? 'بحث' : 'Recherche', headerShown: false, tabBarIcon: icon(Search) }} />
      {/* Messages : accessibles depuis Mon compte, plus dans la barre du bas */}
      <Tabs.Screen name="messages" options={{ href: null, title: t('messages'), tabBarIcon: icon(MessageCircleMore) }} />
      <Tabs.Screen name="compte" options={{ title: t('account'), tabBarIcon: icon(CircleUser), tabBarBadge: fresh > 0 ? (fresh > 50 ? '50+' : fresh) : undefined }} />
    </Tabs>
  );
}
