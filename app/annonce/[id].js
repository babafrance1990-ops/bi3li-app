// Fiche annonce : galerie qui défile, prix, lieu, description, vendeur, boutons WhatsApp / Appeler / Message
import { brandLine } from '../../src/brandLine';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Dimensions, FlatList, Linking, Modal, PanResponder, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import KbAvoid from '../../src/components/KbAvoid';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { adCache, api, mediaUrl, priceText } from '../../src/api';
import { catById } from '../../src/categories';
import { notify, ask } from '../../src/notify';
import { rememberSeen } from '../../src/seen';
import { useAuth } from '../../src/auth';
import { Ionicons } from '../../src/components/Ion';
import { SvgXml } from 'react-native-svg';
import BackButton from '../../src/components/BackButton';
import HomeButton from '../../src/components/HomeButton';
import FavButton from '../../src/components/FavButton';
import { cityName } from '../../src/places';
import { getAllAds } from '../../src/store';
import { SUB_KEY } from '../../src/subcategories';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';
import { AdVideo, AdVoice } from '../../src/components/AdMedia';
import { adSubInfo } from '../../src/adInfo';
import { adDetailRows, adKeyFacts, timeAgo } from '../../src/adDetails';
import { HOOD_AR } from '../../src/places';
import AdCard from '../../src/components/AdCard';
import { adListAround } from '../../src/adNav';
import { ltr } from '../../src/ltr';
import { BedDouble, Calendar, Camera, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Cog, Flag, Fuel, Gauge, HardDrive, MapPin, Megaphone, Mic, Pencil, Ruler, ShieldCheck, Sparkles, Star, Tag, Trash2, User } from 'lucide-react-native';
const FACT_IC = { year: Calendar, vyear: Calendar, km: Gauge, vkm: Gauge, fuel: Fuel, vfuel: Fuel, gear: Cog, surface: Ruler, rooms: BedDouble, baths: BedDouble, pbrand: Tag, mbrand: Tag, pstorage: HardDrive, mstorage: HardDrive, pram: HardDrive, mram: HardDrive, pcond: Sparkles, mcond: Sparkles, cond: Sparkles, vcond: Sparkles };
import { Ic, IconText } from '../../src/components/Icon';

const W = Dimensions.get('window').width;
const H = Dimensions.get('window').height;
// Raisons de signalement (le texte français est envoyé à l'équipe, comme sur le site)
const REASONS = [
  ['scam', 'Arnaque ou fausse annonce', 'احتيال أو إعلان مزيف'],
  ['sold', 'Déjà vendu', 'تم بيعه'],
  ['price', 'Prix faux', 'السعر غير صحيح'],
  ['cat', 'Mauvaise catégorie', 'فئة خاطئة'],
  ['bad', 'Contenu interdit ou choquant', 'محتوى ممنوع أو مسيء'],
  ['other', 'Autre', 'سبب آخر'],
];

