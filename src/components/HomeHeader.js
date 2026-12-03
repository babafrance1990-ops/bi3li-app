// En-tête de l'accueil, comme sur le site : logo + nom, choix de la ville, zone de recherche.
// En faisant défiler vers le bas (collapsed), la ligne du logo glisse et disparaît : il ne reste que la recherche,
// avec un petit bouton de ville à l'intérieur (comme Leboncoin). Elle revient quand on remonte.
import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from './Ion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cityName } from '../places';
import { useLang } from '../i18n';
import LangPill from './LangPill';
import { colors } from '../theme';

const GOLD = '#F2B632';

export default function HomeHeader({ city, onCity, collapsed = false }) {
  const { lang, rtl } = useLang();
  const insets = useSafeAreaInsets();
  const row = [s.row, rtl && { flexDirection: 'row-reverse' }];
  const cityLabel = city ? cityName(city, lang) : (lang === 'ar' ? 'كل المدن' : 'Toutes les villes');
  const k = useRef(new Animated.Value(collapsed ? 1 : 0)).current; // 0 = ouvert, 1 = replié
  useEffect(() => {
    Animated.timing(k, { toValue: collapsed ? 1 : 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [collapsed]);
  const row1 = {
    height: k.interpolate({ inputRange: [0, 1], outputRange: [34, 0] }),
    marginBottom: k.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }),
    opacity: k.interpolate({ inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp' }),
    transform: [{ translateY: k.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }],
  };

  return (
    <Animated.View style={[s.head, { paddingTop: insets.top + 4, paddingBottom: k.interpolate({ inputRange: [0, 1], outputRange: [10, 8] }) }]}>
      {/* Ligne 1 : logo + nom, ville, langue (disparaît en faisant défiler) */}
      <Animated.View style={[row, row1, { overflow: 'hidden' }]} pointerEvents={collapsed ? 'none' : 'auto'}>
        <View style={[s.brand, rtl && { flexDirection: 'row-reverse' }]}>
          <Image source={require('../../assets/site-icon.png')} style={s.logo} />
          <Text style={s.name}>
            {rtl ? 'بيع' : 'Bi3'}<Text style={{ color: GOLD }}>{rtl ? 'لي' : 'li'}</Text>
          </Text>
        </View>
        <Pressable onPress={onCity} style={[s.city, rtl && { flexDirection: 'row-reverse' }]} accessibilityRole="button">
          <Ionicons name="location-outline" size={18} color="#fff" />
          <Text style={s.cityTxt} numberOfLines={1}>{cityLabel}</Text>
          <Ionicons name="chevron-expand-outline" size={16} color="#fff" />
        </Pressable>
        <LangPill onDark small />
      </Animated.View>

      {/* Ligne 2 : zone de recherche (ouvre l'onglet Recherche) */}
      <Pressable onPress={() => router.navigate({ pathname: '/rechercher', params: { focus: '1' } })} style={[s.search, rtl && { flexDirection: 'row-reverse' }]}>
        <Ionicons name="search-outline" size={19} color={colors.muted} />
        <TextInput
          style={[s.input, rtl && { textAlign: 'right' }]}
          placeholder={lang === 'ar' ? 'عمّا تبحث؟' : 'Que recherchez-vous ?'}
          placeholderTextColor={colors.muted}
          editable={false}
          pointerEvents="none"
        />
        {collapsed && (
          <Pressable onPress={onCity} hitSlop={6} style={[s.chip, rtl && { flexDirection: 'row-reverse' }]} accessibilityRole="button" accessibilityLabel={cityLabel}>
            <Ionicons name="location-outline" size={15} color={colors.primaryDark} />
            <Text style={s.chipTxt} numberOfLines={1}>{cityLabel}</Text>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  head: { backgroundColor: colors.primary, paddingHorizontal: 14, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logo: { width: 30, height: 30, borderRadius: 8, backgroundColor: '#fff' },
  name: { fontSize: 19, fontWeight: '800', color: '#fff' },
  city: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.16)' },
  cityTxt: { flexShrink: 1, color: '#fff', fontWeight: '700', fontSize: 14, textAlign: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingHorizontal: 14, borderRadius: 21, backgroundColor: '#fff' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: 140, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: '#E8F1EA' },
  chipTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 13, flexShrink: 1 },
  input: { flex: 1, fontSize: 15, color: colors.text, padding: 0 },
});
