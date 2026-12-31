// Recherche : mots en français ou en arabe (avec équivalents), catégorie, filtres repliés derrière « فرز » (barre du bas), tri.
// Les résultats s'affichent tout de suite ; les dernières recherches sont gardées sur le téléphone.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GROUPS, groupById, groupOf, selName } from '../../src/catGroups';
import { useBottomPad } from '../../src/useKbPad';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect, usePathname } from 'expo-router';
import { takeImgSearch } from '../../src/imgPending';
import { sKey, takeEditing, takePendingSearch, toSaved, fromSaved } from '../../src/alerts';
import { ensureNotifications } from '../../src/push';
import { useAuth } from '../../src/auth';
import AdCard from '../../src/components/AdCard';
import { CatArt, GroupArt, KindArt, SubArt } from '../../src/components/Art';
import { PHOTO_GROUPS } from '../../src/catPhotos';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import KeyRound from 'lucide-react-native/icons/key-round';
import Tag from 'lucide-react-native/icons/tag';
import FiltersSheet from '../../src/components/FiltersSheet';
import BackButton from '../../src/components/BackButton';
import PickSheet from '../../src/components/PickSheet';
import { useLang } from '../../src/i18n';
import { CITY_OPTS, cityName } from '../../src/places';
import { CATEGORIES } from '../../src/categories';
import { subsOf } from '../../src/subcategories';
import { KIND_L, KINDS } from '../../src/components/FiltersSheet';
import { countFilters, EMPTY_FILTERS, lacksDetail, norm, search, suggest } from '../../src/search';
import { getAllAds, searchServer } from '../../src/store';
import { api } from '../../src/api';
import { pickPhotos, preparePhoto } from '../../src/photos';
import { notify } from '../../src/notify';
import { colors, radius } from '../../src/theme';
import ArrowUpDown from 'lucide-react-native/icons/arrow-up-down';
import Bell from 'lucide-react-native/icons/bell';
import Bookmark from 'lucide-react-native/icons/bookmark';
import BookmarkCheck from 'lucide-react-native/icons/bookmark-check';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import ChevronsUpDown from 'lucide-react-native/icons/chevrons-up-down';
import Clock from 'lucide-react-native/icons/clock';
import Filter from 'lucide-react-native/icons/filter';
import Images from 'lucide-react-native/icons/images';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import MapPin from 'lucide-react-native/icons/map-pin';
import Save from 'lucide-react-native/icons/save';
import Search from 'lucide-react-native/icons/search';
import SearchX from 'lucide-react-native/icons/search-x';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import X from 'lucide-react-native/icons/x';
import { Badge, Ic, IconText } from '../../src/components/Icon';

const T = {
  fr: {
    vsTitle: 'Découvrez la recherche visuelle', vsSub: 'Recherchez plus simplement avec une photo. Plus besoin de mot-clé !', vsGal: 'Importer depuis votre galerie', vsCam: 'Prendre une photo',
    vsTipB: 'Utilisez une photo nette et lumineuse, avec un seul objet, dans ces catégories :', vsTipCats: 'Voitures & véhicules, Téléphones, Électronique, Électroménager, Meubles & maison, Mode, Famille ou Animaux',
    vsEx: 'Afficher des exemples', vsExHide: 'Masquer les exemples', vsExList: 'Un réfrigérateur|Une télévision|Un téléphone|Une voiture ou un 4x4|Une moto|Un salon ou un canapé|Un mouton ou un chameau|Une montre ou un sac',
    vsPriv: 'En lançant la recherche, vous acceptez que Bi3li envoie votre photo à son service d’analyse (Cloudflare) pour reconnaître l’objet. Bi3li ne conserve pas la photo.', vsGo: 'Rechercher',
    imgBtn: 'Rechercher avec une photo', imgTitle: 'Recherche par photo', imgCam: 'Prendre une photo', imgLib: 'Choisir dans la galerie', imgCancel: 'Annuler',
    imgBanner: 'Recherche par photo', imgClear: 'Effacer', imgNone: 'Bi3li n’a pas reconnu l’objet. Essayez une photo plus nette, ou écrivez le nom.', imgBusy: 'Reconnaissance indisponible pour le moment. Réessayez plus tard.', imgLimit: 'Vous avez atteint la limite de recherches par photo pour aujourd’hui.', imgPerm: 'Autorisez l’accès à la caméra ou aux photos dans les réglages du téléphone.',
    ph: 'Que recherchez-vous ?', refine: 'Affiner', refineN: 'Affiner ({n})', results: '{n} annonce(s)', recent: 'Recherches récentes',
    clear: 'Effacer', none: 'Aucune annonce ne correspond.', noneTip: 'Essayez un autre mot, ou enlevez des filtres.', resetAll: 'Tout effacer',
    err: 'Connexion impossible.', retry: 'Réessayer', ideas: 'Idées', in: 'à',
    alert: 'M’alerter des nouvelles annonces', alertOn: 'Alerte enregistrée — voir mes alertes', alertTip: 'Vous verrez les nouvelles annonces de cette recherche dans « Mes alertes ».',
  },
  ar: {
    vsTitle: 'اكتشف البحث بالصورة', vsSub: 'ابحث بسهولة بصورة. لا حاجة لكلمات مفتاحية!', vsGal: 'اختر من المعرض', vsCam: 'التقط صورة',
    vsTipB: 'استعمل صورة واضحة ومضيئة لشيء واحد، من هذه الفئات:', vsTipCats: 'السيارات والمركبات، الهواتف، الإلكترونيات، الأجهزة المنزلية، أثاث ومنزل، الملابس والموضة، العائلة أو المواشي',
    vsEx: 'عرض أمثلة', vsExHide: 'إخفاء الأمثلة', vsExList: 'ثلاجة|تلفاز|هاتف|سيارة أو سيارة دفع رباعي|دراجة نارية|صالون أو أريكة|خروف أو جمل|ساعة أو حقيبة',
    vsPriv: 'عند بدء البحث، توافق على أن يرسل «بيعلي» صورتك إلى خدمة التحليل (Cloudflare) للتعرف على الشيء. لا يحتفظ «بيعلي» بالصورة.', vsGo: 'بحث',
    imgBtn: 'البحث بصورة', imgTitle: 'البحث بالصورة', imgCam: 'التقاط صورة', imgLib: 'اختيار من المعرض', imgCancel: 'إلغاء',
    imgBanner: 'بحث بالصورة', imgClear: 'مسح', imgNone: 'لم نتعرف على الشيء في الصورة. جرّب صورة أوضح أو اكتب اسمه.', imgBusy: 'التعرف على الصور غير متاح حالياً. حاول لاحقاً.', imgLimit: 'وصلت إلى حد البحث بالصورة لهذا اليوم.', imgPerm: 'اسمح بالوصول إلى الكاميرا أو الصور من إعدادات الهاتف.',
    ph: 'عمّ تبحث؟', refine: 'تدقيق', refineN: 'تدقيق ({n})', results: 'إعلانات: {n}', recent: 'عمليات البحث الأخيرة',
    clear: 'مسح', none: 'لا توجد إعلانات مطابقة.', noneTip: 'جرّب كلمة أخرى أو أزل بعض الفلاتر.', resetAll: 'مسح الكل',
    err: 'تعذّر الاتصال.', retry: 'إعادة المحاولة', ideas: 'أفكار', in: 'في',
    alert: 'نبّهني بالإعلانات الجديدة', alertOn: 'تم حفظ التنبيه — عرض تنبيهاتي', alertTip: 'سترى الإعلانات الجديدة لهذا البحث في «تنبيهاتي».',
  },
};
const EXAMPLES = {
  fr: ['Corolla LE', 'Maison', 'Duplex', 'Terrain', 'Appartement à louer', 'Louer une voiture', 'iPhone 17 Pro Max'],
  ar: ['كورولا LE', 'منزل', 'دوبلكس', 'أرض', 'شقة للإيجار', 'كراء سيارة', 'آيفون 17 برو ماكس'],
};
const IDEAS = { fr: ['Hilux', 'iPhone', 'frigo', 'villa', 'climatiseur', 'mouton', 'terrain'], ar: ['هيلكس', 'ايفون', 'ثلاجة', 'فيلا', 'مكيف', 'خروف', 'قطعة أرضية'] };
const RECENT = 'bi3li_recent_q';

