// Mes favoris (depuis « Mon compte ») : annonces favorites et vus récemment
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import Favoris from './favoris';
import Vus from './vus';
import { useAuth } from '../src/auth';
import { useLang } from '../src/i18n';
import { colors, radius } from '../src/theme';

const T = {
  fr: { title: 'Mes favoris', ads: 'Favoris', seen: 'Vus récemment' },
  ar: { title: 'المفضلة', ads: 'المفضلة', seen: 'شاهدتها مؤخراً' },
};

export default function FavorisCompte() {
  const { user } = useAuth();
  const { lang, rtl } = useLang();
  const [tab, setTab] = useState('ads');
  const t = (k) => T[lang][k];
  const nFavs = user?.favs?.length || 0;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ title: t('title') }} />
      <View style={[s.seg, row]}>
        {['ads', 'seen'].map((k) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[s.segBtn, tab === k && s.segOn]}>
            <Text style={[s.segTxt, tab === k && s.segTxtOn]}>
              {t(k) + (k === 'ads' && nFavs ? ' (' + nFavs + ')' : '')}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'ads' ? <Favoris embedded /> : <Vus embedded />}
    </View>
  );
}

const s = StyleSheet.create({
  seg: { margin: 10, padding: 4, backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: colors.primary },
  segTxt: { fontSize: 15, fontWeight: '700', color: colors.primaryDark },
  segTxtOn: { color: '#fff' },
});
