// Page d'un vendeur ou d'une boutique : identité, note, abonnés, « répond vite », boutique (adresse, horaires),
// suivre, WhatsApp de la boutique, laisser un avis (seulement après un échange de messages), ses annonces, les avis.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import BackButton from '../../src/components/BackButton';
import HomeButton from '../../src/components/HomeButton';
import KbAvoid from '../../src/components/KbAvoid';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { api, mediaUrl } from '../../src/api';
import { makePoster } from '../../src/media';
import { pickPhotos, preparePhoto } from '../../src/photos';
import { useAuth } from '../../src/auth';
import AdCard from '../../src/components/AdCard';
import { useLang } from '../../src/i18n';
import { notify } from '../../src/notify';
import { cityName } from '../../src/places';
import { typeInfo, typeOf } from '../../src/shopTypes';
import { getAllAds } from '../../src/store';
import { colors, radius } from '../../src/theme';
import WaLabel from '../../src/components/WaLabel';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import Bell from 'lucide-react-native/icons/bell';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Play from 'lucide-react-native/icons/play';
import Zap from 'lucide-react-native/icons/zap';
import Camera from 'lucide-react-native/icons/camera';
import Clock from 'lucide-react-native/icons/clock';
import House from 'lucide-react-native/icons/house';
import Link from 'lucide-react-native/icons/link';
import Map from 'lucide-react-native/icons/map';
import MapPin from 'lucide-react-native/icons/map-pin';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Phone from 'lucide-react-native/icons/phone';
import Star from 'lucide-react-native/icons/star';
import Store from 'lucide-react-native/icons/store';
import Truck from 'lucide-react-native/icons/truck';
import UserCheck from 'lucide-react-native/icons/user-check';
import UserPlus from 'lucide-react-native/icons/user-plus';
import Users from 'lucide-react-native/icons/users';
import { Ionicons } from '@expo/vector-icons';
import ReelsScreen from '../../src/components/ReelsScreen';
import ShareArrow from '../../src/components/ShareArrow';
import { ensureNotifications } from '../../src/push';
import { IconText } from '../../src/components/Icon';
import { warmFirst } from '../../src/reelsPrefetch';
import { markStale } from '../../src/reelsFresh';

const T = {
  fr: {
    since: 'Membre depuis {d}', contactWa: 'Contacter sur WhatsApp', mapsBtn: 'Itinéraire', verified: 'Numéro vérifié ✓', shopOk: 'Boutique vérifiée ✓', agency: 'Agence immobilière', reactive: 'Répond vite',
    contactT: 'Contacter {n}', contactB: 'Contacter', msgB: 'Envoyer un message', callB: 'Appeler', noMsg: 'Pas d’annonce en ligne : ouvrez une annonce pour écrire.',
    followers: '{n} abonné(s)', follow: '+ Suivre', following: '✓ Abonné', ads: 'Annonces ({n})', noAds: 'Aucune annonce en ligne.', reelsT: 'Reels ({n})', noReels: 'Aucun reel publié.',
    reviews: 'Avis ({n})', noRev: 'Pas encore d’avis.', more: 'Voir tous les avis', less: 'Réduire', rate: 'Laisser un avis', myRate: 'Modifier mon avis',
    rateT: 'Votre avis sur {n}', ratePh: 'Votre commentaire (facultatif)', send: 'Envoyer', cancel: 'Annuler', thanks: 'Merci pour votre avis !',
    noContact: 'Vous pouvez donner un avis après avoir échangé des messages avec ce vendeur.', err: 'Action impossible. Vérifiez votre connexion.',
    wa: 'WhatsApp de la boutique', addr: 'Adresse', hours: 'Horaires', market: 'Marché', deliv: 'Livraison possible', share: 'Partager la boutique', seeMore: 'Voir plus', infos: 'Voir les infos', notif: 'Alertes des nouvelles annonces', shopVerify: 'Vérifier la boutique', shopUnverify: 'Retirer la coche', waShort: 'WhatsApp', followShort: 'Suivre', followingShort: 'Abonné', msgShort: 'Message', shareShort: 'Partager', shopDetails: 'Détails du magasin', createShop: 'Créer la boutique',
  },
  ar: {
    since: 'عضو منذ {d}', contactWa: 'راسل المتجر على واتساب', mapsBtn: 'الطريق', verified: 'رقم مؤكَّد ✓', shopOk: 'متجر موثّق ✓', agency: 'وكالة عقارية', reactive: 'يرد بسرعة',
    contactT: 'تواصل مع {n}', contactB: 'تواصل', msgB: 'أرسل رسالة', callB: 'اتصال', noMsg: 'لا يوجد إعلان منشور: افتح إعلاناً لتكتب.',
    followers: 'المتابعون: {n}', follow: '+ متابعة', following: '✓ تتابعه', ads: 'الإعلانات ({n})', noAds: 'لا توجد إعلانات منشورة.', reelsT: 'ريلز ({n})', noReels: 'لا توجد ريلز منشورة.',
    reviews: 'التقييمات ({n})', noRev: 'لا توجد تقييمات بعد.', more: 'عرض كل التقييمات', less: 'إخفاء', rate: 'قيّم هذا البائع', myRate: 'تعديل تقييمي',
    rateT: 'تقييمك لـ {n}', ratePh: 'تعليقك (اختياري)', send: 'إرسال', cancel: 'إلغاء', thanks: 'شكراً على تقييمك!',
    noContact: 'يمكنك التقييم بعد تبادل الرسائل مع هذا البائع.', err: 'تعذّر تنفيذ العملية. تحقق من الاتصال.',
    wa: 'واتساب المتجر', addr: 'العنوان', hours: 'أوقات العمل', market: 'السوق', deliv: 'التوصيل ممكن', share: 'مشاركة المتجر', seeMore: 'عرض المزيد', infos: 'عرض التفاصيل', notif: 'تنبيه بالإعلانات الجديدة', shopVerify: 'توثيق المتجر', shopUnverify: 'إلغاء توثيق المتجر', waShort: 'واتساب', followShort: 'متابعة', followingShort: 'متابَع', msgShort: 'رسالة', shareShort: 'مشاركة', shopDetails: 'تفاصيل المتجر', createShop: 'إنشاء المتجر',
  },
};
const Stars = ({ n, size = 14 }) => <View style={{ flexDirection: 'row', gap: 1 }}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} color={i <= Math.round(n) ? '#F2B632' : '#E6DFCF'} fill={i <= Math.round(n) ? '#F2B632' : '#E6DFCF'} strokeWidth={1.5} />)}</View>;

