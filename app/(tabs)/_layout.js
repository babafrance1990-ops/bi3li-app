// Barre d'onglets en bas : Accueil, Favoris, Déposer, Messages, Mon compte (la recherche reste accessible depuis l'accueil)
import { Tabs } from 'expo-router';
import { CirclePlus, CircleUser, Heart, House, MessageCircleMore } from 'lucide-react-native';
import { useAlertCount } from '../../src/alerts';
import { useConvs } from '../../src/chat';
import AddTabButton from '../../src/components/AddTabButton';
import { useLang } from '../../src/i18n';
import { colors } from '../../src/theme';

// Icônes Lucide en traits ; trait plus épais et léger remplissage quand l'onglet est ouvert
const icon = (Comp) => ({ color, focused }) => <Comp size={24} color={color} strokeWidth={focused ? 2.3 : 1.8} fill={focused ? color + '22' : 'none'} />;

export default function TabsLayout() {
  const { t, lang } = useLang();
  const { unread } = useConvs(20000); // pastille rouge sur « Messages »
  const fresh = useAlertCount();       // pastille sur « المفضلة » (où sont les alertes) : nouvelles annonces de mes alertes
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary, headerTitleAlign: 'center', sceneStyle: { backgroundColor: colors.bg }, headerTransparent: false, headerStyle: { backgroundColor: colors.white } }}>
      <Tabs.Screen name="index" options={{ title: t('home'), headerShown: false, tabBarIcon: icon(House) }} />
      <Tabs.Screen name="mes-favoris" options={{ title: lang === 'ar' ? 'المفضلة' : 'Favoris', tabBarIcon: icon(Heart), tabBarBadge: fresh > 0 ? (fresh > 50 ? '50+' : fresh) : undefined, tabBarBadgeStyle: { backgroundColor: '#0B6B3A' } }} />
      <Tabs.Screen name="recherche" options={{ href: null }} />
      <Tabs.Screen name="deposer" options={{ title: t('post'), tabBarIcon: icon(CirclePlus), tabBarButton: (props) => <AddTabButton {...props} /> }} />
      <Tabs.Screen name="messages" options={{ title: t('messages'), tabBarIcon: icon(MessageCircleMore), tabBarBadge: unread > 0 ? unread : undefined }} />
      <Tabs.Screen name="compte" options={{ title: t('account'), tabBarIcon: icon(CircleUser) }} />
    </Tabs>
  );
}
