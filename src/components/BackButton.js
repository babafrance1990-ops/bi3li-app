// Bouton retour en arabe : à droite, flèche vers la droite (sens de lecture arabe)
import { Pressable, Text } from 'react-native';
import { router } from 'expo-router';
import { colors } from '../theme';

// ltr : flèche vers la gauche (appli en français)
export default function BackButton({ ltr }) {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
      hitSlop={12}
      style={{ paddingHorizontal: 10 }}
      accessibilityRole="button"
      accessibilityLabel="رجوع"
    >
      <Text style={{ fontSize: 32, lineHeight: 34, color: colors.primaryDark, fontWeight: '600' }}>{ltr ? '‹' : '›'}</Text>
    </Pressable>
  );
}