// Nombre de vues en court : 1,2k
const VIEWS_MIN = 1; // compteur de vues affiché dès la première vue
const fmtViews = (n) => (n >= 1000 ? (Math.round(n / 100) / 10) + 'k' : String(n || 0));

// Bouton rond d'action (style Snapchat) : icône, libellé dessous
function ActBtn({ label, onPress, bg = '#EEF5F0', strong = false, children }) {
  return (
    <Pressable style={s.actItem} onPress={onPress} accessibilityLabel={label}>
      <View style={[s.actCircle, strong && s.actStrong, { backgroundColor: bg }]}>{children}</View>
      <Text style={[s.actLbl, strong && s.actLblStrong]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

// Vignette d'un reel : photo, ou image d'aperçu. Sans image, case grise avec l'icône de lecture
// (pas de lecteur vidéo par vignette : sur téléphone modeste, plusieurs lecteurs faisaient planter l'appli)
function ReelTile({ item, onPress, onPressIn, s }) {
  // Largeur fixe : un tiers de l'écran (marges comprises), même sur la dernière ligne
  const { width: winW } = useWindowDimensions();
  const tileW = (winW - 10) / 3 - 2;
  const isPhotos = item.kind === 'photos' && item.photos?.[0];
  const src = isPhotos ? item.photos[0] : item.poster || '';
  return (
    <Pressable style={[s.reelTile, { width: tileW, flex: 0 }]} onPress={onPress} onPressIn={() => { if (src && !isPhotos) Image.prefetch(mediaUrl(src)); onPressIn && onPressIn(); }}>
      {src
        ? <Image source={{ uri: mediaUrl(src) }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        : <View style={[StyleSheet.absoluteFill, { backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center' }]}><Play size={22} color="#6b7280" fill="#6b7280" /></View>}
      {(item.views || 0) >= VIEWS_MIN && <View style={s.reelViews}><Play size={10} color="#fff" fill="#fff" /><Text style={s.reelViewsTxt}>{fmtViews(item.views)}</Text></View>}
    </Pressable>
  );
}

export default function Vendeur() {
  const bottomInset = useSafeAreaInsets().bottom; // fin de liste au-dessus des boutons du téléphone
  const { id, tab: startTab, reel: reelParam } = useLocalSearchParams();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions(); // largeur et hauteur de l'écran, pour la couverture et son agrandissement
  const { lang, rtl } = useLang();
  const t = (k, v = {}) => Object.entries(v).reduce((x, [a, b]) => x.replace('{' + a + '}', b), T[lang][k] ?? k);
  const [u, setU] = useState(null);
  const [ads, setAds] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [allRev, setAllRev] = useState(false);
  const [rating, setRating] = useState(null); // { stars, txt } pendant l'écriture d'un avis
  const [busy, setBusy] = useState(false);
  const [descOpen, setDescOpen] = useState(false); // description entière ou deux lignes
  const [renameOpen, setRenameOpen] = useState(false); // équipe : corriger le nom du vendeur
  const [newName, setNewName] = useState('');
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };

  const [contactOpen, setContactOpen] = useState(false);
  const [tab, setTab] = useState(startTab === 'reels' ? 'reels' : 'ads'); // onglets de la boutique : Annonces | Reels
  const [reels, setReels] = useState(null);
  const [reelsOpen, setReelsOpen] = useState(false);
  const [actOpen, setActOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false); // flèche : affiche message et appel avec leur logo
  const [coverOpen, setCoverOpen] = useState(false); // couverture en plein écran, pincer pour zoomer
  const [coverBusy, setCoverBusy] = useState(false); // envoi d'une nouvelle couverture en cours
  useEffect(() => { api.reels(undefined, id).then((d) => setReels(d.reels || [])).catch(() => setReels([])); }, [id]);
  // Notification de reel : ouvrir directement ce reel (si encore disponible), sinon rester sur le profil
  const openedReel = useRef(false);
  useEffect(() => {
    if (!reelParam || !reels || openedReel.current) return;
    openedReel.current = true;
    const i = reels.findIndex((r) => r.id === String(reelParam));
    if (i >= 0) setReelsOpen(i);
  }, [reels, reelParam]);
  // Anciens reels sans image d'aperçu : créée une seule fois, par le téléphone de l'auteur (un reel à la fois)
  const postersDone = useRef(false);
  useEffect(() => {
    if (postersDone.current || !reels || !u || !user || user.id !== u.id) return;
    const todo = reels.filter((r) => r.kind !== 'photos' && r.video && !r.poster);
    if (!todo.length) return;
    postersDone.current = true;
    (async () => {
      for (const r of todo) {
        try {
          const p = await makePoster(mediaUrl(r.video), r.start || 0);
          if (p) await api.reelPoster(r.id, p);
        } catch {}
      }
    })();
  }, [reels, u, user]);
  const load = useCallback(() => {
    api.user(id).then((r) => setU(r.user)).catch(() => setU(false));
    api.userReviews(id).then((r) => setReviews(r.reviews || [])).catch(() => {});
    getAllAds().then((all) => setAds(all.filter((a) => a.owner === id && a.status !== 'sold').sort((x, y) => y.t - x.t))).catch(() => setAds([]));
  }, [id, user?.id]);
  useEffect(() => { load(); }, [load]);

  if (u === false) return <Text style={{ padding: 20 }}>{T[lang].err}</Text>;

  // Contacter : message (via une annonce du vendeur) ou appel (numéro de l'annonce), comme la fiche annonce
  const contactAd = (ads || [])[0];
  const contactPhone = String(contactAd?.phone || '').replace(/[^0-9]/g, '');
  async function sendMsg() {
    setContactOpen(false);
    if (!user) { router.push('/connexion'); return; }
    if (!contactAd) { notify(t('noMsg')); return; }
    try {
      const r = await api.openConv(contactAd.id);
      router.push({ pathname: '/conversation/[id]', params: { id: r.id, adId: contactAd.id } });
    } catch (e) { notify(e.code === 'own_ad' ? (lang === 'ar' ? 'هذا إعلانك.' : 'C’est votre annonce.') : t('err')); }
  }
  function callSeller() {
    setContactOpen(false);
    if (!contactPhone) return;
    api.contact(contactAd.id, 'call').catch(() => {});
    Linking.openURL('tel:+222' + contactPhone).catch(() => {});
  }
  if (!u) return (
    <View style={{ flex: 1, padding: 12, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: colors.border }} />
        <View style={{ flex: 1, gap: 8 }}>
          <View style={{ height: 18, width: '60%', borderRadius: 6, backgroundColor: colors.border }} />
          <View style={{ height: 12, width: '40%', borderRadius: 6, backgroundColor: colors.border }} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {[0, 1, 2, 3, 4, 5].map((i) => <View key={i} style={{ width: '32.8%', aspectRatio: 0.75, borderRadius: 8, backgroundColor: colors.border }} />)}
      </View>
    </View>
  );

  const shop = u.shop;
  const name = shop?.name || u.name;
  const me = user && user.id === u.id;

  async function follow() {
    if (!user) { router.push('/connexion'); return; }
    const on = !u.following;
    setU({ ...u, following: on, followers: u.followers + (on ? 1 : -1) });
    markStale(); // l'onglet Reels recharge sa liste : le bouton « + » de ce vendeur est à jour au retour
    try { await api.follow(u.id, on); } catch { setU(u); notify(t('err')); }
  }
  // Administrateur : vérifier ou retirer la coche de la boutique
  // Équipe : corriger le nom du vendeur (saisi parfois mal par l'agent recruteur)
  async function saveRename() {
    const n = newName.trim();
    if (n.length < 2) { notify(lang === 'ar' ? 'اكتب الاسم.' : 'Écrivez le nom.'); return; }
    try {
      await api.teamRename(u.id, n);
      setU({ ...u, name: n });
      setRenameOpen(false);
    } catch { notify(t('err')); }
  }

  async function toggleShopVerify() {
    if (!shop) return;
    const on = !shop.verified;
    setU({ ...u, shop: { ...shop, verified: on } });
    try { await api.shopVerify(u.id, on); } catch { setU(u); notify(t('err')); }
  }
  async function toggleBell() {
    if (!u.following) return;
    const on = !u.followNotify;
    if (on) ensureNotifications(lang, lang === 'ar'); // demander l'autorisation si elle manque
    setU({ ...u, followNotify: on });
    try { await api.notifyFollow(u.id, on); } catch { setU(u); notify(t('err')); }
  }
  async function sendReview() {
    if (!rating?.stars) return;
    setBusy(true);
    try {
      await api.review(u.id, rating.stars, rating.txt || '');
      setRating(null); notify(t('thanks')); load();
    } catch (e) { notify(e.code === 'no_contact' ? t('noContact') : t('err')); } finally { setBusy(false); }
  }
  const shareLink = shop?.slug ? 'https://bi3li.net/?b=' + shop.slug : null;
  const mapsOk = /^https:\/\/\S*(google\.[a-z.]+|goo\.gl)\S*$/i.test(String(shop?.maps || '').trim());
  const shown = allRev ? reviews : reviews.slice(0, 3);

  // Couverture de la boutique (champ cover du vendeur) ; sans couverture, la page reste comme avant
  const coverUrl = u.cover ? mediaUrl(u.cover) : null;
  // Le propriétaire choisit une nouvelle couverture : même méthode que l'étape 3 de la boutique
  async function changeCover() {
    if (coverBusy) return;
    try {
      const [p] = await pickPhotos('library', 1);
      if (!p) return;
      setCoverBusy(true);
      const data = await preparePhoto(p, 1000, 0.7);
      await api.updateMe({ cover: data });
      const r = await api.user(id);
      setU(r.user);
      notify(lang === 'ar' ? 'تم تحديث صورة الغلاف.' : 'Couverture mise à jour.');
    } catch {
      notify(lang === 'ar' ? 'تعذّر تحديث صورة الغلاف.' : 'Impossible de changer la couverture.');
    } finally { setCoverBusy(false); }
  }
  // Le propriétaire choisit une nouvelle photo de profil (même réglage que la boutique : 400 px)
  async function changeAvatar() {
    try {
      const [p] = await pickPhotos('library', 1);
      if (!p) return;
      const data = await preparePhoto(p, 400, 0.8);
      await api.updateMe({ avatar: data });
      const r = await api.user(id);
      setU(r.user);
      notify(lang === 'ar' ? 'تم تحديث الصورة الشخصية.' : 'Photo de profil mise à jour.');
    } catch {
      notify(lang === 'ar' ? 'تعذّر تحديث الصورة الشخصية.' : 'Impossible de changer la photo de profil.');
    }
  }
  // Couverture de bord à bord, du haut de l'écran (sous la barre d'état) sur une hauteur fixe
  const COVER_H = insets.top + 220;
  const header = (
    <View style={{ marginHorizontal: -5, marginTop: -5 }}>
      {/* Cadre de la zone du haut : couverture, profil, boutons. Les onglets et les reels/annonces sont en dehors */}
      <View style={{ overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#FFFFFF' }}>
        <View style={{ position: 'absolute', top: insets.top, left: 0, right: 0, height: 220 }}>
          {/* Sans couverture : dégradé vert Bi3li à la place */}
          {!coverUrl && (
            <Svg width={winW} height={220} style={{ position: 'absolute', top: 0, left: 0 }}>
              <Defs><LinearGradient id="coverGrad" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#2E6B40" /><Stop offset="0.55" stopColor="#0B6B3A" /><Stop offset="1" stopColor="#C9A24B" /></LinearGradient></Defs>
              <Rect x="0" y="0" width={winW} height={220} fill="url(#coverGrad)" />
            </Svg>
          )}
          {/* Accueil et retour par-dessus la couverture */}
          <View style={rtl ? { position: 'absolute', top: 8, left: 8, right: 8, zIndex: 2, elevation: 2, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' } : { position: 'absolute', top: 8, left: 8, zIndex: 2, elevation: 2, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <BackButton small style={{ width: 44, height: 44, borderRadius: 22, marginHorizontal: 0, borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.12)', shadowOpacity: 0.14, elevation: 2 }} />
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 }}>
              <HomeButton />
            </View>
          </View>
          {!!coverUrl && <Pressable onPress={() => setCoverOpen(true)} style={{ flex: 1 }}><Image source={coverUrl} contentFit="cover" style={{ flex: 1 }} /></Pressable>}
          {me && (
            <Pressable onPress={changeCover} disabled={coverBusy} hitSlop={8} accessibilityLabel={lang === 'ar' ? 'تعديل صورة الغلاف' : 'Modifier la couverture'}
              style={{ position: 'absolute', bottom: 8, left: 10, width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2, alignItems: 'center', justifyContent: 'center' }}>
              {coverBusy ? <ActivityIndicator size="small" color="#000" /> : <Camera size={20} color="#000" strokeWidth={1.8} />}
            </Pressable>
          )}
        </View>
      </View>
      {!!shareLink && (
          <Pressable accessibilityLabel={lang === 'ar' ? 'مشاركة المتجر' : 'Partager la boutique'} hitSlop={8}
            onPress={() => Share.share({ message: name + '\n' + shareLink }).catch(() => {})}
            style={{ position: 'absolute', zIndex: 5, elevation: 5, top: insets.top + 10, ...(rtl ? { right: 56 } : { right: 10 }), width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M14 5l7 6.5-7 6.5v-4c-5 0-8.5 1.5-11 5.5 1-6 4.5-10 11-10.5z" />
            </Svg>
          </Pressable>
        )}
        {!!u.following && (
          <Pressable hitSlop={8} accessibilityLabel={t('notif')} onPress={toggleBell}
            style={{ position: 'absolute', zIndex: 5, elevation: 5, top: insets.top + 10, ...(rtl ? { right: shareLink ? 108 : 56 } : { right: shareLink ? 66 : 10 }), width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2, alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={24} color={u.followNotify ? '#0B6B3A' : '#000'} fill={u.followNotify ? '#0B6B3A' : 'none'} strokeWidth={1.8} />
          </Pressable>
        )}
      <View style={{ padding: 12, gap: 8, marginTop: COVER_H - 55 }}>
        {/* Le profil chevauche le bas du bandeau, le nom reste sous le bandeau */}
        <View style={[row, { gap: 10, alignItems: 'flex-end' }]}>
          <View style={{ width: 110, height: 110 }}>
            {u.avatar ? (
              <Pressable onPress={() => setPhotoOpen(true)} accessibilityLabel={lang === 'ar' ? 'تكبير الصورة' : 'Agrandir la photo'}>
                <Image source={mediaUrl(u.avatar)} style={[s.avatar, { borderWidth: 3, borderColor: '#fff' }]} />
              </Pressable>
            ) : <View style={[s.avatar, s.avatarEmpty]}><Text style={s.initial}>{(name || '?').trim().charAt(0).toUpperCase()}</Text></View>}
            {me && (
              <Pressable onPress={changeAvatar} hitSlop={8} accessibilityLabel={lang === 'ar' ? 'تعديل الصورة الشخصية' : 'Modifier la photo de profil'}
                style={{ position: 'absolute', bottom: 2, right: 2, width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2, alignItems: 'center', justifyContent: 'center' }}>
                <Camera size={18} color="#000" strokeWidth={1.8} />
              </Pressable>
            )}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <View style={[row, { alignItems: 'center', gap: 6 }]}>
              {shop ? <IconText icon={Store} rtl={rtl} size={17} style={s.name} text={name} /> : <Text style={[s.name, al]}>{name}</Text>}
              {/* coche bleue : seulement pour une boutique vérifiée par l'administrateur */}
              {!!shop?.verified && <BadgeCheck size={20} color={colors.primary} fill={colors.primary} stroke="#FFFFFF" strokeWidth={2} />}
            </View>
            <IconText icon={u.city ? MapPin : null} rtl={rtl} size={12} gap={3} iconColor={colors.muted} style={s.muted} text={[u.city && cityName(u.city, lang)].filter(Boolean).join('  ·  ')} />
            {u.rating?.n > 0 && <View style={[row, { gap: 6, alignItems: 'center' }]}><Stars n={u.rating.avg} size={12} /><Text style={s.muted}>{u.rating.avg} ({u.rating.n})</Text></View>}
          </View>
        </View>
        <View style={[s.badges, row]}>
          {shop && <View style={[s.badge, s.badgeRow]}><House size={12} color={colors.text} strokeWidth={2} /><Text style={s.badgeTxt}>{typeInfo(typeOf(shop))[lang === 'ar' ? 'ar' : 'fr']}</Text></View>}
          {u.reactive && <View style={[s.badge, s.badgeRow]}><Zap size={12} color="#B7791F" fill="#F2B632" strokeWidth={2} /><Text style={s.badgeTxt}>{t('reactive')}</Text></View>}
          <View style={[s.badge, s.badgeRow]}><Users size={12} color={colors.text} strokeWidth={2} /><Text style={s.badgeTxt}>{t('followers', { n: u.followers })}</Text></View>
        </View>
        {shop && (
          <View style={{ gap: 6 }}>
            {!!shop.desc && (
              <Pressable onPress={() => setDescOpen(!descOpen)}>
                <Text style={[s.text, al, { fontSize: 13, fontWeight: '400', lineHeight: 19 }]} numberOfLines={descOpen ? undefined : 1}>{shop.desc}</Text>
              </Pressable>
            )}
            {descOpen && (
              <View style={s.infoBox}>
                <IconText icon={Clock} rtl={rtl} size={13} iconColor={colors.muted} style={s.muted} text={t('since', { d: new Date(u.since).toLocaleDateString(lang === 'ar' ? 'ar' : 'fr-FR', { month: 'long', year: 'numeric' }) })} />
                {!!(shop.city || shop.addr) && <IconText icon={MapPin} rtl={rtl} size={13} iconColor={colors.muted} style={s.muted} text={[shop.city && cityName(shop.city, lang), shop.addr].filter(Boolean).join(' · ')} />}
                {!!shop.hours && <IconText icon={Clock} rtl={rtl} size={13} iconColor={colors.muted} style={s.muted} text={shop.hours} />}
                {!!shop.hood && <IconText icon={MapPin} rtl={rtl} size={13} iconColor={colors.muted} style={s.muted} text={shop.hood} />}
                {!!shop.market && <IconText icon={Store} rtl={rtl} size={13} iconColor={colors.muted} style={s.muted} text={t('market') + ' : ' + shop.market} />}
                {shop.deliv && <IconText icon={Truck} rtl={rtl} size={13} iconColor={colors.muted} style={s.muted} text={t('deliv') + (shop.delivNote ? ' — ' + shop.delivNote : '')} />}
                {mapsOk && (
                  <Pressable hitSlop={6} onPress={() => Linking.openURL(shop.maps.trim())}>
                    <IconText icon={Map} rtl={rtl} size={13} style={s.link} text={t('mapsBtn')} />
                  </Pressable>
                )}
              </View>
            )}
            {shop.desc?.length > 60 && (
              <Pressable hitSlop={6} onPress={() => setDescOpen(!descOpen)}>
                <Text style={[s.link, al]}>{descOpen ? t('less') : t('seeMore')}</Text>
              </Pressable>
            )}
          </View>
        )}
        <View style={[row, { gap: 8, alignItems: 'center' }]}>
          {!me && (
            <Pressable onPress={follow} style={[s.pill, u.following ? s.pillLight : s.pillYellow]}>
              {u.following ? <UserCheck size={18} color={colors.primaryDark} /> : <UserPlus size={18} color="#1C2A22" />}
              <Text style={[s.pillTxt, { color: u.following ? colors.primaryDark : '#1C2A22' }]}>{u.following ? t('followingShort') : t('followShort')}</Text>
            </Pressable>
          )}
          {shop && !!shop.wa && (
            <Pressable onPress={() => Linking.openURL('https://wa.me/222' + shop.wa)} style={[s.pill, s.pillWa]}>
              <Ionicons name="logo-whatsapp" size={18} color="#fff" />
              <Text style={[s.pillTxt, { color: '#fff' }]}>{t('waShort')}</Text>
            </Pressable>
          )}
          {!me && (
            <Pressable onPress={() => setActOpen(!actOpen)} accessibilityLabel={actOpen ? (lang === 'ar' ? 'إخفاء' : 'Réduire') : (lang === 'ar' ? 'المزيد' : 'Plus')} style={s.arrowBtn}>
              {actOpen ? <ChevronUp size={20} color={colors.primaryDark} /> : <ChevronDown size={20} color={colors.primaryDark} />}
            </Pressable>
          )}
        </View>
        {actOpen && !me && (
          <View style={[row, { gap: 8 }]}>
            {/* Même colonnes que la rangée du dessus : appel sous Suivre, message sous WhatsApp, vide sous la flèche */}
            {!!contactPhone ? (
              <Pressable onPress={callSeller} style={[s.pill, s.pillLight]}>
                <Phone size={18} color={colors.primaryDark} />
                <Text style={[s.pillTxt, { color: colors.primaryDark }]}>{t('callB')}</Text>
              </Pressable>
            ) : <View style={{ flex: 1 }} />}
            <Pressable onPress={() => { setActOpen(false); setContactOpen(true); }} style={[s.pill, s.pillLight]}>
              <MessageCircle size={18} color={colors.primaryDark} />
              <Text style={[s.pillTxt, { color: colors.primaryDark }]}>{t('msgShort')}</Text>
            </Pressable>
            <View style={{ width: 40 }} />
          </View>
        )}
        {(u.teamPost || u.shopOk) && (
          <View style={[row, { gap: 6 }]}>
            {/* Équipe (admin ou جالب بائعين de ce vendeur) : publier une annonce dans son compte, comme sur le site */}
            {/* Équipe : créer la boutique de ce vendeur s'il n'en a pas encore (même formulaire que pour une boutique existante) */}
            {(u.teamPost || u.shopOk) && !shop && u.phone && (
              <Pressable style={[s.btnS, s.btnMain, { flex: 1.2 }]} onPress={() => router.push({ pathname: '/boutique', params: { phone: u.phone, nm: u.name } })}>
                <Text style={s.btnTxtS}>{t('createShop')}</Text>
              </Pressable>
            )}
            {u.teamPost && (
              <Pressable style={[s.btnS, s.btnMain, { flex: 1.2 }]} onPress={() => router.push({ pathname: '/admin/publish', params: { phone: u.phone, name: u.name } })}>
                <Text style={s.btnTxtS}>{lang === 'ar' ? '+ إعلان' : '+ Annonce'}</Text>
              </Pressable>
            )}
          </View>
        )}
        {!!shop && (!!user?.admin || !!user?.recruiter) && (
          <Pressable style={[s.btn, shop.verified ? s.btnLight : s.btnMain]} onPress={toggleShopVerify}>
            <Text style={[s.btnTxt, shop.verified && { color: colors.primaryDark }]}>{shop.verified ? t('shopUnverify') : t('shopVerify')}</Text>
          </Pressable>
        )}
        {/* Équipe (admin, ou recruteur pour son prospect) : modifier la boutique existante, même formulaire que la création */}
        {!!shop && !!u.teamPost && (
          <Pressable style={[s.btn, s.btnLight]} onPress={() => router.push({ pathname: '/boutique', params: { phone: u.phone, nm: u.name } })}>
            <Text style={[s.btnTxt, { color: colors.primaryDark }]}>{lang === 'ar' ? 'تعديل المتجر' : 'Modifier la boutique'}</Text>
          </Pressable>
        )}
        {/* Équipe : corriger le nom du vendeur (compte) */}
        {!!u.teamPost && (
          <Pressable style={[s.btn, s.btnLight]} onPress={() => { setNewName(u.name || ''); setRenameOpen(true); }}>
            <Text style={[s.btnTxt, { color: colors.primaryDark }]}>{lang === 'ar' ? 'تعديل اسم البائع' : 'Modifier le nom'}</Text>
          </Pressable>
        )}
        {/* Photo de profil en grand : un appui sur l'image ferme */}
        <Modal visible={coverOpen} transparent animationType="fade" onRequestClose={() => setCoverOpen(false)}>
          <View style={{ flex: 1, backgroundColor: '#000', justifyContent: 'center' }}>
            <ScrollView maximumZoomScale={3} minimumZoomScale={1} centerContent showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}>
              {!!coverUrl && <Image source={coverUrl} contentFit="contain" style={{ width: winW, height: winH }} />}
            </ScrollView>
            <Pressable onPress={() => setCoverOpen(false)} hitSlop={10} style={{ position: 'absolute', top: 50, right: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
          </View>
        </Modal>
        <Modal visible={photoOpen} transparent animationType="fade" onRequestClose={() => setPhotoOpen(false)}>
          <Pressable onPress={() => setPhotoOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center' }}>
            {!!u.avatar && <Image source={mediaUrl(u.avatar)} style={{ width: 300, height: 300, borderRadius: 150, borderWidth: 3, borderColor: '#fff' }} />}
            <Pressable onPress={() => setPhotoOpen(false)} hitSlop={10} style={{ position: 'absolute', top: 50, right: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={22} color="#fff" />
            </Pressable>
          </Pressable>
        </Modal>
        <Modal visible={renameOpen} transparent animationType="fade" onRequestClose={() => setRenameOpen(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 }}>
            <View style={{ backgroundColor: colors.white, borderRadius: 16, padding: 18, gap: 12 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center' }}>{lang === 'ar' ? 'تعديل اسم البائع' : 'Modifier le nom du vendeur'}</Text>
              <TextInput returnKeyType="done" value={newName} onChangeText={setNewName} maxLength={30} autoFocus
                style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: colors.text, textAlign: lang === 'ar' ? 'right' : 'left' }} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable style={[s.btn, s.btnLight, { flex: 1 }]} onPress={() => setRenameOpen(false)}><Text style={[s.btnTxt, { color: colors.primaryDark }]}>{lang === 'ar' ? 'إلغاء' : 'Annuler'}</Text></Pressable>
                <Pressable style={[s.btn, s.btnMain, { flex: 1 }]} onPress={saveRename}><Text style={s.btnTxt}>{lang === 'ar' ? 'حفظ' : 'Enregistrer'}</Text></Pressable>
              </View>
            </View>
          </View>
        </Modal>
        {!me && u.canReview && (
          <Pressable hitSlop={6} onPress={() => setRating(u.myReview || { stars: 0, txt: '' })}>
            <Text style={[s.link, { textAlign: 'center' }]}>{u.myReview ? t('myRate') : t('rate')}</Text>
          </Pressable>
        )}
      </View>
      </View>
      <View style={[row, { marginTop: 10, borderBottomWidth: 0.5, borderBottomColor: colors.border }]}>
        <Pressable style={[s.uTab, tab === 'ads' && s.uTabOn]} onPress={() => setTab('ads')}>
          <Text style={[s.uTabTxt, tab === 'ads' && s.uTabTxtOn]}>{t('ads', { n: ads ? ads.length : '…' })}</Text>
        </Pressable>
        <Pressable style={[s.uTab, tab === 'reels' && s.uTabOn]} onPress={() => setTab('reels')}>
          <Text style={[s.uTabTxt, tab === 'reels' && s.uTabTxtOn]}>{t('reelsT', { n: reels ? reels.length : '…' })}</Text>
        </Pressable>
      </View>
    </View>
  );

  const footer = (
    <View style={{ padding: 5, gap: 8, marginTop: 10 }}>
      <Text style={[s.h, al]}>{t('reviews', { n: reviews.length })}</Text>
      {reviews.length === 0 ? <Text style={[s.muted, al]}>{t('noRev')}</Text> : shown.map((r, i) => (
        <View key={i} style={s.review}>
          <View style={[row, { justifyContent: 'space-between' }]}>
            <Text style={s.revName}>{r.name}</Text>
            <Stars n={r.stars} />
          </View>
          {!!r.txt && <Text style={[s.text, al]}>{r.txt}</Text>}
          <Text style={[s.muted, al, { fontSize: 11 }]}>{new Date(r.t).toLocaleDateString(lang === 'ar' ? 'ar' : 'fr-FR')}</Text>
        </View>
      ))}
      {reviews.length > 3 && <Pressable onPress={() => setAllRev(!allRev)}><Text style={[s.link, { textAlign: 'center' }]}>{allRev ? t('less') : t('more')}</Text></Pressable>}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: '', headerShown: false }} />
      <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
        data={tab === 'ads' ? (ads || []) : (reels || [])}
        key={tab}
        numColumns={tab === 'ads' ? 2 : 3}
        keyExtractor={(a) => a.id}
        renderItem={({ item, index }) => tab === 'ads'
          ? <AdCard ad={item} list={ads} compact />
          : (
            <ReelTile item={item} onPressIn={() => warmFirst(item)} onPress={() => { warmFirst(item); setReelsOpen(index); }} s={s} />
          )}
        contentContainerStyle={{ padding: 5, paddingBottom: 30 + bottomInset }}
        ListHeaderComponent={header}
        ListEmptyComponent={(tab === 'ads' ? ads : reels) ? <Text style={[s.muted, { textAlign: 'center', padding: 20 }]}>{t(tab === 'ads' ? 'noAds' : 'noReels')}</Text> : <ActivityIndicator color={colors.primary} />}
        ListFooterComponent={footer}
      />

      {/* Reels de la boutique, en plein écran : défilement comme l'onglet Reels */}
      <Modal visible={reelsOpen !== false} transparent animationType="none" onRequestClose={() => setReelsOpen(false)}>
        {reelsOpen !== false && <ReelsScreen sellerId={id} startAt={reelsOpen} onBack={() => setReelsOpen(false)} initialList={reels || undefined} />}
      </Modal>

      {/* Feuille Contacter : message ou appel */}
      <Modal visible={contactOpen} transparent animationType="fade" onRequestClose={() => setContactOpen(false)}>
        <Pressable style={s.overlay} onPress={() => setContactOpen(false)}>
          <Pressable style={s.sheet} onPress={() => {}}>
            <Text style={s.sheetT}>{t('contactT', { n: name })}</Text>
            <Pressable style={[s.btn, s.btnMain]} onPress={sendMsg}><Text style={s.btnTxt}>{t('msgB')}</Text></Pressable>
            {!!contactPhone && (
              <Pressable style={[s.btn, s.btnMain]} onPress={callSeller}><Text style={s.btnTxt}>{t('callB')}</Text></Pressable>
            )}
            <Pressable style={[s.btn, s.btnLight]} onPress={() => setContactOpen(false)}><Text style={[s.btnTxt, { color: colors.primaryDark }]}>{t('cancel')}</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Écrire un avis */}
      <Modal visible={!!rating} transparent animationType="fade" onRequestClose={() => setRating(null)}>
        <KbAvoid style={s.overlay}>
          <View style={s.sheet}>
            <Text style={s.sheetT}>{t('rateT', { n: name })}</Text>
            <View style={[row, { justifyContent: 'center', gap: 6 }]}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} hitSlop={6} onPress={() => setRating({ ...rating, stars: n })}>
                  <Star size={38} color={n <= (rating?.stars || 0) ? '#F2B632' : '#D9D2C1'} fill={n <= (rating?.stars || 0) ? '#F2B632' : 'none'} strokeWidth={1.6} />
                </Pressable>
              ))}
            </View>
            <TextInput style={[s.input, al]} value={rating?.txt || ''} onChangeText={(v) => setRating({ ...rating, txt: v })}
              placeholder={t('ratePh')} placeholderTextColor={colors.muted} multiline maxLength={500} />
            <View style={[row, { gap: 8 }]}>
              <Pressable style={[s.btn, s.btnLight, { flex: 1 }]} onPress={() => setRating(null)}><Text style={[s.btnTxt, { color: colors.primaryDark }]}>{t('cancel')}</Text></Pressable>
              <Pressable style={[s.btn, s.btnMain, { flex: 1 }, !(rating?.stars) && { opacity: 0.4 }]} disabled={!rating?.stars || busy} onPress={sendReview}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{t('send')}</Text>}
              </Pressable>
            </View>
          </View>
        </KbAvoid>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  actRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, paddingTop: 4 },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 999 },
  pillMain: { backgroundColor: colors.primary },
  pillYellow: { backgroundColor: '#F2B632' },
  pillWa: { backgroundColor: '#1E7A45' },
  pillLight: { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: colors.primary },
  pillTxt: { fontSize: 14, fontWeight: '700' },
  arrowBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' },
  uTab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  uTabOn: { borderBottomColor: colors.primary },
  uTabTxt: { fontSize: 14, fontWeight: '600', color: colors.muted },
  uTabTxtOn: { color: colors.primary, fontWeight: '800' },
  actItem: { alignItems: 'center', gap: 6, width: 60 },
  actCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  actLbl: { fontSize: 12, fontWeight: '700', color: colors.text },
  actStrong: { width: 64, height: 64, borderRadius: 32, shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  actLblStrong: { color: colors.primaryDark, fontWeight: '800', fontSize: 13 },
  reelViews: { position: 'absolute', left: 6, top: 6, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 999, paddingHorizontal: 7, paddingVertical: 3 },
  reelViewsTxt: { color: '#fff', fontSize: 11, fontWeight: '700' },
  card: { backgroundColor: colors.white, borderRadius: radius.l, padding: 14, gap: 12, borderWidth: 1, borderColor: colors.border },
  avatar: { width: 110, height: 110, borderRadius: 55 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  tabs: { gap: 8, marginTop: 6 },
  tabBtn: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: radius.m, backgroundColor: colors.bg },
  tabOn: { backgroundColor: colors.primary },
  tabTxt: { fontWeight: '800', color: colors.text, fontSize: 14 },
  tabTxtOn: { color: '#fff' },
  reelTile: { flex: 1, margin: 1, aspectRatio: 9 / 16, borderRadius: radius.m, overflow: 'hidden', backgroundColor: '#111', justifyContent: 'center', alignItems: 'center' },
  reelShade: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' },
  reelCap: { position: 'absolute', left: 6, right: 6, bottom: 6, color: '#fff', fontSize: 12, fontWeight: '700' },
  moreBack: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  moreBox: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 2 },
  moreRow: { paddingVertical: 14, paddingHorizontal: 8 },
  moreTxt: { fontSize: 16, fontWeight: '700', color: colors.text },
  btnS: { borderRadius: radius.m, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  btnTxtS: { color: '#fff', fontWeight: '800', fontSize: 13 },
  infoBox: { backgroundColor: colors.bg, borderRadius: radius.m, padding: 10, gap: 4 },
  avatarEmpty: { backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 28, fontWeight: '800', color: colors.primaryDark },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  text: { fontSize: 14, color: colors.text, lineHeight: 21 },
  badges: { flexWrap: 'wrap', gap: 6 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badgeTxt: { fontSize: 13, fontWeight: '400', color: colors.text },
  badge: { fontSize: 12, fontWeight: '700', color: colors.text, backgroundColor: colors.bg, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, overflow: 'hidden' },
  badgeOk: { backgroundColor: '#EEF5F0', color: colors.primaryDark },
  btn: { borderRadius: radius.m, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  btnMain: { backgroundColor: colors.primary },
  btnLight: { backgroundColor: '#EEF5F0' },
  btnTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  link: { color: colors.primaryDark, fontWeight: '700' },
  h: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 6 },
  review: { backgroundColor: colors.white, borderRadius: radius.m, padding: 12, gap: 4, borderWidth: 1, borderColor: colors.border },
  revName: { fontWeight: '700', color: colors.text },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 20 },
  sheet: { backgroundColor: colors.white, borderRadius: radius.l, padding: 18, gap: 14 },
  sheetT: { fontSize: 18, fontWeight: '800', textAlign: 'center', color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, padding: 12, minHeight: 80, fontSize: 15, backgroundColor: colors.bg, textAlignVertical: 'top', color: colors.text },
});
