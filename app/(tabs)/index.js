// Accueil : catégories qui défilent + toutes les annonces, chargées par pages de 40
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { api } from '../../src/api';
import AdCard from '../../src/components/AdCard';
import CategoryBar from '../../src/components/CategoryBar';
import PickSheet from '../../src/components/PickSheet';
import { router, useNavigation } from 'expo-router';
import HomeHeader from '../../src/components/HomeHeader';
import { useLang } from '../../src/i18n';
import { CITY_OPTS } from '../../src/places';
import { colors } from '../../src/theme';

export default function Home() {
  const { t, lang } = useLang();
  const [ads, setAds] = useState([]);
  const [more, setMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [cat, setCat] = useState(null);
  const [city, setCity] = useState(null);       // ville choisie dans l'en-tête (null = toutes)
  const [pickCity, setPickCity] = useState(false);

  const load = useCallback(async (reset) => {
    if (loading) return;
    setLoading(true); setError(false);
    try {
      const before = reset ? undefined : ads[ads.length - 1]?.t;
      const r = await api.ads({ limit: 40, before });
      const online = r.ads.filter((a) => a.status !== 'deleted');
      setAds((old) => (reset ? online : [...old, ...online]));
      setMore(r.more);
    } catch {
      setError(true);
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [ads, loading]);

  useEffect(() => { load(true); }, []);

  // Replier l'en-tête en descendant, le rouvrir en remontant ou tout en haut
  const [collapsed, setCollapsed] = useState(false);
  const lastY = useRef(0);
  // Anti-tremblement : quand l'en-tête change de taille, la liste bouge aussi, ce qui faisait croire
  // à un nouveau défilement et repliait/dépliait l'en-tête en boucle. Donc :
  //  - on attend 60 px de défilement dans le même sens avant de changer (au lieu de 10) ;
  //  - après un changement, on ignore le défilement pendant l'animation (450 ms) ;
  //  - en haut : on déplie sous 30 px, on ne replie qu'au-delà de 140 px.
  const lockUntil = useRef(0);
  const setHead = (v) => { if (v !== collapsed) { lockUntil.current = Date.now() + 450; setCollapsed(v); } };
  const onScroll = (e) => {
    const y = e.nativeEvent.contentOffset.y;
    if (Date.now() < lockUntil.current) { lastY.current = y; return; }
    const dy = y - lastY.current;
    if (y < 30) { setHead(false); lastY.current = y; return; }
    if (dy > 60 && y > 140) { setHead(true); lastY.current = y; }
    else if (dy < -60) { setHead(false); lastY.current = y; }
    else if ((dy > 0 && collapsed) || (dy < 0 && !collapsed)) lastY.current = y; // même sens que l'état actuel : on repart de là
  };

  // Toucher « الرئيسية » quand on est déjà sur l'accueil : remonter en haut de la liste (et rouvrir l'en-tête)
  const listRef = useRef(null);
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('tabPress', () => {
    if (!navigation.isFocused()) return;
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    setCollapsed(false);
  }), [navigation]);

  const shown = useMemo(() => ads.filter((a) => (!cat || a.cat === cat) && (!city || a.city === city)), [ads, cat, city]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <HomeHeader city={city} onCity={() => setPickCity(true)} collapsed={collapsed} />
    <PickSheet hideTrigger open={pickCity} onOpenChange={setPickCity} value={city || ''} title={lang === 'ar' ? 'المدينة' : 'Ville'}
      options={[{ v: '', fr: 'Toutes les villes', ar: 'كل المدن' }, ...CITY_OPTS]} rtl={lang === 'ar'} ar={lang === 'ar'}
      onPick={(c) => setCity(c || null)} />
    <FlatList
      ref={listRef}
      style={{ flex: 1 }}
      data={shown}
      numColumns={2}
      keyExtractor={(a) => a.id}
      renderItem={({ item }) => <AdCard ad={item} list={shown} />}
      contentContainerStyle={{ padding: 5, paddingBottom: 30 }}
      ListHeaderComponent={<CategoryBar grid value={cat} onChange={setCat} onShops={() => router.push('/boutiques')} />}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onEndReached={() => more && !error && load(false)}
      onEndReachedThreshold={0.6}
      refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.primary]} onRefresh={() => { setRefreshing(true); load(true); }} />}
      ListFooterComponent={
        loading ? <ActivityIndicator color={colors.primary} style={{ margin: 20 }} /> :
        error ? (
          <View style={s.center}>
            <Text style={s.muted}>{t('netErr')}</Text>
            <Pressable style={s.btn} onPress={() => load(ads.length === 0)}><Text style={s.btnTxt}>{t('retry')}</Text></Pressable>
          </View>
        ) : null
      }
    />
    </View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', padding: 24, gap: 12 },
  muted: { color: colors.muted, fontSize: 15 },
  btn: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  btnTxt: { color: '#fff', fontWeight: '700' },
});
