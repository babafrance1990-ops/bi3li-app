// Accueil : catégories qui défilent + toutes les annonces, chargées par pages de 40
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { inCat, singleCat } from '../../src/catGroups';
import { SUB_KEY } from '../../src/subcategories';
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
  const [sub, setSub] = useState(null);         // sous-catégorie de la catégorie choisie (null = toutes)
  const [deal, setDeal] = useState(null);       // immobilier : vente ou location (null = toutes)
  const [kind, setKind] = useState(null);       // immobilier : type de bien (null = tous)
  const pickCat = (id) => { setCat(id); setSub(null); setDeal(null); setKind(null); };
  const onImmo = ({ deal: d, kind: k }) => { setDeal(d); setKind(k); };
  const subParent = singleCat(cat); // catégorie seule pour les sous-catégories (ex. téléphone, véhicules)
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
  // En descendant (après 140 px), il ne reste que la barre de recherche. En remontant, l'en-tête complet
  // (logo, ville, langue) revient tout de suite, sans attendre le haut de la liste. Pause pendant
  // l'animation et petit seuil de mouvement : pas de tremblement quand la liste bouge avec l'en-tête.
  const lockUntil = useRef(0);
  const setHead = (v) => { if (v !== collapsed) { lockUntil.current = Date.now() + 450; setCollapsed(v); } };
  const onScroll = (e) => {
    const y = e.nativeEvent.contentOffset.y;
    const dy = y - lastY.current; // > 0 : on descend, < 0 : on remonte
    lastY.current = y;
    if (y < 30) { setHead(false); return; } // tout en haut : en-tête complet
    if (Date.now() < lockUntil.current) return;
    if (dy > 4 && y > 140) setHead(true);
    else if (dy < -6) setHead(false);
  };

  // Toucher « الرئيسية » quand on est déjà sur l'accueil : remonter en haut de la liste (et rouvrir l'en-tête)
  const listRef = useRef(null);
  const navigation = useNavigation();
  useEffect(() => navigation.addListener('tabPress', () => {
    if (!navigation.isFocused()) return;
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    setCollapsed(false);
  }), [navigation]);

  // Filtres actifs : on demande alors au serveur (toutes les annonces, pas seulement les 40 déjà chargées)
  const active = !!(cat || sub || deal || kind || city);
  const srvParams = { cat: sub ? subParent || '' : cat || '', sub: sub || '', deal: deal || '', kind: kind || '', city: city || '' };
  const srvKey = JSON.stringify(srvParams);
  const [found, setFound] = useState(null); // { key, list } : réponse rattachée à ses critères
  const reqId = useRef(0);
  useEffect(() => {
    if (!active) return;
    const id = ++reqId.current;
    api.searchAds(srvParams)
      .then((r) => { if (id === reqId.current) setFound({ key: srvKey, list: (r.ads || []).filter((a) => a.status !== 'deleted') }); })
      .catch(() => { if (id === reqId.current) setFound({ key: srvKey, list: [] }); });
  }, [srvKey]);
  const res = active && found && found.key === srvKey ? found.list : null; // null = en cours de chargement
  const shown = useMemo(() => (active ? res || [] : ads), [active, res, ads]);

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
      renderItem={({ item }) => <AdCard ad={item} list={shown} swipe />}
      contentContainerStyle={{ padding: 5, paddingBottom: 30 }}
      ListHeaderComponent={<CategoryBar grid value={cat} onChange={pickCat} sub={sub} onSub={setSub} deal={deal} kind={kind} onImmo={onImmo} onShops={() => router.push('/boutiques')} />}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onEndReached={() => !active && more && !error && load(false)}
      ListEmptyComponent={active ? (res === null ? <ActivityIndicator color={colors.primary} style={{ margin: 30 }} /> : (
        <View style={s.center}>
          <Text style={s.muted}>{lang === 'ar' ? 'لا توجد إعلانات لهذا الاختيار.' : 'Aucune annonce pour ce choix.'}</Text>
          <Pressable style={s.btn} onPress={() => { pickCat(null); setCity(null); }}><Text style={s.btnTxt}>{lang === 'ar' ? 'عرض كل الإعلانات' : 'Voir toutes les annonces'}</Text></Pressable>
        </View>
      )) : null}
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