// Fiche d'annonce. Comme sur Leboncoin : on glisse l'écran de droite à gauche pour passer à l'annonce
// suivante de la liste d'où l'on vient (accueil, recherche, favoris…), et de gauche à droite pour la précédente.
// Chaque annonce est une page d'un défilement horizontal ; la galerie photo garde son propre glissement.
export default function Annonce() {
  const { id } = useLocalSearchParams();
  const pages = useMemo(() => adListAround(id), [id]);
  const start = Math.max(0, pages.findIndex((a) => a.id === id));
  const [cur, setCur] = useState(start);
  const [h, setH] = useState(0);
  const listRef = useRef(null);
  // Flèches « précédente / suivante » : pour ceux qui ne savent pas qu'on peut glisser
  const goTo = (i) => { if (i < 0 || i >= pages.length) return; listRef.current?.scrollToIndex({ index: i, animated: true }); setCur(i); };
  if (pages.length < 2) return <AnnonceView id={id} active />;
  return (
    <View style={{ flex: 1, backgroundColor: colors.white }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      {h > 0 && (
        <FlatList
          ref={listRef}
          data={pages}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={start}
          getItemLayout={(_, i) => ({ length: W, offset: W * i, index: i })}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          windowSize={3}
          keyExtractor={(a) => a.id}
          onMomentumScrollEnd={(e) => setCur(Math.round(e.nativeEvent.contentOffset.x / W))}
          renderItem={({ item, index }) => (
            <View style={{ width: W, height: h }}>
              <AnnonceView id={item.id} active={index === cur}
                nav={{ pos: index + 1, total: pages.length, prev: index > 0 ? () => goTo(index - 1) : null, next: index < pages.length - 1 ? () => goTo(index + 1) : null }} />
            </View>
          )}
        />
      )}
    </View>
  );
}

function AnnonceView({ id, active, nav }) {
  const repScroll = useRef(null); const repFocus = useRef(false); // fenêtre « Signaler »
  const bottomInset = useSafeAreaInsets().bottom; // fin de liste au-dessus des boutons du téléphone
  const { lang, t, rtl } = useLang();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [opening, setOpening] = useState(false);
  const [viewer, setViewer] = useState(null);       // photo ouverte en plein écran (numéro) ou null
  const [viewerIdx, setViewerIdx] = useState(null);
  const [report, setReport] = useState(null);       // { reason, txt } pendant un signalement
  const [allDet, setAllDet] = useState(false);      // tableau des détails déplié
  const [similar, setSimilar] = useState([]);       // annonces de la même catégorie
  const [simN, setSimN] = useState(6);              // nombre d'annonces similaires affichées (« voir plus » : toutes)
  const [ad, setAd] = useState(() => adCache.get(id));
  useEffect(() => { if (ad && active) rememberSeen(ad); }, [ad?.id, active]);
  const [missing, setMissing] = useState(false);
  const [seller, setSeller] = useState(null);
  const [index, setIndex] = useState(0);
  const zoomed = useRef(false);                     // vrai quand la photo est zoomée : pas de fermeture par glissement
  // Glisser l'image vers le bas (sans zoom) : la photo suit le doigt puis se ferme, comme sur le site
  // Glisser depuis le bord de l'écran (gauche ou droite) ferme aussi la photo
  const drag = useRef(new Animated.Value(0)).current;
  const closeViewer = () => {
    Animated.timing(drag, { toValue: H, duration: 180, useNativeDriver: true }).start(() => {
      drag.setValue(0); zoomed.current = false; setViewer(null);
    });
  };
  const swipe = useRef(PanResponder.create({
    // capture : passe avant le défilement de la photo (sinon la photo bloque le glissement)
    onMoveShouldSetPanResponderCapture: (_, g) => {
      if (zoomed.current) return false;
      const vertical = g.dy > 10 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5;
      const edge = (g.x0 < 30 || g.x0 > W - 30) && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy);
      return vertical || edge;
    },
    onPanResponderMove: (_, g) => { if (!zoomed.current && g.dy > 0) drag.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      const fromEdge = g.x0 < 30 || g.x0 > W - 30;
      const close = ((g.dy > 120 || (g.dy > 40 && g.vy > 0.5)) && !zoomed.current) || (fromEdge && Math.abs(g.dx) > 70);
      if (close) closeViewer();
      else Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
    },
    onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
  })).current;

  // Annonce ouverte directement (lien, page rechargée) : on la cherche dans la liste complète
  useEffect(() => {
    if (ad) return;
    const find = (all) => all.find((x) => x.id === id);
    getAllAds().then((all) => find(all) || getAllAds({ force: true }).then(find)) // annonce toute récente : liste rechargée
      .then((a) => { if (a) setAd(a); else setMissing(true); }).catch(() => setMissing(true));
  }, [id]);

  useEffect(() => { if (ad && active) api.view(ad.id).catch(() => {}); }, [ad?.id, active]);
  // جالب بائعين : peut modifier les annonces de ses vendeurs (le serveur le dit avec teamPost)
  const [team, setTeam] = useState(false);
  useEffect(() => {
    if (!ad || !active || !user?.recruiter || user.admin || ad.owner === user.id) return;
    api.user(ad.owner).then((r) => setTeam(!!r.user?.teamPost)).catch(() => {});
  }, [ad?.id, active, user?.recruiter]);
  // Annonces similaires : même catégorie (même type d'abord), en vente
  useEffect(() => {
    if (!ad || !active) return undefined;
    let on = true;
    getAllAds().then((all) => {
      if (!on) return;
      const sk = SUB_KEY[ad.cat];
      const same = all.filter((a) => a.id !== ad.id && a.cat === ad.cat && a.status !== 'sold');
      const score = (a) => (sk && a[sk] && a[sk] === ad[sk] ? 2 : 0) + (a.city === ad.city ? 1 : 0);
      setSimilar(same.sort((a, b) => score(b) - score(a) || b.t - a.t).slice(0, 12));
    }).catch(() => {});
    return () => { on = false; };
  }, [ad?.id, active]); // vue comptée seulement à l'affichage
  useEffect(() => {
    if (!ad) return;
    api.user(ad.owner).then((r) => setSeller(r.user)).catch(() => {});
  }, [ad?.id]);

  if (!ad) return missing ? <Text style={{ padding: 20 }}>{t('netErr')}</Text> : <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />;

  const photos = (ad.photos || []).map(mediaUrl);
  // Sans photo : la vidéo ou le vocal prend la place de la photo principale
  const heroVideo = photos.length === 0 && !!ad.video;
  const heroVoice = photos.length === 0 && !ad.video && !!ad.voice;
  const phone = String(ad.phone || '').replace(/\D/g, '');
  const cat = catById(ad.cat);
  const link = 'https://bi3li.net/?annonce=' + ad.id; // même lien que le site (aperçu WhatsApp)
  // WhatsApp directement (groupes, contacts) ; sinon le partage du téléphone
  const shareWa = async () => {
    const place = [cityName(ad.city, lang), ad.hood ? (lang === 'ar' ? HOOD_AR[ad.hood] || ad.hood : ad.hood) : ''].filter(Boolean).join(' · ');
    const msg = [cardHead, priceText(ad, lang) + (ad.nego ? (lang === 'ar' ? ' (قابل للتفاوض)' : ' (négociable)') : ''), place, link].filter(Boolean).join('\n') + '\n\n' + brandLine(lang);
    const url = 'whatsapp://send?text=' + encodeURIComponent(msg);
    try { if (await Linking.canOpenURL(url)) return Linking.openURL(url); } catch {}
    try { await Linking.openURL('https://wa.me/?text=' + encodeURIComponent(msg)); } catch { Share.share({ message: msg }).catch(() => {}); }
  };
  const cardHead = ad.tauto ? (adSubInfo(ad, lang, t) || ad.title) : ad.title;
  const align = rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null;

  const whatsapp = () => {
    api.contact(ad.id, 'wa').catch(() => {});
    const msg = (lang === 'ar' ? 'السلام عليكم، رأيت إعلانك على بيعلي: ' : 'Bonjour, j\'ai vu votre annonce sur Bi3li : ') + ad.title + '\n' + link;
    Linking.openURL('https://wa.me/222' + phone + '?text=' + encodeURIComponent(msg));
  };
  const call = () => { api.contact(ad.id, 'call').catch(() => {}); Linking.openURL('tel:+222' + phone); };
  // Administrateur : supprimer l'annonce (sans prévenir le vendeur, pour le moment)
  function confirmAdminDelete() {
    const ar = lang === 'ar';
    ask(ar ? 'حذف هذا الإعلان؟' : 'Supprimer cette annonce ?', '', [
      { text: ar ? 'إلغاء' : 'Annuler', style: 'cancel' },
      { text: ar ? 'حذف' : 'Supprimer', style: 'destructive', onPress: async () => {
        try {
          await api.deleteAd(ad.id);
          adCache.delete(ad.id);
          notify(ar ? 'تم حذف الإعلان.' : 'Annonce supprimée.');
          if (router.canGoBack()) router.back(); else router.replace('/');
        } catch { notify(t('netErr')); }
      } },
    ]);
  }

  async function sendReport() {
    const r = REASONS.find((x) => x[0] === report.reason);
    try {
      await api.reportAd(ad.id, (r ? r[1] : report.reason) + (report.txt ? ' — ' + report.txt.trim() : ''));
      setReport(null);
      notify(lang === 'ar' ? 'شكراً، سيراجع فريق بيعلي هذا الإعلان.' : 'Merci, l’équipe Bi3li va vérifier cette annonce.');
    } catch { notify(t('netErr')); }
  }

  // Message : ouvre (ou retrouve) la conversation avec le vendeur pour cette annonce
  async function message() {
    if (!user) { router.push('/connexion'); return; }
    if (ad.owner === user.id) { notify(lang === 'ar' ? 'هذا إعلانك.' : 'C’est votre annonce.'); return; }
    if (opening) return;
    setOpening(true);
    try {
      const r = await api.openConv(ad.id);
      router.push({ pathname: '/conversation/[id]', params: { id: r.id, adId: ad.id } });
    } catch (e) {
      notify(e.code === 'own_ad' ? (lang === 'ar' ? 'هذا إعلانك.' : 'C’est votre annonce.') : t('netErr'));
    } finally { setOpening(false); }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      {active && <Stack.Screen options={{
        title: cat ? cat[lang] : '',
        // en arabe : accueil + favori à gauche, retour à droite ; en français : favori + accueil à droite
        headerLeft: rtl ? () => <HomeButton /> : undefined,
        headerRight: rtl ? () => <BackButton /> : () => <HomeButton />,
      }} />}
      <ScrollView contentContainerStyle={{ paddingBottom: 110 + bottomInset }}>
        {/* Favori : bouton seul sur la photo (séparé de l'accueil dans l'en-tête) */}
        <FavButton adId={ad.id} size={20} style={[s.favOver, rtl ? { left: 12 } : { right: 12 }]} />
        <Pressable onPress={() => Share.share({ message: [cardHead, priceText(ad, lang), link].filter(Boolean).join('\n') + '\n\n' + brandLine(lang) }).catch(() => {})} hitSlop={8}
          accessibilityLabel="Partager l'annonce"
          style={({ pressed }) => [s.shareOver, rtl ? { left: 56 } : { right: 56 }, pressed && { opacity: 0.7 }]}>
          <SvgXml xml={SHARE_SVG} width={20} height={20} />
        </Pressable>
        {photos.length > 0 ? (
          <View>
            {/* ScrollView simple (pas de FlatList) : une FlatList dans la page horizontale des annonces s'affichait à la verticale */}
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={{ width: W, height: W }}
              onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / W))}>
              {photos.map((item, i) => (
                <Pressable key={item + i} onPress={() => setViewer(i)}>
                  <Image source={item} style={{ width: W, height: W }} contentFit="cover" />
                </Pressable>
              ))}
            </ScrollView>
            {photos.length > 1 && <Text style={s.counter}>{index + 1} / {photos.length}</Text>}
          </View>
        ) : heroVideo ? (
          <AdVideo url={mediaUrl(ad.video)} width={W} label={t('playVid')} />
        ) : heroVoice ? (
          <View style={[s.noPhoto, { height: W * 0.5 }]}><Ic as={Mic} size={52} color={colors.primary} sw={1.6} /></View>
        ) : <View style={[s.noPhoto, { height: W * 0.5 }]}><Ic as={Camera} size={44} color={colors.muted} sw={1.5} /></View>}

        {((photos.length > 0 && !!ad.video) || !!ad.voice) && (
          <View style={[s.box, { paddingBottom: 0 }]}>
            {photos.length > 0 && !!ad.video && <AdVideo url={mediaUrl(ad.video)} width={W - 32} label={t('playVid')} />}
            {!!ad.voice && <AdVoice adId={ad.id} dataUrl={ad.voice} label={t('listenVoice')} />}
          </View>
        )}

        <View style={s.box}>
          {/* Annonce précédente / suivante de la liste (on peut aussi glisser l'écran) */}
          {!!nav && nav.total > 1 && (
            <View style={s.navRow}>
              {/* icônes plutôt que « ‹ › » : en arabe, le texte retournait les flèches et « 4 / 40 » */}
              <Pressable disabled={!nav.prev} onPress={nav.prev} hitSlop={8} style={[s.navBtn, !nav.prev && { opacity: 0.3 }]}>
                <Ic as={ChevronLeft} size={16} color={colors.primaryDark} />
                <Text style={s.navTxt}>{lang === 'ar' ? 'السابق' : 'Précédente'}</Text>
              </Pressable>
              <Text style={s.navPos}>{ltr(nav.pos + ' / ' + nav.total)}</Text>
              <Pressable disabled={!nav.next} onPress={nav.next} hitSlop={8} style={[s.navBtn, !nav.next && { opacity: 0.3 }]}>
                <Text style={s.navTxt}>{lang === 'ar' ? 'التالي' : 'Suivante'}</Text>
                <Ic as={ChevronRight} size={16} color={colors.primaryDark} />
              </Pressable>
            </View>
          )}
          {ad.status === 'sold' && <Text style={s.sold}>{t('sold')}</Text>}
          {ad.tauto ? <Text style={[s.title, align]}>{adSubInfo(ad, lang, t) || ad.title}</Text> : <Text style={[s.title, align]}>{ad.title}</Text>}
          <Text style={[s.price, align]}>{priceText(ad, lang)}</Text>
          {/* Négociable + équivalent en anciennes ouguiyas */}
          {(ad.nego || (ad.price > 0 && !ad.hidep && ad.punit !== 'old')) && (
            <View style={[s.priceRow, rtl && { flexDirection: 'row-reverse' }]}>
              {!!ad.nego && !ad.hidep && <Text style={s.nego}>{lang === 'ar' ? 'قابل للتفاوض' : 'Négociable'}</Text>}
              {ad.price > 0 && !ad.hidep && ad.punit !== 'old' && <Text style={[s.old, align]}>{(lang === 'ar' ? 'أي ' : 'soit ') + '\u2066' + Math.round(ad.price * 10).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + '\u2069' + (lang === 'ar' ? ' أوقية قديمة' : ' anciennes UM')}</Text>}
            </View>
          )}
          <IconText icon={MapPin} rtl={rtl} size={15} gap={4} iconColor={colors.muted} style={s.muted} text={[cityName(ad.city, lang), ad.hood ? (lang === 'ar' ? HOOD_AR[ad.hood] || ad.hood : ad.hood) : ''].filter(Boolean).join(' · ') + '  ·  ' + timeAgo(ad.t, lang)} />

          {/* Détails de l'annonce (comme sur le site) : critères clés en cases, puis le tableau (5 lignes, puis « tout voir ») */}
          {(() => {
            const det = adDetailRows(ad, lang);
            if (!det) return null;
            const keys = adKeyFacts(det);
            const rows = allDet ? det.rows : det.rows.slice(0, 5);
            return (
              <>
                {keys.length > 0 && (
                  <View style={[s.keys, rtl && { flexDirection: 'row-reverse' }]}>
                    {keys.map((r) => (
                      <View key={r.k} style={s.key}>
                        <Ic as={FACT_IC[r.k] || Tag} size={20} color={colors.primaryDark} />
                        <Text style={s.keyVal} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{r.val}</Text>
                        <Text style={s.keyLbl} numberOfLines={1}>{/km$/.test(r.k) ? (lang === 'ar' ? 'العداد' : 'Kilométrage') : r.label}</Text>
                      </View>
                    ))}
                  </View>
                )}
                <Text style={[s.h2, align]}>{det.title}</Text>
                <View style={s.detBox}>
                  {rows.map((r, i) => (
                    <View key={r.k} style={[s.detRow, rtl && { flexDirection: 'row-reverse' }, i === rows.length - 1 && { borderBottomWidth: 0 }]}>
                      <Text style={[s.detLabel, align]}>{r.label}</Text>
                      <Text style={[s.detVal, rtl ? { textAlign: 'left' } : { textAlign: 'right' }]}>{r.val}</Text>
                    </View>
                  ))}
                </View>
                {det.rows.length > 5 && (
                  <Pressable onPress={() => setAllDet(!allDet)} style={({ pressed }) => [s.moreBtn, rtl && { flexDirection: 'row-reverse' }, pressed && { opacity: 0.7 }]}>
                    <Text style={s.moreTxt}>{allDet ? (lang === 'ar' ? 'عرض أقل' : 'Voir moins') : (lang === 'ar' ? 'عرض كل التفاصيل (' + det.rows.length + ')' : 'Voir tous les détails (' + det.rows.length + ')')}</Text>
                    <Ic as={allDet ? ChevronUp : ChevronDown} size={20} color={colors.primaryDark} />
                  </Pressable>
                )}
              </>
            );
          })()}

          {/* Partage dans les groupes WhatsApp (comme sur le site) */}
          <Pressable onPress={shareWa} style={({ pressed }) => [s.waShare, rtl && { flexDirection: 'row-reverse' }, pressed && { opacity: 0.7 }]}>
            <Ionicons name="logo-whatsapp" size={20} color="#1E8E3E" />
            <Text style={s.waShareTxt}>{lang === 'ar' ? 'مشاركة على واتساب' : 'Partager sur WhatsApp'}</Text>
          </Pressable>

          {!!ad.desc && (
            <>
              <Text style={[s.h2, align]}>{t('description')}</Text>
              <Text style={[s.desc, align]}>{ad.desc}</Text>
            </>
          )}

          <Text style={[s.h2, align]}>{t('seller')}</Text>
          <Pressable onPress={() => router.push('/vendeur/' + ad.owner)} style={[s.seller, rtl && { flexDirection: 'row-reverse' }]}>
            {seller?.avatar ? <Image source={mediaUrl(seller.avatar)} style={s.avatar} /> : <View style={[s.avatar, s.avatarEmpty]}><Ic as={User} size={22} color={colors.muted} /></View>}
            <View style={{ flex: 1 }}>
              <Text style={[s.sellerName, align]}>{ad.shop?.name || ad.seller}</Text>
              <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}>
                <Text style={[s.muted, align, seller?.verified && { color: colors.primaryDark }]}>{seller ? (seller.verified ? t('verifiedNum') : t('notVerified')) : ' '}</Text>
                {!!seller?.rating?.n && <IconText icon={Star} rtl={rtl} size={14} gap={3} iconColor="#F2B632" style={s.muted} text={seller.rating.avg + ' (' + seller.rating.n + ')'} />}
              </View>
            </View>
            <Ic as={rtl ? ChevronLeft : ChevronRight} size={20} color={colors.muted} />
          </Pressable>

          {/* Conseils de sécurité (comme sur le site) */}
          {!(user && ad.owner === user.id) && (
            <View style={s.tips}>
              <IconText icon={ShieldCheck} rtl={rtl} size={18} gap={6} iconColor={colors.primaryDark} style={s.tipsT} text={lang === 'ar' ? 'نصائح للشراء بأمان' : 'Conseils pour acheter en confiance'} />
              {(lang === 'ar'
                ? ['التقِ بالبائع في مكان عام وفي النهار.', 'افحص السلعة (وأوراق المركبة) قبل الدفع.', 'لا تدفع أبداً مسبقاً، ولا حتى عبر بنكيلي أو مصرفي أو سداد.']
                : ['Rencontrez le vendeur dans un lieu public, de jour.', 'Vérifiez l’article (et les papiers d’un véhicule) avant de payer.', 'Ne payez jamais à l’avance, même par Bankily, Masrvi ou Sedad.']
              ).map((x) => <Text key={x} style={[s.tip, align]}>{'•  ' + x}</Text>)}
            </View>
          )}

          {/* Signaler : bouton bien visible */}
          {!(user && ad.owner === user.id) && (
            <Pressable onPress={() => (user ? setReport({ reason: '', txt: '' }) : router.push('/connexion'))} style={({ pressed }) => [s.reportBtn, rtl && { flexDirection: 'row-reverse' }, pressed && { opacity: 0.7 }]}>
              <Ic as={Flag} size={18} color={colors.danger} />
              <Text style={s.reportTxt}>{lang === 'ar' ? 'الإبلاغ عن هذا الإعلان' : 'Signaler cette annonce'}</Text>
            </Pressable>
          )}

          {/* Annonces similaires : grille de 2 colonnes (comme l'accueil), qui défile de haut en bas avec la page.
              Pas de rangée horizontale : elle entrait en conflit avec le glissement d'une annonce à l'autre. */}
          {similar.length > 0 && (
            <>
              <Text style={[s.h2, align]}>{lang === 'ar' ? 'إعلانات مشابهة' : 'Annonces similaires'}</Text>
              <View style={{ marginHorizontal: -11 }}>
                {Array.from({ length: Math.ceil(Math.min(similar.length, simN) / 2) }, (_, r) => (
                  <View key={r} style={{ flexDirection: rtl ? 'row-reverse' : 'row' }}>
                    {[0, 1].map((c) => { const a = similar[r * 2 + c]; return a && r * 2 + c < simN
                      ? <View key={a.id} style={{ flex: 1 }}><AdCard ad={a} list={similar} /></View>
                      : <View key={'e' + c} style={{ flex: 1 }} />; })}
                  </View>
                ))}
              </View>
              {similar.length > simN && (
                <Pressable onPress={() => setSimN(similar.length)} style={({ pressed }) => [s.moreBtn, rtl && { flexDirection: 'row-reverse' }, pressed && { opacity: 0.7 }]}>
                  <Text style={s.moreTxt}>{lang === 'ar' ? 'عرض المزيد' : 'Voir plus'}</Text>
                  <Ic as={ChevronDown} size={20} color={colors.primaryDark} />
                </Pressable>
              )}
            </>
          )}

          {/* Administrateur : modifier ou supprimer n'importe quelle annonce (comme sur le site) */}
          {(user?.admin || team) && ad.owner !== user.id && (
            <View style={s.adminBox}>
              <Text style={[s.adminT, align]}>{user?.admin ? (lang === 'ar' ? 'إدارة' : 'Administration') : (lang === 'ar' ? 'بائعك (جلب البائعين)' : 'Votre vendeur (recrutement)')}</Text>
              <View style={[s.adminRow, rtl && { flexDirection: 'row-reverse' }]}>
                <Pressable style={[s.adminBtn, { backgroundColor: colors.primary }]} onPress={() => router.push('/modifier/' + ad.id)}>
                  <IconText icon={Pencil} rtl={rtl} center size={15} gap={5} style={s.actionTxt} text={lang === 'ar' ? 'تعديل' : 'Modifier'} />
                </Pressable>
                {user?.admin && (
                  <Pressable style={[s.adminBtn, { backgroundColor: colors.danger }]} onPress={confirmAdminDelete}>
                    <IconText icon={Trash2} rtl={rtl} center size={15} gap={5} style={s.actionTxt} text={lang === 'ar' ? 'حذف' : 'Supprimer'} />
                  </Pressable>
                )}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Photos en plein écran (toucher une photo) : on fait défiler, on peut zoomer avec deux doigts sur iPhone */}
      <Modal visible={viewer !== null} transparent={false} animationType="fade" onRequestClose={() => { zoomed.current = false; setViewer(null); }}>
        <Animated.View style={{ flex: 1, backgroundColor: '#000', transform: [{ translateY: drag }], opacity: drag.interpolate({ inputRange: [0, H], outputRange: [1, 0.3] }) }} {...swipe.panHandlers}>
          <ScrollView
            horizontal pagingEnabled showsHorizontalScrollIndicator={false} alwaysBounceVertical={false}
            ref={(r) => { if (r && !r.__placed) { r.__placed = true; setTimeout(() => r.scrollTo({ x: W * (viewer || 0), animated: false }), 0); } }}
            contentOffset={{ x: W * (viewer || 0), y: 0 }}
            onMomentumScrollEnd={(e) => setViewerIdx(Math.round(e.nativeEvent.contentOffset.x / W))}>
            {photos.map((item, i) => (
              <ScrollView key={'v' + i} style={{ width: W }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
                maximumZoomScale={4} minimumZoomScale={1} centerContent showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}
                alwaysBounceVertical={false}
                scrollEventThrottle={16} onScroll={(e) => { zoomed.current = e.nativeEvent.zoomScale > 1.01; }}>
                <Image source={item} style={{ width: W, height: H * 0.8 }} contentFit="contain" />
              </ScrollView>
            ))}
          </ScrollView>
          {/* Retour : flèche en haut, toujours visible (sinon glisser l'image vers le bas) */}
          <Pressable onPress={() => { zoomed.current = false; setViewer(null); }} hitSlop={12}
            style={[s.back, { top: insets.top + 8 }, rtl ? { right: 14 } : { left: 14 }]}>
            <Text style={s.backTxt}>{rtl ? '›' : '‹'}</Text>
          </Pressable>
          {photos.length > 1 && <Text style={[s.viewerCount, { bottom: insets.bottom + 20 }]}>{(viewerIdx ?? viewer ?? 0) + 1} / {photos.length}</Text>}
        </Animated.View>
      </Modal>

      {/* Signaler l'annonce */}
      <Modal visible={!!report} transparent animationType="fade" onRequestClose={() => setReport(null)}>
        <KbAvoid style={s.overlay}>
          {/* La fenêtre défile si elle ne tient pas au-dessus du clavier ; à l'ouverture du clavier, on descend au champ et aux boutons */}
          <ScrollView ref={repScroll} style={[s.sheet, { flexGrow: 0, flexShrink: 1, padding: 0 }]} contentContainerStyle={{ padding: 18, gap: 10 }}
            keyboardShouldPersistTaps="handled" onContentSizeChange={() => { if (repFocus.current) repScroll.current?.scrollToEnd({ animated: true }); }}>
            <IconText icon={Flag} rtl={rtl} center size={18} iconColor={colors.danger} style={s.sheetT} text={lang === 'ar' ? 'لماذا تبلغ عن هذا الإعلان؟' : 'Pourquoi signaler cette annonce ?'} />
            {REASONS.map(([k, fr, ar]) => (
              <Pressable key={k} style={[s.reason, report?.reason === k && s.reasonOn]} onPress={() => setReport({ ...report, reason: k })}>
                <Text style={[s.reasonTxt, align, report?.reason === k && { color: '#fff' }]}>{lang === 'ar' ? ar : fr}</Text>
              </Pressable>
            ))}
            <TextInput style={[s.input, align]} value={report?.txt || ''} onChangeText={(v) => setReport({ ...report, txt: v })}
              placeholder={lang === 'ar' ? 'تفاصيل (اختياري)' : 'Détails (facultatif)'} placeholderTextColor={colors.muted} multiline maxLength={250}
              onFocus={() => { repFocus.current = true; [150, 400, 700].forEach((ms) => setTimeout(() => repScroll.current?.scrollToEnd({ animated: true }), ms)); }}
              onBlur={() => { repFocus.current = false; }} />
            <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap: 8 }}>
              <Pressable style={[s.sheetBtn, { backgroundColor: '#EEF5F0' }]} onPress={() => setReport(null)}>
                <Text style={[s.sheetBtnTxt, { color: colors.primaryDark }]}>{lang === 'ar' ? 'إلغاء' : 'Annuler'}</Text>
              </Pressable>
              <Pressable style={[s.sheetBtn, { backgroundColor: colors.danger }, !report?.reason && { opacity: 0.4 }]} disabled={!report?.reason} onPress={sendReport}>
                <Text style={s.sheetBtnTxt}>{lang === 'ar' ? 'إرسال البلاغ' : 'Envoyer'}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KbAvoid>
      </Modal>

      {user && ad.owner === user.id ? (
        <View style={[s.bar, { paddingBottom: 10 + insets.bottom }]}>
          <Pressable style={[s.action, { backgroundColor: colors.primary }]} onPress={() => router.push('/modifier/' + ad.id)}>
            <IconText icon={Pencil} rtl={rtl} center size={17} style={s.actionTxt} text={lang === 'ar' ? 'تعديل' : 'Modifier'} />
          </Pressable>
          <Pressable style={[s.action, s.actionLight]} onPress={() => router.push('/mes-annonces')}>
            <IconText icon={Megaphone} rtl={rtl} center size={17} style={[s.actionTxt, { color: colors.primaryDark }]} text={lang === 'ar' ? 'إعلاناتي' : 'Mes annonces'} />
          </Pressable>
        </View>
      ) : ad.status !== 'sold' && !!phone && (
        <View style={[s.bar, { paddingBottom: 10 + insets.bottom }]}>
          {/* Boutons selon les choix du vendeur : WhatsApp / appels décochés dans le formulaire = boutons cachés ; la messagerie reste toujours */}
          {(!ad.contacts || !!ad.contacts.wa) && <Pressable style={[s.action, { backgroundColor: colors.whatsapp }]} onPress={whatsapp}><View style={s.actionRow}><Ionicons name="logo-whatsapp" size={18} color="#fff" /><Text style={s.actionTxt}>{t('whatsapp')}</Text></View></Pressable>}
          {(!ad.contacts || !!ad.contacts.call) && <Pressable style={[s.action, { backgroundColor: colors.primary }]} onPress={call}><View style={s.actionRow}><Ionicons name="call-outline" size={18} color="#fff" /><Text style={s.actionTxt}>{t('call')}</Text></View></Pressable>}
          <Pressable style={[s.action, s.actionLight]} onPress={message}><View style={s.actionRow}><Ionicons name="chatbubble-outline" size={18} color={colors.primaryDark} /><Text style={[s.actionTxt, { color: colors.primaryDark }]}>{t('message')}</Text></View></Pressable>
        </View>
      )}
    </View>
  );
}

