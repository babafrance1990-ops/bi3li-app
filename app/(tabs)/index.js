// Accueil : catégories qui défilent + toutes les annonces, chargées par pages de 40
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { reelsShared } from '../../src/reelsPrefetch';
import { useAuth } from '../../src/auth';
import { inCat, singleCat } from '../../src/catGroups';
import { SUB_KEY } from '../../src/subcategories';
import { api, mediaUrl } from '../../src/api';
import AdCard from '../../src/components/AdCard';
import CategoryBar from '../../src/components/CategoryBar';
import Store from 'lucide-react-native/icons/store';
import PickSheet from '../../src/components/PickSheet';
import { router, useNavigation } from 'expo-router';
import HomeHeader from '../../src/components/HomeHeader';
import { useLang } from '../../src/i18n';
import { CITY_OPTS } from '../../src/places';
import { colors } from '../../src/theme';

// Bande de reels, défilante : « Créer un reel » d'abord, puis les vignettes (photo du vendeur, sans vidéo sur l'accueil)
function ReelsStrip({ user, reels, ar }) {
  // Position du défilement, pour le trait de progression sous la bande (comme les catégories)
  const [bar, setBar] = useState({ view: 0, content: 0, x: 0 });
  const track = bar.view - 20;
  const thumbW = bar.content > bar.view ? Math.max(30, track * (bar.view / bar.content)) : 0;
  const room = Math.max(1, track - thumbW);
  // Trait de progression piloté sans redessiner l'écran à chaque mouvement
  const thumbX = useRef(new Animated.Value(0)).current;
  const lastX = useRef(0);
  const geo = useRef({}); geo.current = { room, rtl: ar, view: bar.view, content: bar.content };
  const place = (x) => { const g = geo.current; const p = g.content > g.view ? Math.min(1, Math.max(0, x / (g.content - g.view))) : 0; thumbX.setValue(g.rtl ? (1 - p) * g.room : p * g.room); };
  useEffect(() => { place(lastX.current); }, [bar.view, bar.content, ar, room]);
  // Première case : créer un reel ; ensuite les reels. En arabe, la liste part de la droite (comme les catégories)
  const data = [{ id: '__create' }, ...reels];
  return (
    <View style={s.stripWrap}>
      <Text style={[s.stripTitle, { textAlign: ar ? 'right' : 'left' }]}>{ar ? 'ريلز' : 'Reels'}</Text>
      <FlatList horizontal inverted={ar} data={data} keyExtractor={(it) => String(it.id)}
        showsHorizontalScrollIndicator={false} contentContainerStyle={s.stripRow}
        ItemSeparatorComponent={() => <View style={{ width: 8 }} />}
        onScroll={(e) => { lastX.current = e.nativeEvent.contentOffset.x; place(lastX.current); }} scrollEventThrottle={16}
        onLayout={(e) => setBar((b) => ({ ...b, view: e.nativeEvent.layout.width }))}
        onContentSizeChange={(w) => setBar((b) => ({ ...b, content: w }))}
        renderItem={({ item: r, index }) => r.id === '__create' ? (
          <Pressable style={s.card} onPress={() => router.push('/reel-publier')} accessibilityLabel={ar ? 'إنشاء ريل' : 'Créer un reel'}>
            {user?.avatar
              ? <Image source={mediaUrl(user.avatar)} style={s.cardImg} contentFit="cover" />
              : <View style={[s.cardImg, s.cardInit]}><Text style={s.cardInitTxt}>{String(user?.name || '+').charAt(0).toUpperCase()}</Text></View>}
            <View style={s.createBtn}><Text style={s.createPlus}>+</Text></View>
            <Text style={s.createLbl}>{ar ? 'إنشاء ريل' : 'Créer un reel'}</Text>
          </Pressable>
        ) : (
          <Pressable style={s.card} onPress={() => router.push({ pathname: '/(tabs)/reels', params: { start: String(index - 1) } })}>
            {r.poster
              ? <Image source={mediaUrl(r.poster)} style={s.cardImg} contentFit="cover" />
              : <View style={[s.cardImg, { backgroundColor: '#9ca3af' }]} />}
            {r.seller?.avatar
              ? <Image source={mediaUrl(r.seller.avatar)} style={s.ring} />
              : <View style={[s.ring, s.cardInit]}><Text style={s.cardInitTxt}>{(r.seller?.name || '?').charAt(0).toUpperCase()}</Text></View>}
            <Text style={s.cardName} numberOfLines={2}>{r.seller?.name || ''}</Text>
          </Pressable>
        )} />
      {bar.content > bar.view && (
        <View style={s.barTrack}>
          <Animated.View style={[s.barThumb, { width: thumbW, transform: [{ translateX: thumbX }] }]} />
        </View>
      )}
    </View>
  );
}

