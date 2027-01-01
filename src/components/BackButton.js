// Bouton retour : une flèche (chevron) à gauche en français, à droite en arabe.
// Dans l'en-tête (plain) : même présentation que le bouton Accueil, donc même cercle que lui.
// Dans une page (sans plain) : chevron noir sur un disque blanc.
import { NativeModules, Platform, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useLang } from '../i18n';
import { colors } from '../theme';

// En-tête avec le seul bouton retour (sans accueil), du bon côté selon la langue et le réglage iOS
export function backOnlyHeader(rtl) {
  const sysRtl = Platform.OS === 'ios' && /^(ar|he|fa|ur)/.test(String(NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] || ''));
  const onRight = rtl !== sysRtl;
  return onRight
    ? { headerBackVisible: false, headerLeft: () => null, headerRight: () => <BackButton plain /> }
    : { headerBackVisible: false, headerLeft: () => <BackButton plain />, headerRight: () => null };
}

// ltr : gardé pour compatibilité ; la flèche suit la langue de l'appli
export default function BackButton({ onPress, plain = false, small = false, style } = {}) {
  const { rtl } = useLang();
  const Arrow = rtl ? ChevronRight : ChevronLeft;
  const go = onPress || (() => (router.canGoBack() ? router.back() : router.replace('/(tabs)')));
  if (plain) {
    return (
      <Pressable onPress={go} hitSlop={12} style={{ paddingHorizontal: 10 }} accessibilityRole="button" accessibilityLabel={rtl ? 'رجوع' : 'Retour'}>
        <Arrow size={24} color={colors.primaryDark} strokeWidth={2.2} />
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={go}
      hitSlop={12}
      style={[{ marginHorizontal: 8, width: small ? 40 : 56, height: small ? 40 : 56, borderRadius: small ? 20 : 28, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 2 }, style]}
      accessibilityRole="button"
      accessibilityLabel={rtl ? 'رجوع' : 'Retour'}
    >
      <Arrow size={small ? 20 : 26} color="#1B3A2B" strokeWidth={2.2} />
    </Pressable>
  );
}
