// En-tête de l'accueil sur une seule ligne (proposition A) : logo, zone de recherche, ville, langue.
// Plus compact qu'avant : on voit les catégories et les annonces plus tôt, comme sur Leboncoin.
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { requestImgSearch } from '../imgPending';
import { Ionicons } from './Ion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cityName } from '../places';
import { useLang } from '../i18n';
import { useAuth } from '../auth';
import { mediaUrl } from '../api';
import { colors } from '../theme';

export default function HomeHeader({ city, onCity, collapsed = false }) {
  const { lang, rtl } = useLang();
  const { user } = useAuth();
  const shopPhoto = user?.avatar ? mediaUrl(user.avatar) : null;
  // Boutique ouverte : ouvre ma page boutique ; sinon ouvre le formulaire de création
  const openShop = () => (user?.shop ? router.push('/vendeur/' + user.id) : router.push('/boutique'));
  const insets = useSafeAreaInsets();
  const dir = rtl && { flexDirection: 'row-reverse' };
  const cityLabel = city ? cityName(city, lang) : (lang === 'ar' ? 'كل المدن' : 'Toutes');

  return (
    <View style={[s.head, { paddingTop: insets.top + 4 }]}>
      <View style={[s.row, dir]}>
        {!collapsed && <Image source={require('../../assets/site-icon.png')} style={s.logo} accessibilityLabel="Bi3li" />}
        {/* Zone de recherche : ouvre la recherche rapide (clavier ouvert, idées, catégories) */}
        <Pressable onPress={() => router.navigate('/recherche-accueil')} style={[s.search, dir]}>
          <Ionicons name="search-outline" size={18} color={colors.muted} />
          <TextInput returnKeyType="done"
            style={[s.input, rtl && { textAlign: 'right' }]}
            placeholder={lang === 'ar' ? 'عمّا تبحث؟' : 'Rechercher'}
            placeholderTextColor={colors.muted}
            editable={false}
            pointerEvents="none"
          />
          {/* Recherche par photo : ouvre directement l'appareil photo / la galerie */}
          <Pressable hitSlop={10} accessibilityLabel={lang === 'ar' ? 'البحث بالصورة' : 'Rechercher avec une photo'}
            onPress={() => { requestImgSearch(); router.navigate('/recherche'); }}>
            <Ionicons name="camera-outline" size={20} color={colors.primary} />
          </Pressable>
        </Pressable>
        {!collapsed && (
          <Pressable onPress={onCity} style={[s.city, dir]} accessibilityRole="button" accessibilityLabel={cityLabel}>
            <Ionicons name="location-outline" size={16} color="#fff" />
            <Text style={s.cityTxt} numberOfLines={1}>{cityLabel}</Text>
          </Pressable>
        )}
        {!collapsed && (
          <Pressable onPress={openShop} hitSlop={8} accessibilityRole="button"
            accessibilityLabel={lang === 'ar' ? (user?.shop ? 'متجري' : 'إنشاء متجر') : (user?.shop ? 'Ma boutique' : 'Créer ma boutique')}
            style={s.shopBtn}>
            {shopPhoto && user?.shop ? <Image source={{ uri: shopPhoto }} style={s.shopImg} /> : <Ionicons name="storefront-outline" size={20} color={colors.primary} />}
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  head: { backgroundColor: colors.primary, paddingHorizontal: 12, paddingBottom: 10, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { width: 34, height: 34, borderRadius: 9, backgroundColor: '#fff' },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: '#fff' },
  input: { flex: 1, fontSize: 14.5, color: colors.text, padding: 0, minWidth: 0 },
  city: { flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: 104, height: 34, paddingHorizontal: 9, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.16)' },
  cityTxt: { flexShrink: 1, color: '#fff', fontWeight: '700', fontSize: 13 },
  shopBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: '#D9B04C', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  shopImg: { width: 36, height: 36, borderRadius: 18 },
});