export default function Home() {
  const { t, lang } = useLang();
  const [ads, setAds] = useState([]);
  const { user } = useAuth();
  const [shopCardHidden, setShopCardHidden] = useState(false); // « Plus tard » : masqué pour cette session
  const [reelsTop, setReelsTop] = useState([]); // bande de reels (vignettes seulement, sans lecture)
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
      if (reset) AsyncStorage.setItem("home_ads_v1", JSON.stringify(online.slice(0, 40))).catch(() => {});
      setMore(r.more);
    } catch {
      setError(true);
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [ads, loading]);

  // affichage immédiat de la dernière liste connue, puis mise à jour depuis le serveur
  useEffect(() => {
    AsyncStorage.getItem("home_ads_v1").then((v) => { if (v) setAds((old) => (old.length ? old : JSON.parse(v))); }).catch(() => {});
    load(true);
  }, []);
  useEffect(() => {
    AsyncStorage.getItem("home_reels_v1").then((v) => { if (v) setReelsTop((old) => (old.length ? old : JSON.parse(v))); }).catch(() => {});
    setTimeout(() => reelsShared().then((r) => { const top = (r || []).slice(0, 12); setReelsTop(top); AsyncStorage.setItem("home_reels_v1", JSON.stringify(top)).catch(() => {}); }).catch(() => {}), 2500);
  }, []);

  // Replier l'en-tête en descendant, le rouvrir tout en haut
  const [collapsed, setCollapsed] = useState(false);
  const lastY = useRef(0);
  // En descendant (après 140 px), il ne reste que la barre de recherche. L'en-tête complet (logo, ville,
  // langue) revient seulement tout en haut, sur l'écran de départ avec les catégories.
  const lockUntil = useRef(0);
  const setHead = (v) => { if (v !== collapsed) { lockUntil.current = Date.now() + 450; setCollapsed(v); } };
  const onScroll = (e) => {
    const y = e.nativeEvent.contentOffset.y;
    const dy = y - lastY.current; // > 0 : on descend, < 0 : on remonte
    lastY.current = y;
    if (y < 30) { setHead(false); return; } // tout en haut : en-tête complet
    if (Date.now() < lockUntil.current) return;
    if (dy > 4 && y > 140) setHead(true); // en descendant : seulement la barre de recherche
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
  // pendant le chargement d'une catégorie, on garde la liste précédente à l'écran (pas d'écran blanc)
  const lastRes = useRef([]);
  if (res) lastRes.current = res;
  const shown = useMemo(() => (active ? res || lastRes.current : ads), [active, res, ads]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <HomeHeader city={city} onCity={() => setPickCity(true)} collapsed={collapsed} />
    <PickSheet hideTrigger open={pickCity} onOpenChange={setPickCity} value={city || ''} title={lang === 'ar' ? 'المدينة' : 'Ville'}
      options={[{ v: '', fr: 'Toutes les villes', ar: 'كل المدن' }, ...CITY_OPTS]} rtl={lang === 'ar'} ar={lang === 'ar'}
      onPick={(c) => setCity(c || null)} />
    <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
      ref={listRef}
      style={{ flex: 1 }}
      data={shown}
      numColumns={2}
      keyExtractor={(a) => a.id}
      renderItem={({ item }) => <AdCard ad={item} list={shown} swipe />}
      contentContainerStyle={{ padding: 5, paddingBottom: 30 }}
      ListHeaderComponent={
        <View>
          <CategoryBar grid oneRow value={cat} onChange={pickCat} sub={sub} onSub={setSub} deal={deal} kind={kind} onImmo={onImmo} onShops={() => router.push('/boutiques')} />
          {!cat && !sub && !deal && !kind && <ReelsStrip user={user} reels={reelsTop} ar={lang === 'ar'} />}
          {!cat && !sub && !deal && !kind && !user?.shop && !shopCardHidden && (
            <View style={[s.shopCard, { flexDirection: lang === 'ar' ? 'row-reverse' : 'row' }]}>
              <View style={s.shopIcon}><Store size={22} color="#F0C36A" strokeWidth={1.8} /></View>
              <View style={s.shopTxt}>
                <Text style={[s.shopT, { textAlign: lang === 'ar' ? 'right' : 'left' }]} numberOfLines={1}>
                  {lang === 'ar' ? 'افتح متجرك ' : 'Ouvrez votre boutique '}
                  <Text style={s.shopGold}>{lang === 'ar' ? 'مجاناً' : 'gratuit'}</Text>
                </Text>
                <Text style={[s.shopP, { textAlign: lang === 'ar' ? 'right' : 'left' }]} numberOfLines={1}>{lang === 'ar' ? '• اجمع إعلاناتك في صفحة واحدة.' : '• Regroupez vos annonces sur une page à partager.'}</Text>
              </View>
              <View style={[s.shopRow, { flexDirection: lang === 'ar' ? 'row-reverse' : 'row' }]}>
                <Pressable hitSlop={8} onPress={() => setShopCardHidden(true)}><Text style={s.shopLater}>{lang === 'ar' ? 'لاحقاً' : 'Plus tard'}</Text></Pressable>
                <Pressable style={s.shopBtn} onPress={() => router.push(user ? '/boutique' : '/connexion')}><Text style={s.shopBtnTxt}>{user ? (lang === 'ar' ? 'افتح متجري' : 'Ouvrir ma boutique') : (lang === 'ar' ? 'إنشاء حساب' : 'Créer un compte')}</Text></Pressable>
              </View>
            </View>
          )}
          <Text style={[s.stripTitle, { textAlign: lang === 'ar' ? 'right' : 'left', marginTop: 10 }]}>{lang === 'ar' ? 'الإعلانات' : 'Annonces'}</Text>
        </View>
      }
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
  stripWrap: { paddingTop: 4, paddingBottom: 4 },
  stripTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginHorizontal: 12, marginBottom: 6 },
  shopCard: { backgroundColor: colors.primary, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12, marginHorizontal: 8, marginTop: 10, alignItems: 'center', gap: 10 },
  shopIcon: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: '#D8B06A', alignItems: 'center', justifyContent: 'center' },
  shopTxt: { flex: 1 },
  shopT: { color: '#fff', fontSize: 15, fontWeight: '800' },
  shopGold: { color: '#F0C36A', fontWeight: '800' },
  shopP: { color: '#fff', fontSize: 12, marginTop: 2, opacity: 0.9 },
  shopRow: { alignItems: 'center', gap: 10 },
  shopBtn: { backgroundColor: '#fff', borderRadius: 10, paddingVertical: 9, paddingHorizontal: 12 },
  shopBtnTxt: { color: colors.primary, fontWeight: '800', fontSize: 13 },
  shopLater: { color: '#fff', fontSize: 13, fontWeight: '600' },
  stripRow: { paddingHorizontal: 10, gap: 8 },
  barTrack: { height: 4, marginHorizontal: 16, marginTop: 6, borderRadius: 2, backgroundColor: colors.border, overflow: 'hidden' },
  barThumb: { position: 'absolute', top: 0, bottom: 0, borderRadius: 2, backgroundColor: colors.primary },
  card: { width: 96, height: 150, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  cardImg: { width: '100%', height: '100%', position: 'absolute' },
  cardInit: { backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  cardInitTxt: { color: '#fff', fontWeight: '800', fontSize: 20 },
  createBtn: { position: 'absolute', left: 31, top: 86, width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.white },
  createPlus: { color: '#fff', fontSize: 24, fontWeight: '700', lineHeight: 28 },
  createLbl: { position: 'absolute', bottom: 8, left: 6, right: 6, textAlign: 'center', color: colors.text, fontWeight: '700', fontSize: 12 },
  ring: { position: 'absolute', top: 8, left: 8, width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: '#1877f2', backgroundColor: '#e5e7eb', overflow: 'hidden' },
  cardName: { position: 'absolute', bottom: 8, left: 8, right: 8, color: '#fff', fontWeight: '700', fontSize: 12, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  center: { alignItems: 'center', padding: 24, gap: 12 },
  muted: { color: colors.muted, fontSize: 15 },
  btn: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  btnTxt: { color: '#fff', fontWeight: '700' },
});
