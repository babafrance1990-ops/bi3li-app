// Bouton retour : une simple flèche (comme la capture), à gauche en français, à droite en arabe
import { NativeModules, Platform, Pressable } from 'react-native';
import { router } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useLang } from '../i18n';
import { colors } from '../theme';

// En-tête avec le seul bouton retour (sans accueil), du bon côté selon la langue et le réglage iOS
export function backOnlyHeader(rtl) {
  const sysRtl = Platform.OS === 'ios' && /^(ar|he|fa|ur)/.test(String(NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] || ''));
  const onRight = rtl !== sysRtl;
  return onRight
    ? { headerBackVisible: false, headerLeft: () => null, headerRight: () => <BackButton /> }
    : { headerBackVisible: false, headerLeft: () => <BackButton />, headerRight: () => null };
}

// ltr : gardé pour compatibilité ; la flèche suit la langue de l'appli
export default function BackButton({ onPress } = {}) {
  const { rtl } = useLang();
  const Arrow = rtl ? ChevronRight : ChevronLeft;
  return (
    <Pressable
      onPress={onPress || (() => (router.canGoBack() ? router.back() : router.replace('/(tabs)')))}
      hitSlop={12}
      style={{ marginHorizontal: 8, width: 40, height: 40, borderRadius: 20, backgroundColor: '#EFEFF2', alignItems: 'center', justifyContent: 'center' }}
      accessibilityRole="button"
      accessibilityLabel={rtl ? 'رجوع' : 'Retour'}
    >
      <Arrow size={24} color="#111" strokeWidth={2} />
    </Pressable>
  );
}
