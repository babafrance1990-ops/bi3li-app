// Recherche ouverte depuis la barre de l'accueil : clavier ouvert, idées puis catégories (même rangée que l'accueil)
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import Search from 'lucide-react-native/icons/search';
import X from 'lucide-react-native/icons/x';
import { setPendingSearch } from '../src/alerts';
import { EMPTY_FILTERS } from '../src/search';
import CategoryBar from '../src/components/CategoryBar';
import { useLang } from '../src/i18n';
import { colors, radius } from '../src/theme';

const IDEAS = { fr: ['Hilux', 'iPhone', 'frigo', 'villa', 'climatiseur', 'mouton', 'terrain'], ar: ['هيلكس', 'ايفون', 'ثلاجة', 'فيلا', 'مكيف', 'خروف', 'قطعة أرضية'] };

export default function RechercheAccueil() {
  const { lang, rtl } = useLang();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const ideas = IDEAS[lang === 'ar' ? 'ar' : 'fr'];

  // Lance la recherche dans l'onglet Recherche (parcours guidé), puis ferme cet écran
  const go = (x) => {
    setPendingSearch({ q: x.q || '', cat: x.cat || '', f: { ...EMPTY_FILTERS } });
    router.replace('/recherche');
  };

  return (
    <View style={[s.screen, { paddingTop: insets.top + 8 }]}>
      <View style={[s.top, row]}>
        <View style={[s.box, row]}>
          <Search size={18} color={colors.muted} />
          <TextInput
            autoFocus
            value={text}
            onChangeText={setText}
            placeholder={rtl ? 'عمّا تبحث؟' : 'Rechercher'}
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            autoCorrect={false}
            onSubmitEditing={() => { const q = text.trim(); if (q) go({ q }); }}
            style={[s.input, al]}
          />
          {!!text && (
            <Pressable hitSlop={10} onPress={() => setText('')}>
              <X size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>
        <Pressable hitSlop={8} onPress={() => router.back()} style={s.cancel}>
          <Text style={s.cancelTxt}>{rtl ? 'إلغاء' : 'Annuler'}</Text>
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <View style={[s.sectionHead, row]}>
          <Lightbulb size={16} color={colors.primary} />
          <Text style={s.sectionTxt}>{rtl ? 'أفكار' : 'Idées'}</Text>
        </View>
        <View style={[s.chips, row]}>
          {ideas.map((w) => (
            <Pressable key={w} style={s.chip} onPress={() => go({ q: w })}>
              <Text style={s.chipTxt}>{w}</Text>
            </Pressable>
          ))}
        </View>

        <CategoryBar grid value={null} onChange={(id) => { if (id) go({ cat: id }); }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingBottom: 10 },
  box: { flex: 1, height: 46, alignItems: 'center', gap: 8, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.l, paddingHorizontal: 12 },
  input: { flex: 1, height: 44, fontSize: 16, color: colors.text, paddingVertical: 0, outlineStyle: 'none' },
  cancel: { paddingHorizontal: 4, height: 46, justifyContent: 'center' },
  cancelTxt: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },
  sectionHead: { alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 6 },
  sectionTxt: { fontSize: 15, fontWeight: '800', color: colors.text },
  chips: { flexWrap: 'wrap', gap: 8, paddingHorizontal: 14 },
  chip: { paddingHorizontal: 14, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, justifyContent: 'center' },
  chipTxt: { fontSize: 14, fontWeight: '600', color: colors.text },
});