export default function Recherche() {
  const { lang, rtl } = useLang();
  const t = (k, v = {}) => Object.entries(v).reduce((x, [a, b]) => x.replace('{' + a + '}', b), T[lang][k] ?? k);
  const [ads, setAds] = useState(null);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState(''); // texte réellement cherché (petit délai pendant la frappe)
  const [cat, setCat] = useState(null);
  // Parcours guidé : true quand on a choisi « Tout » dans une grande catégorie (sinon on choisit une sous-catégorie)
  const [allOfGroup, setAllOfGroup] = useState(false);
  const [f, setF] = useState(EMPTY_FILTERS);
  const [open, setOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  // Message après l'enregistrement : indique où retrouver ses recherches
  const [savedNote, setSavedNote] = useState(false);
  const [nameTxt, setNameTxt] = useState('');
  const [recent, setRecent] = useState([]);
  // Exemples qui défilent dans la barre quand elle est vide et non sélectionnée :
  // ils glissent et s'effacent, puis disparaissent dès qu'on touche la barre pour écrire
  const [exIdx, setExIdx] = useState(0);
  const [focused, setFocused] = useState(false);
  const exAnim = useRef(new Animated.Value(1)).current;
  const showEx = !q && !focused;
  useEffect(() => {
    if (!showEx) {
      Animated.timing(exAnim, { toValue: 0, duration: 160, useNativeDriver: true }).start();
      return undefined;
    }
    exAnim.setValue(0);
    Animated.timing(exAnim, { toValue: 1, duration: 260, useNativeDriver: true }).start();
    const id = setInterval(() => {
      Animated.timing(exAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start(({ finished }) => {
        if (!finished) return;
        setExIdx((i) => (i + 1) % EXAMPLES[lang].length);
        Animated.timing(exAnim, { toValue: 1, duration: 260, useNativeDriver: true }).start();
      });
    }, 2600);
    return () => clearInterval(id);
  }, [showEx, lang, exAnim]);
  const [imgBusy, setImgBusy] = useState(false);
  const [imgHit, setImgHit] = useState(null); // { q, c } : recherche venue d'une photo
  const timer = useRef(null);
  const { user, saveSearches } = useAuth();

  // Recherche demandée depuis « Mes alertes »
  // Clé de la recherche enregistrée en cours de modification (null = nouvelle recherche)
  const [editKey, setEditKey] = useState(null);
  useFocusEffect(useCallback(() => {
    const p = takePendingSearch();
    const ek = takeEditing();
    setEditKey(p && ek ? ek : null);
    if (!p) return;
    const x = fromSaved(p);
    setQ(x.q); setQuery(x.q); setCat(x.cat); setF(x.f);
  }, []));

  async function load(force) {
    setError(false);
    try { setAds(await getAllAds({ force })); } catch { setError(true); } finally { setRefreshing(false); }
  }
  useEffect(() => {
    load(false);
    AsyncStorage.getItem(RECENT).then((v) => setRecent(JSON.parse(v || '[]'))).catch(() => {});
  }, []);

  // Le clavier ne s'ouvre plus tout seul : les catégories restent visibles, on touche la barre pour écrire
  const inputRef = useRef(null);
  const [alertFlow, setAlertFlow] = useState(false); // création d'alerte en cours : filtres puis nom

  function type(v) {
    setQ(v); setImgHit(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setQuery(v), 250);
  }
  // Recherche par photo, comme sur le site : on choisit une photo, on la vérifie, puis on lance la recherche
  const [imgOpen, setImgOpen] = useState(false);
  const [imgPrev, setImgPrev] = useState(null); // photo prête à être envoyée (data URL)
  const [imgEx, setImgEx] = useState(false);
  const insets = useSafeAreaInsets();
  // Fenêtres du bas (nom de la recherche, tri) : au-dessus des boutons du téléphone, et du clavier sur Android
  const bottomPad = useBottomPad();
  // Ouvert comme écran à part (« /rechercher », sans barre d'onglets) : la barre Filtrer / Alerte / Trier
  // doit rester au-dessus des boutons du téléphone (◀ ● ■) et de la barre d'accueil de l'iPhone
  const pushed = (usePathname() || '').startsWith('/rechercher');
  function snapSearch() {
    if (imgBusy) return;
    Keyboard.dismiss();
    setImgPrev(null); setImgEx(false); setImgOpen(true);
  }
  // Ouverture depuis la barre de l'accueil (appareil photo) : à chaque affichage de l'onglet, lance la recherche par photo si demandée
  const snapRef = useRef(null);
  snapRef.current = snapSearch;
  useFocusEffect(useCallback(() => {
    if (!takeImgSearch()) return;
    const id = setTimeout(() => snapRef.current && snapRef.current(), 300);
    return () => clearTimeout(id);
  }, []));
  async function pickImg(source) {
    try {
      const [p] = await pickPhotos(source, 1);
      if (!p) return;
      setImgPrev(await preparePhoto(p, 1000, 0.7));
    } catch (e) { notify(e && e.message === 'permission' ? t('imgPerm') : t('imgNone')); }
  }
  async function doImgSearch() {
    if (!imgPrev || imgBusy) return;
    setImgBusy(true);
    try {
      const d = await api.imgSearch(imgPrev);
      const hit = d && d.hit;
      if (!hit || !hit.fr) { notify(t('imgNone')); return; }
      const cands = [hit.fr, hit.ar].filter(Boolean);
      // On garde le premier mot qui a de vraies annonces sur le serveur (toutes, pas seulement les 40 chargées) ;
      // à défaut, la catégorie seule ; sinon le premier mot
      const base = { cat: hit.cat || '', city: '', hood: '', pmin: '', pmax: '', seller: '', date: '', sort: '', deal: '', kind: '', sub: '' };
      let pick = null;
      for (const w of cands) { const l = await searchServer({ ...base, q: w }); if (l && l.length) { pick = w; break; } }
      if (pick === null && hit.cat) { const l = await searchServer({ ...base, q: '' }); if (l && l.length) pick = ''; }
      const best = pick === null ? cands[0] : pick;
      const c = CATEGORIES.find((x) => x.id === hit.cat);
      // Sans mot exact, on affiche toute la catégorie (« Tout ») au lieu du choix de sous-catégorie
      setQ(best); setQuery(best); setCat(hit.cat || null);
      setAllOfGroup(pick === '');
      setF((x) => ({ ...x, sub: '', deal: '', kind: '' }));
      setImgHit({ q: best, c: c ? c[lang] : '' });
      setImgOpen(false); setImgPrev(null);
    } catch (e) {
      notify(e.status === 429 ? t('imgLimit') : e.status === 503 ? t('imgBusy') : e.status === 413 ? t('imgNone') : t('imgBusy'));
    } finally { setImgBusy(false); }
  }
  function remember(v) {
    v = (v || '').trim();
    if (v.length < 2) return;
    const list = [v, ...recent.filter((x) => norm(x) !== norm(v))].slice(0, 6);
    setRecent(list);
    AsyncStorage.setItem(RECENT, JSON.stringify(list)).catch(() => {});
  }
  function pick(v) { setQ(v); setQuery(v); remember(v); Keyboard.dismiss(); }

  const localResults = useMemo(() => (ads ? search(ads, { q: query, cat, f }) : []), [ads, query, cat, f]);
  // Résultats du serveur (avec tous les filtres) ; à défaut (erreur), la recherche locale.
  // Chaque réponse est rattachée à ses paramètres : tant que la réponse de la nouvelle recherche
  // n'est pas arrivée, on affiche un chargement au lieu de l'ancienne liste (plus de va-et-vient).
  const srvParams = useMemo(() => ({
    q: query.trim(), cat: cat || '', city: f.city && !f.city.startsWith('w:') ? f.city : '', hood: f.city === 'Nouakchott' && f.hood && !f.hood.startsWith('w:') ? f.hood : '',
    pmin: f.pmin || '', pmax: f.pmax || '', seller: f.seller || '',
    date: f.date || '', sort: f.sort || '', deal: f.deal || '', kind: f.kind || '', sub: f.sub || '',
    // Les critères détaillés (marque, année…) sont appliqués ici, pas par le serveur : les annonces sans ces infos restent visibles à part
  }), [query, cat, f]);
  const srvKey = JSON.stringify(srvParams);
  const [serverRes, setServerRes] = useState(null); // { key, list }
  const reqId = useRef(0);
  useEffect(() => {
    const id = ++reqId.current;
    searchServer(srvParams).then((list) => { if (id === reqId.current) setServerRes({ key: srvKey, list }); });
  }, [srvKey]);
  const srvMatch = !!serverRes && serverRes.key === srvKey;
  const loadingRes = !srvMatch;
  // Résultats qui répondent aux critères, puis les annonces qui ne renseignent pas ces critères (listées après)
  const split = useMemo(() => {
    if (!srvMatch) return { list: [], loose: 0 };
    const list = serverRes.list;
    if (list == null) return { list: localResults, loose: 0 };
    const ok = search(list, { q: '', cat, f });
    const okIds = new Set(ok.map((a) => a.id));
    const rest = list.filter((a) => !okIds.has(a.id) && lacksDetail(a, f));
    return { list: rest.length ? [...ok, ...rest] : ok, loose: rest.length };
  }, [serverRes, srvMatch, cat, f, localResults]);
  const results = split.list;
  const looseN = split.loose;
  const sugg = useMemo(() => suggest(ads, q), [ads, q]);
  const nf = countFilters(f);
  // Critères détaillés (marque, année…) et critères larges (lieu, prix, date, vendeur) : pour les boutons d'aide sans résultat
  const DETAIL_KEYS = ['brand', 'yearMin', 'fuel', 'gear', 'kmMax', 'cond', 'storageMin', 'dcond', 'surfaceMin', 'roomsMin', 'size', 'color'];
  const detailN = DETAIL_KEYS.filter((k) => f[k]).length;
  const broadN = ['city', 'hood', 'pmin', 'pmax', 'seller', 'date'].filter((k) => f[k]).length;
  const current = toSaved({ q: query, cat, f });
  const alertSaved = (user?.searches || []).some((x) => sKey(x) === sKey(current));
  // Nom proposé : mots cherchés · catégorie · ville (modifiable avant d'enregistrer)
  function suggestName() {
    const parts = [query.trim(), cat ? selName(cat, lang) : '', f.city ? cityName(f.city, lang) : ''].filter(Boolean);
    return parts.join(' · ') || (rtl ? 'بحث' : 'Recherche');
  }
  // Recherche enregistrée ouverte (modification) : modifiée si un filtre ou le nom a changé
  const origin = editKey ? (user?.searches || []).find((x) => sKey(x) === editKey) || null : null;
  const changed = !!origin && sKey(current) !== editKey;
  function saveAlert() {
    if (!user) { router.push('/connexion'); return; }
    if (origin && !changed) { router.push('/alertes'); return; }
    if (!origin && alertSaved) { router.push('/alertes'); return; }
    // Les résultats sont déjà filtrés : on nomme la recherche tout de suite
    setNameTxt(origin ? origin.name || suggestName() : suggestName());
    setNameOpen(true);
  }
  function confirmSave() {
    const name = nameTxt.trim() || suggestName();
    const saved = toSaved({ q: query, cat, f }, name);
    const list = user.searches || [];
    if (origin) {
      // On remplace la recherche d'origine à la même place, en gardant sa date et son état d'alerte
      const kept = { ...saved, t: origin.t, seen: origin.seen, alert: origin.alert };
      const others = list.filter((x) => sKey(x) !== editKey && sKey(x) !== sKey(kept));
      saveSearches([kept, ...others].slice(0, 50));
      setEditKey(sKey(kept));
    } else {
      const k = sKey(saved);
      saveSearches([saved, ...list.filter((x) => sKey(x) !== k)].slice(0, 50));
    }
    setNameOpen(false);
    setSavedNote(true);
    ensureNotifications(lang, lang === 'ar'); // l'alerte doit pouvoir prévenir : demander l'autorisation si elle manque
  }
  // Grande catégorie choisie sans sous-catégorie : on affiche d'abord la liste des sous-catégories
  const grpNow = cat ? groupById(cat) || groupOf(cat) : null;
  // Filtres détaillés choisis hors parcours (le vente/location et le type de bien du parcours ne comptent pas)
  const extra = countFilters({ ...f, deal: '', kind: '' });
  const idle = !allOfGroup && !query.trim() && !extra;
  // Catégorie d'origine de la sélection (ex. 'auto' pour Véhicules, 'phone' pour Téléphones)
  const oc = cat && grpNow && grpNow.cats.length === 1 ? grpNow.cats[0] : cat;
  const ocSubs = oc && oc !== 'immo' ? subsOf(oc) : [];
  // Étapes du parcours, dans l'ordre : groupe → catégorie → sous-catégorie → résultats
  const groupStep = !!grpNow && cat === grpNow.id && grpNow.cats.length > 1 && idle && !f.sub;
  const immoDeal = cat === 'immo' && idle && !f.deal;
  const immoKind = cat === 'immo' && idle && !!f.deal && !f.kind;
  const subStep = !groupStep && !immoDeal && !immoKind && !!oc && oc !== 'immo' && ocSubs.length > 0 && idle && !f.sub;
  const pathStep = groupStep || immoDeal || immoKind || subStep;
  const searching = !!(query.trim() || extra || (cat && !pathStep));
  // Changer de catégorie efface la sous-catégorie et le type choisis
  const pickCat = (id) => { setAllOfGroup(false); setCat(id); setF((x) => (x.sub || x.deal || x.kind ? { ...x, sub: '', deal: '', kind: '' } : x)); };
  // Retour d'un niveau à la fois
  const goBack = () => {
    // « Tout » : retour à l'étape qui le proposait (sous-catégories, types de bien, catégories)
    if (allOfGroup) return setAllOfGroup(false);
    if (f.sub) return setF({ ...f, sub: '' });
    if (f.kind) return setF({ ...f, kind: '' });
    if (f.deal) return setF({ ...f, deal: '' });
    if (grpNow && cat !== grpNow.id) return pickCat(grpNow.id);
    return pickCat(null);
  };
  const dealL = (d) => (lang === 'ar' ? (d === 'rent' ? 'إيجار' : 'بيع') : (d === 'rent' ? 'Location' : 'Vente'));
  const pathLabel = cat === 'immo'
    ? [f.deal && dealL(f.deal), f.kind && KIND_L[f.kind]?.[lang === 'ar' ? 1 : 0]].filter(Boolean).join(' · ') || selName(cat, lang)
    : f.sub ? (subsOf(oc).find((x) => x.id === f.sub)?.[lang] || '') || selName(cat, lang) : selName(cat, lang);

  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };

  // Résumé des filtres actifs, ex. « Nouakchott · Tevragh Zeina »
  const summary = [f.city && cityName(f.city, lang), f.city === 'Nouakchott' && f.hood && !f.hood.startsWith('w:') && f.hood].filter(Boolean).join(' · ');

  const header = (
    <View>
      {/* Question au-dessus des catégories : invite à chercher, sans idées ni recherches récentes */}
      {!searching && !pathStep && (
        <View style={s.ask}>
          <Text style={[s.askTxt, al, { textAlign: 'center' }]}>{rtl ? 'عمّ تبحث اليوم؟' : 'Que cherchez-vous ?'}</Text>
          <Text style={[s.askSub, al, { textAlign: 'center' }]}>{rtl ? 'اختر فئة أو اكتب في شريط البحث.' : 'Choisissez une catégorie ou écrivez dans la barre.'}</Text>
        </View>
      )}
      {/* 1. Toutes les grandes catégories en grilles, en grand format (comme l'étape du parcours) */}
      {!searching && !pathStep && (
        <View style={[s.gridWrap, row]}>
          {GROUPS.map((g) => (
            <Pressable key={g.id} style={s.pcat} onPress={() => pickCat(g.id)}>
              <GroupArt group={g.id} size={68} />
              <Text style={[s.pcatTxt, al]} numberOfLines={2}>{g[lang] || g.fr}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {/* 2. Étapes du parcours : groupe → catégorie → sous-catégorie (grilles avec images) → résultats */}
      {pathStep && (
        <View>
          {/* Même barre que sur les résultats : retour à gauche (début), titre au centre, retirer à droite */}
          <View style={s.zone}>
            <View style={[s.zoneTop, row]}>
              <BackButton onPress={goBack} />
              <Text style={s.zoneTitle} numberOfLines={1}>{pathLabel}</Text>
              <Pressable hitSlop={10} onPress={() => pickCat(null)} accessibilityLabel={rtl ? 'إزالة' : 'Retirer'} style={s.xBtn}>
                <Ic as={X} size={18} color={colors.muted} />
              </Pressable>
            </View>
          </View>
          <View style={[s.gridWrap, row]}>
            {groupStep && (
              <>
                <Pressable style={s.pcat} onPress={() => setAllOfGroup(true)}>
                  <GroupArt group={grpNow.id} size={68} />
                  <Text style={[s.pcatTxt, al, { color: colors.primary }]} numberOfLines={2}>{rtl ? 'كل ' : 'Tout '}{grpNow[lang]}</Text>
                </Pressable>
                {grpNow.cats.map((id) => {
                  const x = CATEGORIES.find((y) => y.id === id) || {};
                  return (
                    <Pressable key={id} style={s.pcat} onPress={() => pickCat(id)}>
                      <CatArt cat={id} size={68} />
                      <Text style={[s.pcatTxt, al]} numberOfLines={2}>{x[lang] || x.fr || id}</Text>
                    </Pressable>
                  );
                })}
              </>
            )}
            {immoDeal && (
              <>
                <Pressable style={s.pcat} onPress={() => setAllOfGroup(true)}>
                  <GroupArt group="immo" size={68} />
                  <Text style={[s.pcatTxt, al, { color: colors.primary }]} numberOfLines={2}>{rtl ? 'كل ' : 'Tout '}{grpNow[lang]}</Text>
                </Pressable>
                {['sale', 'rent'].map((d) => (
                  <Pressable key={d} style={s.pcat} onPress={() => setF({ ...f, deal: d })}>
                    <View style={s.pIc}><Ic as={d === 'sale' ? Tag : KeyRound} size={30} color={colors.primary} /></View>
                    <Text style={[s.pcatTxt, al]} numberOfLines={2}>{dealL(d)}</Text>
                  </Pressable>
                ))}
              </>
            )}
            {immoKind && (
              <>
                <Pressable style={s.psub} onPress={() => setAllOfGroup(true)}>
                  <GroupArt group="immo" size={58} />
                  <Text style={[s.pcatTxt, al, { color: colors.primary }]} numberOfLines={2}>{rtl ? 'كل ' : 'Tout '}{dealL(f.deal)}</Text>
                </Pressable>
                {KINDS.map((k) => (
                  <Pressable key={k} style={s.psub} onPress={() => setF({ ...f, kind: k })}>
                    <KindArt kind={k} size={58} />
                    <Text style={[s.pcatTxt, al]} numberOfLines={2}>{KIND_L[k][lang === 'ar' ? 1 : 0]}</Text>
                  </Pressable>
                ))}
              </>
            )}
            {subStep && (
              <>
                <Pressable style={s.pcat} onPress={() => setAllOfGroup(true)}>
                  <CatArt cat={oc} size={68} />
                  <Text style={[s.pcatTxt, al, { color: colors.primary }]} numberOfLines={2}>{rtl ? 'كل ' : 'Tout '}{selName(oc, lang)}</Text>
                </Pressable>
                {ocSubs.map((x) => (
                  <Pressable key={x.id} style={s.pcat} onPress={() => setF({ ...f, sub: x.id })}>
                    <SubArt cat={oc} sub={x.id} size={68} />
                    <Text style={[s.pcatTxt, al]} numberOfLines={2}>{x[lang] || x.fr}</Text>
                  </Pressable>
                ))}
              </>
            )}
          </View>
        </View>
      )}
      {imgHit && (
        <View style={[s.resRow, row]}>
          <IconText icon={Camera} rtl={rtl} size={15} style={s.resTxt} text={t('imgBanner') + ' : ' + (imgHit.c ? imgHit.c + ' · ' : '') + imgHit.q} />
          <Pressable onPress={() => { setImgHit(null); setQ(''); setQuery(''); pickCat(null); }}>
            <Text style={s.link}>{t('imgClear')}</Text>
          </Pressable>
        </View>
      )}
      {searching && (
        <View style={s.zone}>
          {!!cat && (
            <View style={[s.zoneTop, row]}>
              <BackButton onPress={goBack} />
              <Text style={s.zoneTitle} numberOfLines={1}>{pathLabel}</Text>
              <Pressable hitSlop={10} onPress={() => pickCat(null)} accessibilityLabel={rtl ? 'إزالة' : 'Retirer'} style={s.xBtn}>
                <Ic as={X} size={18} color={colors.muted} />
              </Pressable>
            </View>
          )}
          <View style={[s.zoneBtns, row]}>
            <Pressable style={[s.zoneBtn, row, nf > 0 && s.zoneBtnOn]} onPress={() => { inputRef.current?.blur(); Keyboard.dismiss(); setOpen(true); }}>
              <Ic as={SlidersHorizontal} size={18} color={nf > 0 ? colors.primary : colors.text} />
              <Text style={[s.zoneBtnTxt, nf > 0 && { color: colors.primary }]}>{nf > 0 ? (rtl ? 'فلاتر (' + nf + ')' : 'Filtres (' + nf + ')') : (rtl ? 'فلاتر' : 'Filtres')}</Text>
            </Pressable>
            <Pressable style={[s.zoneBtn, row, (alertSaved || (origin && changed)) && s.zoneBtnOn]} onPress={saveAlert}>
              <Ic as={origin && changed ? Save : alertSaved || origin ? BookmarkCheck : Bookmark} size={18} color={(alertSaved || (origin && changed)) ? colors.primary : colors.text} />
              <Text style={[s.zoneBtnTxt, (alertSaved || (origin && changed)) && { color: colors.primary }]}>
                {origin && changed ? (rtl ? 'تحديث' : 'Mettre à jour') : alertSaved || origin ? (rtl ? 'محفوظ' : 'Enregistré') : (rtl ? 'حفظ بحثك' : 'Enregistrer')}
              </Text>
            </Pressable>
          </View>
          {savedNote && (
            <View style={[s.savedNote, row]}>
              <Check size={18} color={colors.primary} />
              <View style={s.savedTxtWrap}>
                <Text style={[s.savedTitle, al]}>{rtl ? 'تم حفظ بحثك' : 'Recherche enregistrée'}</Text>
                <Text style={[s.savedSub, al]}>{rtl ? 'تجده في حسابي ← عمليات البحث والتنبيهات' : 'Retrouvez-le dans Mon compte › Mes recherches et alertes'}</Text>
              </View>
              <Pressable hitSlop={10} onPress={() => setSavedNote(false)} accessibilityLabel={rtl ? 'إغلاق' : 'Fermer'}>
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>
          )}
          <View style={[s.zoneFoot, row]}>
            <Text style={s.zoneCount}>{t('results', { n: results.length })}{looseN > 0 && '  ·  ' + (rtl ? looseN + ' بدون تفاصيل' : looseN + ' sans détail')}{!!summary && '  ·  ' + summary}</Text>
            {(nf > 0 || cat || query) && (
              <Pressable hitSlop={8} onPress={() => { setF(EMPTY_FILTERS); setCat(null); setQ(''); setQuery(''); }}>
                <Text style={s.link}>{t('resetAll')}</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      {/* Barre de recherche + bouton « Affiner » */}
      {/* Onglet : la barre passe sous l'heure et les icônes du téléphone */}
      <View style={[s.bar, row, !pushed && { paddingTop: insets.top + 2 }]}>
        <Pressable style={[s.box, row]} onPress={() => inputRef.current?.focus()}>
          <Ic as={Search} size={19} color={colors.muted} />
          <View style={s.exWrap}>
            <TextInput ref={inputRef} style={[s.input, al]} value={q} onChangeText={type} placeholder={focused ? t('ph') : ''} placeholderTextColor={colors.muted}
              onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
              returnKeyType="search" onSubmitEditing={() => { setQuery(q); remember(q); }} autoCorrect={false}
              maxFontSizeMultiplier={1.3} multiline={false} numberOfLines={1} />
            {showEx && (
              <Animated.Text pointerEvents="none" numberOfLines={1}
                style={[s.exText, al, { opacity: exAnim, transform: [{ translateY: exAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>
                {EXAMPLES[lang][exIdx]}
              </Animated.Text>
            )}
          </View>
          {!!q && <Pressable hitSlop={10} onPress={() => { setQ(''); setQuery(''); }}><Ic as={X} size={18} color={colors.muted} /></Pressable>}
          <Pressable hitSlop={10} accessibilityLabel={t('imgBtn')} onPress={snapSearch} disabled={imgBusy}>
            {imgBusy ? <ActivityIndicator size="small" color={colors.primary} /> : <Ic as={Camera} size={21} color={colors.primary} />}
          </Pressable>
        </Pressable>
      </View>

      {sugg.length > 0 && (
        <View style={[s.chips, row, { paddingHorizontal: 12, paddingTop: 8 }]}>
          {sugg.map((x) => <Pressable key={x.value} style={s.chip} onPress={() => pick(x.value)}><Text style={s.chipTxt}>{x.label}</Text></Pressable>)}
        </View>
      )}

      {!ads && !error ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      ) : error && !ads ? (
        <View style={s.center}>
          <Text style={s.muted}>{t('err')}</Text>
          <Pressable style={s.btn} onPress={() => load(true)}><Text style={s.btnTxt}>{t('retry')}</Text></Pressable>
        </View>
      ) : (
        <FlatList
          data={searching ? results : []}
          numColumns={2}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => <AdCard ad={item} list={results} />}
          contentContainerStyle={{ padding: 5, paddingBottom: 90 }}
          keyboardShouldPersistTaps="handled"
          onScrollBeginDrag={Keyboard.dismiss}
          ListHeaderComponent={header}
          initialNumToRender={10}
          windowSize={7}
          refreshControl={<RefreshControl refreshing={refreshing} colors={[colors.primary]} onRefresh={() => { setRefreshing(true); load(true); }} />}
          ListEmptyComponent={searching && loadingRes ? (
            <View style={s.center}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : searching ? (
            <View style={s.center}>
              <Badge as={SearchX} />
              <Text style={s.emptyT}>{t('none')}</Text>
              <Text style={s.muted}>{t('noneTip')}</Text>
              {/* Boutons d'aide : élargir la recherche ou être prévenu */}
              <View style={s.emptyBtns}>
                {detailN > 0 && (
                  <Pressable style={s.emptyBtn} onPress={() => setF({ ...f, ...Object.fromEntries(DETAIL_KEYS.map((k) => [k, ''])) })}>
                    <Text style={s.emptyBtnTxt}>{rtl ? 'إزالة المعايير الإضافية (' + detailN + ')' : 'Retirer les critères détaillés (' + detailN + ')'}</Text>
                  </Pressable>
                )}
                {broadN > 0 && (
                  <Pressable style={s.emptyBtn} onPress={() => setF({ ...f, city: '', hood: '', pmin: '', pmax: '', seller: '', date: '' })}>
                    <Text style={s.emptyBtnTxt}>{rtl ? 'توسيع البحث (إزالة المكان والسعر)' : 'Élargir (retirer lieu, prix, date)'}</Text>
                  </Pressable>
                )}
                <Pressable style={[s.emptyBtn, s.emptyBtnOn]} onPress={saveAlert}>
                  <Text style={[s.emptyBtnTxt, { color: '#fff' }]}>{rtl ? 'نبّهني عند نشر إعلان مطابق' : 'Me prévenir quand une annonce apparaît'}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        />
      )}

      <Modal visible={imgOpen} animationType="slide" onRequestClose={() => setImgOpen(false)}>
        <View style={[s.imgWrap, { paddingTop: insets.top + 8 }]}>
          <View style={[s.imgTop, row]}>
            <Pressable hitSlop={10} onPress={() => setImgOpen(false)}><Ic as={X} size={26} color={colors.text} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 18, gap: 16 }}>
            <Text style={[s.imgH, al]}>{t('vsTitle')}</Text>
            <Text style={[s.imgSub, al]}>{t('vsSub')}</Text>
            {imgPrev ? (
              <View style={{ alignItems: 'center', gap: 10 }}>
                <Image source={{ uri: imgPrev }} style={s.imgPrev} contentFit="cover" />
                <View style={[row, { gap: 8, flexWrap: 'wrap', justifyContent: 'center' }]}>
                  <Pressable style={s.imgChip} onPress={() => pickImg('library')}><Text style={s.imgChipTxt}>{t('vsGal')}</Text></Pressable>
                  <Pressable style={s.imgChip} onPress={() => pickImg('camera')}><Text style={s.imgChipTxt}>{t('vsCam')}</Text></Pressable>
                </View>
              </View>
            ) : (
              <View style={[row, { gap: 12 }]}>
                <Pressable style={s.imgCard} onPress={() => pickImg('library')}>
                  <Ic as={Images} size={36} color={colors.primary} sw={1.7} /><Text style={s.imgCardTxt}>{t('vsGal')}</Text>
                </Pressable>
                <Pressable style={s.imgCard} onPress={() => pickImg('camera')}>
                  <Ic as={Camera} size={36} color={colors.primary} sw={1.7} /><Text style={s.imgCardTxt}>{t('vsCam')}</Text>
                </Pressable>
              </View>
            )}
            <View style={[s.imgTip, row]}>
              <Ic as={Lightbulb} size={22} color="#B7791F" />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={[s.imgTipTxt, al]}><Text style={{ fontWeight: '800' }}>{t('vsTipB')}</Text> {t('vsTipCats')}</Text>
                <Pressable onPress={() => setImgEx(!imgEx)}><Text style={[s.link, al]}>{imgEx ? t('vsExHide') : t('vsEx')}</Text></Pressable>
                {imgEx && t('vsExList').split('|').map((x) => <Text key={x} style={[s.imgTipTxt, al]}>• {x}</Text>)}
              </View>
            </View>
          </ScrollView>
          <View style={[s.imgFoot, { paddingBottom: insets.bottom + 12 }]}>
            <Text style={[s.imgPriv, al]}>{t('vsPriv')}</Text>
            <Pressable style={[s.imgGo, (!imgPrev || imgBusy) && { opacity: 0.45 }]} disabled={!imgPrev || imgBusy} onPress={doImgSearch}>
              {imgBusy ? <ActivityIndicator color="#fff" /> : <Text style={s.imgGoTxt}>{t('vsGo')}</Text>}
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={nameOpen} transparent animationType="fade" onRequestClose={() => setNameOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.dim}>
          <View style={[s.sheet, { gap: 12, paddingBottom: 16 + bottomPad }]}>
            <Text style={[s.sortTxt, { fontWeight: '800', textAlign: rtl ? 'right' : 'left' }]}>{rtl ? 'اسم عملية البحث' : 'Nom de la recherche'}</Text>
            <TextInput returnKeyType="done" style={[s.nameInput, al]} value={nameTxt} onChangeText={(v) => setNameTxt(v.slice(0, 60))} placeholder={suggestName()} placeholderTextColor={colors.muted} />
            <View style={[row, { gap: 10 }]}>
              <Pressable style={[s.nameBtn, { backgroundColor: colors.border }]} onPress={() => setNameOpen(false)}>
                <Text style={[s.bTxt, { color: colors.text }]}>{rtl ? 'إلغاء' : 'Annuler'}</Text>
              </Pressable>
              <Pressable style={[s.nameBtn, { backgroundColor: colors.primaryDark }]} onPress={confirmSave}>
                <Text style={[s.bTxt]}>{origin ? (rtl ? 'تحديث' : 'Mettre à jour') : (rtl ? 'حفظ' : 'Enregistrer')}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
        <Pressable style={s.dim} onPress={() => setSortOpen(false)}>
          <View style={[s.sheet, { paddingBottom: 16 + bottomPad }]}>
            {[['new', rtl ? 'الأحدث' : 'Plus récentes'], ['pa', rtl ? 'السعر تصاعدياً' : 'Prix croissant'], ['pd', rtl ? 'السعر تنازلياً' : 'Prix décroissant']].map(([k, label]) => (
              <Pressable key={k} style={s.sortRow} onPress={() => { setF({ ...f, sort: k }); setSortOpen(false); }}>
                <Text style={[s.sortTxt, rtl && { textAlign: 'right' }, (f.sort || 'new') === k && { color: colors.primary, fontWeight: '800' }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>

      <PickSheet hideTrigger open={cityOpen} onOpenChange={setCityOpen} value={f.city || ''} title={rtl ? 'المكان' : 'Lieu'} rtl={rtl} ar={rtl}
        options={[{ v: '', fr: 'Toute la Mauritanie', ar: 'كل موريتانيا' }, ...CITY_OPTS]}
        onPick={(c) => setF({ ...f, city: c, hood: c === f.city ? f.hood : '' })} />
      <FiltersSheet visible={open} value={f} cat={cat} onCat={(c) => { pickCat(c); }} count={results.length} onChange={setF} onClose={() => {
        setOpen(false);
        if (alertFlow) { setAlertFlow(false); setNameTxt(suggestName()); setNameOpen(true); }
      }} />
    </View>
  );
}

const s = StyleSheet.create({
  imgWrap: { flex: 1, backgroundColor: colors.bg },
  imgTop: { paddingHorizontal: 16, paddingBottom: 4 },
  imgClose: { fontSize: 24, color: colors.text },
  imgH: { fontSize: 26, fontWeight: '800', color: colors.text },
  imgSub: { fontSize: 16, color: colors.text, lineHeight: 24 },
  imgCard: { flex: 1, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.text, borderRadius: radius.l, paddingVertical: 34, alignItems: 'center', gap: 10 },
  imgCardIc: { fontSize: 36 },
  imgCardTxt: { fontWeight: '800', color: colors.primaryDark, fontSize: 16, textAlign: 'center' },
  imgPrev: { width: 220, height: 220, borderRadius: 16 },
  imgChip: { borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: colors.white },
  imgChipTxt: { fontWeight: '700', color: colors.text },
  imgTip: { backgroundColor: '#EFE9DA', borderRadius: 16, padding: 14, gap: 12, alignItems: 'flex-start' },
  imgTipTxt: { fontSize: 15, color: colors.text, lineHeight: 22 },
  imgFoot: { padding: 16, gap: 10, borderTopWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  imgPriv: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  imgGo: { backgroundColor: colors.primary, height: 54, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center' },
  imgGoTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  bar: { gap: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.border, alignItems: 'center' },
  box: { flex: 1, minHeight: 42, alignItems: 'center', gap: 8, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: radius.l, paddingHorizontal: 12 },
  // pas de flex: 1 ici (le parent est une colonne) : sinon la hauteur du champ peut tomber à 0 pendant la saisie et la barre rétrécit
  // Taille fixe (largeur 100 %, hauteur 44) : sur certains Android, un champ à taille « automatique »
  // se rétrécissait pendant la saisie (texte invisible, seul le curseur restait)
  input: { width: '100%', height: 44, fontSize: 16, paddingVertical: 0, paddingHorizontal: 0, includeFontPadding: false, textAlignVertical: 'center', color: colors.text, outlineStyle: 'none' },
  exWrap: { flex: 1, minWidth: 0, height: 44, justifyContent: 'center' },
  exText: { position: 'absolute', left: 0, right: 0, fontSize: 16, color: colors.muted, paddingVertical: 11 },
  bottomWrap: { position: 'absolute', left: 0, right: 0, bottom: 14, alignItems: 'center' },
  bottomBar: { backgroundColor: colors.primary, borderRadius: 28, paddingVertical: 11, paddingHorizontal: 8, alignItems: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } },
  bBadge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: '#FFD166', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  bBadgeTxt: { color: colors.primaryDark, fontSize: 13, fontWeight: '800' },
  bSep: { width: 1, height: 22, backgroundColor: 'rgba(255,255,255,0.3)' },
  bBtn: { alignItems: 'center', gap: 7, paddingHorizontal: 14 },
  bTxt: { fontSize: 16, fontWeight: '700', color: '#fff' },
  dim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, padding: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  sortRow: { paddingVertical: 14 },
  nameInput: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 12, fontSize: 16, color: colors.text },
  nameBtn: { flex: 1, paddingVertical: 14, borderRadius: 24, alignItems: 'center' },
  sortTxt: { fontSize: 16, color: colors.text },
  refine: { paddingHorizontal: 12, paddingVertical: 11, borderRadius: radius.l, borderWidth: 1, borderColor: colors.primary },
  refineTxt: { color: colors.primaryDark, fontWeight: '700' },
  alertBtn: { marginHorizontal: 10, marginBottom: 8, paddingVertical: 11, borderRadius: radius.m, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#EEF5F0', alignItems: 'center' },
  alertOn: { backgroundColor: colors.primary },
  alertTxt: { color: colors.primaryDark, fontWeight: '800', fontSize: 15 },
  resRow: { justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10, paddingBottom: 6 },
  resTxt: { color: colors.muted, fontWeight: '600', flexShrink: 1 },
  link: { color: colors.primaryDark, fontWeight: '700' },
  emptyBtns: { alignSelf: 'stretch', gap: 8, marginTop: 8, paddingHorizontal: 20 },
  emptyBtn: { height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  emptyBtnOn: { backgroundColor: colors.primary },
  emptyBtnTxt: { color: colors.primary, fontWeight: '800', fontSize: 15 },
  idle: { paddingHorizontal: 10, gap: 10 },
  h: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 6 },
  chips: { flexWrap: 'wrap', gap: 8 },
  crumbRow: { alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingTop: 12 },
  zone: { backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 12, gap: 10 },
  zoneTop: { alignItems: 'center', gap: 8 },
  zoneTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text, textAlign: 'center' },
  xBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  zoneBtns: { gap: 8 },
  zoneBtn: { flex: 1, height: 46, borderRadius: radius.m, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 10 },
  zoneBtnOn: { borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  zoneBtnTxt: { fontSize: 15, fontWeight: '700', color: colors.text },
  zoneFoot: { alignItems: 'center', justifyContent: 'space-between' },
  savedNote: { alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.m, borderWidth: 1, borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  savedTxtWrap: { flex: 1, gap: 2 },
  savedTitle: { fontSize: 14, fontWeight: '800', color: colors.primaryDark },
  savedSub: { fontSize: 12.5, color: colors.text },
  zoneCount: { fontSize: 14, fontWeight: '700', color: colors.muted },
  ask: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 4, gap: 4, alignItems: 'center' },
  askTxt: { fontSize: 20, fontWeight: '800', color: colors.text },
  askSub: { fontSize: 14, color: colors.muted },
  backPill: { alignItems: 'center', gap: 4, height: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.white },
  backTxt: { fontSize: 15, fontWeight: '800', color: colors.primary },
  crumbTxt: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text },
  filtBtn: { alignItems: 'center', gap: 7, height: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white },
  filtBtnOn: { borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  filtTxt: { fontSize: 15, fontWeight: '700', color: colors.text },
  backRow: { alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingTop: 12 },
  // Mêmes cases que lors du dépôt d'une annonce : image en haut, texte centré dessous
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 12 },
  pcat: { width: '31%', minHeight: 138, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.m, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'flex-start', paddingHorizontal: 6, paddingVertical: 8, gap: 5 },
  psub: { width: '22.5%', minHeight: 130, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.m, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'flex-start', paddingHorizontal: 3, paddingVertical: 8, gap: 5 },
  pIc: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  pcatTxt: { fontSize: 12, lineHeight: 16, textAlign: 'center', color: colors.text, fontWeight: '600' },
  subWrap: { paddingHorizontal: 12, paddingTop: 8 },
  subRow: { alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.border },
  subTxt: { flex: 1, fontSize: 16, color: colors.text },
  chipOn: { borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  chipTxtOn: { color: colors.primary, fontWeight: '800' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  chipTxt: { fontSize: 14, color: colors.text, fontWeight: '600' },
  center: { alignItems: 'center', padding: 30, gap: 10 },
  emptyT: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, textAlign: 'center' },
  btn: { backgroundColor: colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  btnTxt: { color: '#fff', fontWeight: '700' },
});
