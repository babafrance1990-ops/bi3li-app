// « إعلاناتي ومتجري » : un seul bouton dans Mon compte, qui ouvre cette page
// (mes annonces, ma boutique, ma page vendeur, toutes les boutiques)
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Eye from 'lucide-react-native/icons/eye';
import Megaphone from 'lucide-react-native/icons/megaphone';
import Store from 'lucide-react-native/icons/store';
import Shops from 'lucide-react-native/icons/store';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../src/auth';
import { useLang } from '../src/i18n';
import { colors, radius } from '../src/theme';

export default function MonEspace() {
  const { user } = useAuth();
  const { lang, rtl } = useLang();
  const ar = lang === 'ar';
  const bottomInset = useSafeAreaInsets().bottom;
  const Item = ({ Icon, label, onPress, last }) => (
    <Pressable style={[s.item, last && { borderBottomWidth: 0 }]} onPress={onPress}>
      <View style={[s.itemRow, rtl && { flexDirection: 'row-reverse' }]}>
        <Icon size={22} color={colors.primary} strokeWidth={1.8} />
        <Text style={[s.itemTxt, rtl && { textAlign: 'right' }]}>{label}</Text>
      </View>
      <Text style={s.chev}>{rtl ? '‹' : '›'}</Text>
    </Pressable>
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 + bottomInset }} style={{ backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: ar ? 'إعلاناتي ومتجري' : 'Mes annonces et ma boutique' }} />
      <View style={s.box}>
        <Item Icon={Megaphone} label={ar ? 'إعلاناتي' : 'Mes annonces'} onPress={() => router.push('/mes-annonces')} />
        <Item Icon={Store} label={user?.shop ? (ar ? 'متجري: ' : 'Ma boutique : ') + user.shop.name : (ar ? 'افتح متجري (مجاناً)' : 'Ouvrir ma boutique (gratuit)')} onPress={() => router.push('/boutique')} />
        {!!user && <Item Icon={Eye} label={ar ? 'صفحتي كما يراها المشترون' : 'Ma page vendeur'} onPress={() => router.push('/vendeur/' + user.id)} />}
        <Item Icon={Shops} label={ar ? 'كل المتاجر' : 'Toutes les boutiques'} onPress={() => router.push('/boutiques')} last />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  itemRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemTxt: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  chev: { fontSize: 22, color: colors.muted, marginStart: 8 },
});