// Icône de partage en contour (même trait et même couleur que le cœur)
const SHARE_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#374151" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>';

const s = StyleSheet.create({
  navRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  navBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16, backgroundColor: '#EEF5F0' },
  navTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 13 },
  navPos: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  favOver: { position: 'absolute', top: 12, zIndex: 10, elevation: 10 },
  shareOver: { position: 'absolute', top: 12, zIndex: 10, elevation: 10, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  noPhoto: { backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' },
  counter: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10 },
  box: { padding: 16, gap: 6 },
  sold: { alignSelf: 'flex-start', backgroundColor: colors.danger, color: '#fff', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  price: { fontSize: 22, fontWeight: '800', color: colors.primaryDark },
  muted: { color: colors.muted, fontSize: 13 },
  h2: { fontSize: 16, fontWeight: '700', marginTop: 16, color: colors.text },
  desc: { fontSize: 15, lineHeight: 23, color: colors.text },
  waShare: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1.5, borderColor: '#1E8E3E', backgroundColor: colors.white },
  waShareTxt: { color: '#1E8E3E', fontWeight: '800', fontSize: 15 },
  moreBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10, paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  moreTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 15 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 2 },
  nego: { color: colors.primaryDark, backgroundColor: '#E8F1EA', fontWeight: '700', fontSize: 13, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, overflow: 'hidden' },
  old: { color: colors.muted, fontSize: 13 },
  keys: { flexDirection: 'row', gap: 8, marginTop: 14 },
  key: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 12, backgroundColor: '#F3F7F4', borderWidth: 1, borderColor: '#E1ECE4' },
  keyVal: { fontSize: 14, fontWeight: '800', color: colors.text },
  keyLbl: { fontSize: 11, color: colors.muted },
  tips: { marginTop: 18, padding: 14, borderRadius: 12, backgroundColor: '#F3F7F4', borderWidth: 1, borderColor: '#E1ECE4', gap: 6 },
  tipsT: { fontSize: 15, fontWeight: '800', color: colors.primaryDark },
  tip: { fontSize: 14, lineHeight: 21, color: colors.text },
  reportBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#F1C9C4', backgroundColor: '#FDF3F2' },
  reportTxt: { color: colors.danger, fontWeight: '700', fontSize: 15 },
  detBox: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.white, paddingHorizontal: 12 },
  detRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  detLabel: { flex: 1, fontSize: 14, color: colors.muted },
  detVal: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.m, backgroundColor: colors.bg },
  avatar: { width: 46, height: 46, borderRadius: 23 },
  avatarEmpty: { backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  link: { color: colors.primaryDark, fontWeight: '700', marginTop: 8 },
  report: { color: colors.muted, fontSize: 13, textDecorationLine: 'underline' },
  adminBox: { marginTop: 18, borderWidth: 1, borderColor: colors.danger, borderRadius: radius.m, padding: 12, gap: 8 },
  adminT: { color: colors.danger, fontWeight: '700', fontSize: 13 },
  adminRow: { flexDirection: 'row', gap: 8 },
  adminBtn: { flex: 1, borderRadius: radius.m, paddingVertical: 11, alignItems: 'center' },
  back: { position: 'absolute', zIndex: 10, elevation: 10, width: 42, height: 42, borderRadius: 21, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  backTxt: { color: '#111', fontSize: 30, lineHeight: 34, fontWeight: '600' },
  viewerCount: { position: 'absolute', alignSelf: 'center', color: '#fff', fontWeight: '700', backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 3, borderRadius: 10 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: colors.white, borderRadius: radius.l, padding: 18, gap: 10 },
  sheetT: { fontSize: 17, fontWeight: '800', textAlign: 'center', color: colors.text, marginBottom: 4 },
  reason: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, paddingVertical: 11, paddingHorizontal: 14 },
  reasonOn: { backgroundColor: colors.danger, borderColor: colors.danger },
  reasonTxt: { fontSize: 15, color: colors.text, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, padding: 12, minHeight: 60, fontSize: 15, backgroundColor: colors.bg, textAlignVertical: 'top', color: colors.text },
  sheetBtn: { flex: 1, borderRadius: radius.m, paddingVertical: 13, alignItems: 'center' },
  sheetBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sellerName: { fontSize: 16, fontWeight: '700', color: colors.text },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 8, padding: 10, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.border },
  action: { flex: 1, borderRadius: radius.m, paddingVertical: 13, alignItems: 'center' },
  actionLight: { backgroundColor: '#EEF5F0' },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  actionTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
