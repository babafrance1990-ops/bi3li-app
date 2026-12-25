// Bouton retour : pastille verte avec le mot « Retour » (ou « رجوع » en arabe) et une flèche, partout dans l'appli
import { NativeModules, Platform, Pressable, Text, View } from 'react-native';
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
      style={{ marginHorizontal: 8 }}
      accessibilityRole="button"
      accessibilityLabel={rtl ? 'رجوع' : 'Retour'}
    >
      <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 4, borderWidth: 2, borderColor: colors.primary, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 12, backgroundColor: colors.white }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.primaryDark }}>{rtl ? 'رجوع' : 'Retour'}</Text>
        <Arrow size={16} color={colors.primaryDark} strokeWidth={2.5} />
      </View>
    </Pressable>
  );
}
