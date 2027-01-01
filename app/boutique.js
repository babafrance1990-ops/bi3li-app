// Ouvrir / modifier ma boutique (vitrine) — mêmes champs et mêmes textes que le site.
// Enregistrée dans le compte (PUT /api/me { shop }) : nom, ville, quartier, marché, présentation, adresse, lien Google Maps, horaires, WhatsApp, livraison, agence.
// Le logo de la boutique = la photo du compte. Le serveur met à jour le nom de boutique sur toutes mes annonces.
// Brouillon : à la création, la saisie est gardée sur le téléphone jusqu'à l'enregistrement.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Keyboard, Linking, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, useWindowDimensions, View } from 'react-native';
import KeyboardScroll from '../src/components/KeyboardScroll';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '../src/components/Ion';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, mediaUrl } from '../src/api';
import { useAuth } from '../src/auth';
import { useLang } from '../src/i18n';
import { notify } from '../src/notify';
import { cropPhoto, pickPhotos, preparePhoto } from '../src/photos';
import { CITY_OPTS, HOOD_OPTS, cityName } from '../src/places';
import PickSheet from '../src/components/PickSheet';
import { invalidateAds } from '../src/store';
import { colors, radius } from '../src/theme';
import WaLabel from '../src/components/WaLabel';
import BadgeCheck from 'lucide-react-native/icons/badge-check';
import Car from 'lucide-react-native/icons/car';
import Clock from 'lucide-react-native/icons/clock';
import Eye from 'lucide-react-native/icons/eye';
import Gift from 'lucide-react-native/icons/gift';
import Plug from 'lucide-react-native/icons/plug';
import ShoppingBasket from 'lucide-react-native/icons/shopping-basket';
import Shirt from 'lucide-react-native/icons/shirt';
import Smartphone from 'lucide-react-native/icons/smartphone';
import Sofa from 'lucide-react-native/icons/sofa';
import Wrench from 'lucide-react-native/icons/wrench';
import X from 'lucide-react-native/icons/x';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Handshake from 'lucide-react-native/icons/handshake';
import House from 'lucide-react-native/icons/house';
import ImagePlus from 'lucide-react-native/icons/image-plus';
import Map from 'lucide-react-native/icons/map';
import PartyPopper from 'lucide-react-native/icons/party-popper';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import Store from 'lucide-react-native/icons/store';
import Trash2 from 'lucide-react-native/icons/trash-2';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Truck from 'lucide-react-native/icons/truck';
import User from 'lucide-react-native/icons/user';
import { Badge, IconText } from '../src/components/Icon';
import { SHOP_TYPES, TYPE_PHOTO, typeInfo, typeOf } from '../src/shopTypes';
import { ltr } from '../src/ltr';

// v2 : les anciens brouillons (horaires d'avant) ne sont plus repris
const DRAFT_KEY = 'bi3li.shopDraft2';
const TYPE_ICON = { bourse: Car, agency: House, shop: Store, trader: Handshake, traderf: Handshake, particulier: User, phone: Smartphone, appliance: Plug, food: ShoppingBasket, fashion: Shirt, furniture: Sofa, services: Wrench };

const T = {
  fr: {
    createT: 'Ouvrir ma boutique', editT: 'Ma boutique', free: 'Gratuit pendant le lancement.',
    intro: 'Une boutique regroupe toutes vos annonces sur une page à partager, avec votre adresse et vos horaires.',
    cover: 'Photo de couverture (facultatif)', addCover: 'Ajouter une couverture', delCover: 'Supprimer',
    logo: 'Logo ou photo de la boutique', change: 'Changer', name: 'Nom de la boutique *', nameHelp: 'Ce nom apparaît sur toutes vos annonces.',
    city: 'Ville', hood: 'Quartier (facultatif)', hoodNkc: 'Moughataa (facultatif)', cityPh: 'Choisir la ville', hoodPh: 'Choisir (facultatif)',
    market: 'Marché ou lieu', marketPh: 'Ex. : marché Capitale',
    desc: 'Présentation', descPh: 'Ex. : Vente d’électroménager neuf, garantie 6 mois, livraison à Nouakchott.',
    addr: 'Adresse ou repère', addrPh: 'Ex. : Marché Capitale, en face de la BMCI',
    maps: 'Lien Google Maps (facultatif)', mapsPh: 'Collez le lien Google Maps du lieu', mapsHelp: 'Dans Google Maps, touchez le lieu, puis Partager, puis Copier le lien.',
    mapsBtn: 'Itinéraire', errMaps: 'Le lien doit venir de Google Maps (https://…).',
    hours: 'Horaires', hoursPh: 'Ex. : Samedi–jeudi, 9 h – 21 h', hoursDays: 'Jours d’ouverture', hoursHour: 'Heures d’ouverture',
    hoursSel: 'Utiliser les listes', hoursFree: 'Saisir librement', hoursFrom: 'De', hoursTo: 'À',
    hoursWarn: 'L’heure de fermeture doit être après l’ouverture.', hoursDayWarn: 'Le dernier jour doit être après le premier.',
    secContact: 'Contact', secOptions: 'Options',
    wa: 'Numéro WhatsApp de la boutique', waHelp: 'Le numéro par lequel les acheteurs vous contactent.', contactWa: 'Contacter sur WhatsApp',
    deliv: 'Nous livrons', delivNote: 'Conditions de livraison', delivPh: 'Ex. : Gratuite à Tevragh Zeina, 200 MRU ailleurs',
    delivHelp: 'Les acheteurs verront « Livraison » sur la page de votre boutique.',
    typeT: 'Type de boutique', typeHelp: 'Choisissez le type qui vous décrit. La vérification est facultative : elle ajoute un badge de confiance.',
    stepOf: 'Étape {n} sur 3', stepT1: 'Type et nom', stepT2: 'Contact et horaires', stepT3: 'Présentation', stepT4: 'Aperçu et publication',
    stepDesc1: 'Choisissez le type de votre boutique et son nom.', stepDesc2: 'Où vous trouver, comment vous joindre et quand.',
    stepDesc3: 'Logo, description et livraison : tout est facultatif.', stepDesc4: 'Vérifiez votre boutique avant de la publier.',
    next: 'Suivant', back: 'Précédent', needStep1: 'Écrivez le nom de la boutique.', needStep2: 'Choisissez la ville et écrivez le numéro WhatsApp.',
    verified: 'Boutique vérifiée', pending: 'Badge « Boutique vérifiée » : en attente de vérification par notre équipe.',
    rename: 'Changer le nom ou le type retire le badge « vérifié » jusqu’à une nouvelle vérification.',
    create: 'Créer ma boutique', save: 'Enregistrer', created: 'Votre boutique est en ligne !', saved: 'Boutique enregistrée',
    see: 'Voir ma boutique', share: 'Partager ma boutique sur WhatsApp', close: 'Fermer ma boutique', cancel: 'Annuler',
    closeQ: 'Fermer votre boutique ? Vos annonces restent en ligne, à votre nom.', closed: 'Boutique fermée.',
    errName: 'Écrivez le nom de la boutique.', errReq: 'Complétez les champs marqués * : ville, horaires et numéro WhatsApp.', errWa: 'Le numéro WhatsApp doit avoir 8 chiffres.', err: 'Enregistrement impossible. Vérifiez votre connexion.',
    perm: 'Autorisez l’accès aux photos dans les réglages du téléphone.', login: 'Connectez-vous pour ouvrir une boutique.',
    complete: 'Boutique complète à {p} %',
    preview: 'Aperçu de ma boutique', previewClose: 'Fermer l’aperçu', verifyAsk: 'Demander la vérification', verifyMsg: 'Bonjour, je demande la vérification de ma boutique « {n} » ({p}).',
    adsT: 'Annonces de ma boutique', myAds: 'Voir mes annonces', addAd: 'Ajouter une annonce à ma boutique',
    closedWord: 'Fermé', kbDone: 'Terminé',
    teamT: 'Boutique de {n}', teamHelp: 'Boutique créée par l’équipe Bi3li pour le commerçant {n} ({p}).', locked: 'Ce commerçant a déjà une boutique. Seul l’administrateur peut la modifier ou la supprimer.', sendCreds: 'Envoyer ses accès sur WhatsApp', credsMsg: 'Bonjour {n}, votre boutique « {b} » est en ligne sur Bi3li : {l}\nPour entrer dans votre compte : numéro {p}, code secret {w}.', delShop: 'Supprimer la boutique', delShopQ: 'Supprimer cette boutique ? Le compte et ses annonces restent en ligne.',
    previewAddr: 'Adresse', previewHours: 'Horaires', previewWa: 'WhatsApp', previewDeliv: 'Livraison', previewMarket: 'Marché', previewCity: 'Ville',
  },
  ar: {
    createT: 'افتح متجري', editT: 'متجري', free: 'مجاني خلال فترة الإطلاق.',
    intro: 'المتجر يجمع كل إعلاناتك في صفحة واحدة تشاركها، مع عنوانك وأوقات عملك.',
    cover: 'صورة الغلاف (اختياري)', addCover: 'إضافة غلاف', delCover: 'حذف',
    logo: 'شعار أو صورة المتجر', change: 'تغيير', name: 'اسم المتجر *', nameHelp: 'يظهر هذا الاسم على كل إعلاناتك.',
    city: 'المدينة', hood: 'الحي (اختياري)', hoodNkc: 'المقاطعة (اختياري)', cityPh: 'اختر المدينة', hoodPh: 'اختر (اختياري)',
    market: 'السوق أو المكان', marketPh: 'مثال: سوق العاصمة',
    desc: 'تعريف بالمتجر', descPh: 'مثال: بيع أجهزة منزلية جديدة، ضمان 6 أشهر، توصيل في نواكشوط.',
    addr: 'العنوان أو علامة مميزة', addrPh: 'مثال: سوق العاصمة، مقابل BMCI',
    maps: 'رابط خرائط جوجل (اختياري)', mapsPh: 'الصق رابط المكان من خرائط جوجل', mapsHelp: 'في خرائط جوجل، اضغط على المكان ثم مشاركة ثم نسخ الرابط.',
    mapsBtn: 'الطريق', errMaps: 'يجب أن يكون الرابط من خرائط جوجل (https://…).',
    hours: 'أوقات العمل', hoursPh: 'مثال: من السبت إلى الخميس، 9 – 21', hoursDays: 'أيام العمل', hoursHour: 'ساعات العمل',
    hoursSel: 'اختيار بالقوائم', hoursFree: 'كتابة حرة', hoursFrom: 'من', hoursTo: 'إلى',
    hoursWarn: 'يجب أن يكون وقت الإغلاق بعد وقت الفتح.', hoursDayWarn: 'يجب أن يكون آخر يوم بعد أول يوم.',
    secContact: 'التواصل', secOptions: 'خيارات',
    wa: 'رقم واتساب المتجر', waHelp: 'الرقم الذي يتواصل معك عبره الزبائن.', contactWa: 'راسل المتجر على واتساب',
    deliv: 'نوفر التوصيل', delivNote: 'شروط التوصيل', delivPh: 'مثال: مجاني في تفرغ زينة، 200 أوقية في غيرها',
    delivHelp: 'سيرى الزبائن «التوصيل» في صفحة متجرك.',
    typeT: 'نوع المتجر', typeHelp: 'اختر النوع الذي يناسبك. التحقق اختياري: يضيف شارة ثقة.',
    stepOf: 'الخطوة {n} من 3', stepT1: 'النوع والاسم', stepT2: 'التواصل والمواعيد', stepT3: 'التقديم', stepT4: 'المعاينة والنشر',
    stepDesc1: 'اختر نوع متجرك واسمه.', stepDesc2: 'أين تجدك، وكيف تتواصل معك، ومتى.',
    stepDesc3: 'الشعار والوصف والتوصيل: كل شيء اختياري.', stepDesc4: 'راجع متجرك قبل نشره.',
    next: 'التالي', back: 'السابق', needStep1: 'اكتب اسم المتجر.', needStep2: 'اختر المدينة واكتب رقم واتساب.',
    verified: 'متجر موثّق', pending: 'شارة «متجر موثّق»: في انتظار تحقق فريقنا.',
    rename: 'تغيير الاسم أو النوع يزيل شارة «موثّق» حتى يتحقق فريقنا من جديد.',
    create: 'أنشئ متجري', save: 'حفظ', created: 'متجرك على الإنترنت الآن!', saved: 'تم حفظ المتجر',
    see: 'عرض متجري', share: 'مشاركة متجري على واتساب', close: 'إغلاق متجري', cancel: 'إلغاء',
    closeQ: 'هل تريد إغلاق متجرك؟ تبقى إعلاناتك منشورة باسمك.', closed: 'تم إغلاق المتجر.',
    errName: 'اكتب اسم المتجر.', errReq: 'أكمل الحقول المعلّمة *: المدينة، أوقات العمل، ورقم واتساب.', errWa: 'رقم واتساب يجب أن يكون 8 أرقام.', err: 'تعذّر الحفظ. تحقق من الاتصال.',
    perm: 'اسمح بالوصول إلى الصور من إعدادات الهاتف.', login: 'سجّل الدخول لفتح متجر.',
    complete: 'اكتمال المتجر: {p} %',
    preview: 'معاينة متجري', previewClose: 'إغلاق المعاينة', verifyAsk: 'طلب التوثيق', verifyMsg: 'السلام عليكم، أطلب توثيق متجري « {n} » ({p}).',
    adsT: 'إعلانات متجري', myAds: 'عرض إعلاناتي', addAd: 'إضافة إعلان لمتجري',
    closedWord: 'مغلق', kbDone: 'تم',
    teamT: 'متجر {n}', teamHelp: 'متجر يُنشئه فريق بيعلي للتاجر {n} ({p}).', locked: 'لهذا التاجر متجر من قبل. المدير وحده يستطيع تعديله أو حذفه.', sendCreds: 'أرسل له بيانات الدخول على واتساب', credsMsg: 'السلام عليكم {n}، متجرك «{b}» منشور الآن في بيعلي: {l}\nلدخول حسابك: الرقم {p}، الرقم السري {w}.', delShop: 'حذف المتجر', delShopQ: 'حذف هذا المتجر؟ يبقى الحساب وإعلاناته منشورة.',
    previewAddr: 'العنوان', previewHours: 'أوقات العمل', previewWa: 'واتساب', previewDeliv: 'التوصيل', previewMarket: 'السوق', previewCity: 'المدينة',
  },
};
const digits = (v) => String(v || '').replace(/\D/g, '');
const mapsOk = (u) => /^https:\/\/\S*(google\.[a-z.]+|goo\.gl)\S*$/i.test(String(u || '').trim());

// Jours et heures choisis dans des listes ; le texte enregistré est écrit à partir de ces choix
// La semaine commence le lundi (Mauritanie)
const DAYS = [
  { id: 'lu', fr: 'Lun', full: 'Lundi', ar: 'الاثنين' }, { id: 'ma', fr: 'Mar', full: 'Mardi', ar: 'الثلاثاء' }, { id: 'me', fr: 'Mer', full: 'Mercredi', ar: 'الأربعاء' },
  { id: 'je', fr: 'Jeu', full: 'Jeudi', ar: 'الخميس' }, { id: 've', fr: 'Ven', full: 'Vendredi', ar: 'الجمعة' }, { id: 'sa', fr: 'Sam', full: 'Samedi', ar: 'السبت' },
  { id: 'di', fr: 'Dim', full: 'Dimanche', ar: 'الأحد' },
];
const DAY_OPTS = DAYS.map((d) => ({ v: d.id, fr: d.full, ar: d.ar }));
// 6 h à 23 h ; \u2066…\u2069 : l'heure reste lisible (« 6 h »), même dans une liste en arabe
const hourLbl = (h) => '\u2066' + h + ' h\u2069';
const HOUR_OPTS = Array.from({ length: 18 }, (_, i) => ({ v: String(i + 6), fr: hourLbl(i + 6), ar: hourLbl(i + 6) }));
const HM0 = { d1: 'lu', d2: 'sa', from: 9, to: 21 }; // par défaut : lundi à samedi, de 9 h à 21 h
const dayName = (d, lang) => (lang === 'ar' ? d.ar : d.full);
const dayIdx = (id) => DAYS.findIndex((d) => d.id === id);
// Texte enregistré : « Samedi – Jeudi · 9 h – 21 h »
function hoursText(h, lang) {
  const a = DAYS.find((d) => d.id === h.d1);
  const b = DAYS.find((d) => d.id === h.d2);
  if (!a || !b) return '';
  const days = a.id === b.id ? dayName(a, lang) : dayName(a, lang) + ' – ' + dayName(b, lang);
  return days + ' · ' + h.from + ' h – ' + h.to + ' h';
}

export default function Boutique() {
  const { user: me, reloadUser } = useAuth();
  const { lang, rtl } = useLang();
  const t = (k) => T[lang][k];
  // Mode équipe (admin ou recruteur) : boutique d'un commerçant, ouverte par son numéro (?phone=…&nm=…)
  const params = useLocalSearchParams();
  const forPhone = String(params.phone || '').replace(/\D/g, '').slice(-8);
  const team = /^[234]\d{7}$/.test(forPhone);
  const [tgt, setTgt] = useState(null);
  const [pass, setPass] = useState('');
  const loadTgt = () => api.adminLookup(forPhone)
    .then((r) => setTgt(r.user ? r.user : { id: null, phone: forPhone, name: String(params.nm || ''), shop: null, avatar: '', city: '' }))
    .catch(() => notify(t('err')));
  useEffect(() => { if (team) loadTgt(); }, [forPhone]);
  const user = team ? tgt : me;
  const old = user?.shop || null;
  const [f, setF] = useState(() => ({
    name: old?.name || '', city: old?.city || user?.city || '', hood: old?.hood || '', market: old?.market || '', desc: old?.desc || '',
    addr: old?.addr || '', maps: old?.maps || '', hours: old ? (old.hours || '') : hoursText(HM0, lang),
    wa: old?.wa || '', deliv: !!old?.deliv, delivNote: old?.delivNote || '', type: typeOf(old),
  }));
  const [photo, setPhoto] = useState(null);
  const [coverPhoto, setCoverPhoto] = useState(null); // nouvelle couverture choisie
  const [coverGone, setCoverGone] = useState(false); // couverture supprimée par le commerçant
  const [logoGone, setLogoGone] = useState(false); // photo de profil supprimée (vide aussi la photo du compte)
  const [typesOpen, setTypesOpen] = useState(false); // fenêtre « tous les types » (étape 1)
  // Feuille « types » (glissante, comme la musique) : grille, ou les trois choix dans la même feuille après un clic sur la carte vendeur
  const [groupView, setGroupView] = useState(false);
  const sheetY = useRef(new Animated.Value(0)).current;
  const closeTypesRef = useRef(null);
  const closeTypes = () => { setTypesOpen(false); setGroupView(false); sheetY.setValue(0); };
  closeTypesRef.current = closeTypes;
  const openTypes = (group) => { sheetY.setValue(0); setGroupView(!!group); setTypesOpen(true); };
  // Glisser la poignée ou l'en-tête vers le bas pour fermer
  const sheetPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => { if (g.dy > 0) sheetY.setValue(g.dy); },
    onPanResponderRelease: (_, g) => {
      if (g.dy > 120 || g.vy > 0.9) {
        Animated.timing(sheetY, { toValue: 800, duration: 180, useNativeDriver: true }).start(() => closeTypesRef.current());
      } else {
        Animated.spring(sheetY, { toValue: 0, useNativeDriver: true }).start();
      }
    },
    onPanResponderTerminate: () => { Animated.spring(sheetY, { toValue: 0, useNativeDriver: true }).start(); },
  })).current;
  const [cropSrc, setCropSrc] = useState(null); // photo en cours de cadrage (couverture 16/9)
  const { width: winW } = useWindowDimensions();
  const cropStart = useRef({ x: 0, y: 0 });
  const cropPan = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { cropStart.current = { x: cropSrc?.x || 0, y: cropSrc?.y || 0 }; },
    onPanResponderMove: (_, g) => setCropSrc((c) => c && ({
      ...c,
      x: Math.min(0, Math.max(c.frameW - c.dispW, cropStart.current.x + g.dx)),
      y: Math.min(0, Math.max(c.frameH - c.dispH, cropStart.current.y + g.dy)),
    })),
  });
  const [footerH, setFooterH] = useState(200); // hauteur des boutons du bas : le contenu passe au-dessus
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null); // 'created' | 'saved'
  const [preview, setPreview] = useState(false);
  const [step, setStep] = useState(1); // création : étape de l'assistant (1 à 4)
  const [warn, setWarn] = useState(false);
  const insets = useSafeAreaInsets();
  const [support, setSupport] = useState('');
  const [hoursSel, setHoursSel] = useState(!old?.hours);
  const [hm, setHM] = useState({ ...HM0 });
  const [draftReady, setDraftReady] = useState(false);
  const [kbOpen, setKbOpen] = useState(false);
  const created = useRef(false);
  const pos = useRef({}); // position verticale de chaque section, pour la liste de progression
  const scrollRef = useRef(null);
  useEffect(() => { api.config().then((c) => setSupport(c.support || '')).catch(() => {}); }, []);
  // Mode équipe : on remplit le formulaire quand le commerçant est chargé
  const tgtReady = useRef(false);
  useEffect(() => {
    if (!team || !tgt || tgtReady.current) return;
    tgtReady.current = true;
    const o = tgt.shop;
    setF({ name: o?.name || '', city: o?.city || tgt.city || '', hood: o?.hood || '', market: o?.market || '', desc: o?.desc || '',
      addr: o?.addr || '', maps: o?.maps || '', hours: o ? (o.hours || '') : hoursText(HM0, lang),
      wa: o?.wa || tgt.phone || '', deliv: !!o?.deliv, delivNote: o?.delivNote || '', type: typeOf(o) });
    setHoursSel(!o?.hours);
  }, [tgt]);
  // Clavier ouvert : le bouton « Terminé » remplace le bouton d'enregistrement, comme sur le dépôt d'annonce
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKbOpen(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKbOpen(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  // Brouillon (création seulement) : on reprend la saisie si l'écran a été quitté
  useEffect(() => {
    if (old || team) return;
    AsyncStorage.getItem(DRAFT_KEY).then((v) => {
      if (!v) return;
      const d = JSON.parse(v);
      if (d.f) setF((x) => ({ ...x, ...d.f }));
      if (d.hm && d.hm.d1) setHM(d.hm);
      if (typeof d.hoursSel === 'boolean') setHoursSel(d.hoursSel);
    }).catch(() => {}).finally(() => setDraftReady(true));
  }, []);
  useEffect(() => {
    if (old || team || !draftReady) return;
    const id = setTimeout(() => {
      if (!created.current) AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ f, hm, hoursSel })).catch(() => {});
    }, 400);
    return () => clearTimeout(id);
  }, [f, hm, hoursSel, draftReady]);
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const al = rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  // Étape 1 : 6 cartes visibles ; تاجر, تاجرة et فرد sont regroupés sous « بائع عبر الإنترنت » (même type enregistré)
  const GROUP_TYPES = ['trader', 'traderf', 'particulier'];
  const isGroup = (v) => GROUP_TYPES.includes(v);
  const VISIBLE = ['bourse', 'agency', 'shop', 'group', 'phone', 'appliance'];
  // si le type choisi est plus loin, son nom apparaît sur le bouton
  const hiddenType = f.type && !isGroup(f.type) && !VISIBLE.includes(f.type) ? SHOP_TYPES.find((x) => x.v === f.type) : null;
  const groupSel = SHOP_TYPES.find((x) => x.v === f.type && isGroup(x.v));
  const typeCard = (x, onPick) => {
    const sel = f.type === x.v;
    const Ico = TYPE_ICON[x.v] || Store;
    return (
      <Pressable key={x.v} onPress={() => { set({ type: x.v }); if (onPick) onPick(); }} style={[s.typeCard, sel && s.typeCardOn]} accessibilityRole="radio" accessibilityState={{ checked: sel }}>
        {TYPE_PHOTO[x.v] ? <Image source={TYPE_PHOTO[x.v]} style={s.typePhoto} contentFit="cover" /> : (
          <View style={[s.typeIco, sel && s.typeIcoOn]}><Ico size={26} color={sel ? '#fff' : colors.primaryDark} strokeWidth={1.8} /></View>
        )}
        <Text style={[s.typeCardTxt, sel && s.typeCardTxtOn]}>{lang === 'ar' ? x.ar : x.fr}</Text>
      </Pressable>
    );
  };
  const groupCard = (onOpen) => (
    <Pressable key="group" onPress={onOpen} style={[s.typeCard, groupSel && s.typeCardOn]} accessibilityRole="button">
      <View style={[s.typeIco, groupSel && s.typeIcoOn]}><Store size={26} color={groupSel ? '#fff' : colors.primaryDark} strokeWidth={1.8} /></View>
      <Text style={[s.typeCardTxt, groupSel && s.typeCardTxtOn]}>{lang === 'ar' ? 'بائع عن طريق الإنترنت' : 'Vendeur en ligne'}</Text>
      {groupSel ? <Text style={s.groupSub}>{lang === 'ar' ? groupSel.ar : groupSel.fr}</Text> : null}
    </Pressable>
  );
  const at = (k) => ({ onLayout: (e) => { pos.current[k] = e.nativeEvent.layout.y; } });

  if (team && !tgt) return <View style={[s.wrap, { alignItems: 'center', justifyContent: 'center' }]}><ActivityIndicator color={colors.primary} /></View>;
  if (!user) return <View style={s.wrap}><Text>{t('login')}</Text></View>;
  const tn = (k) => t(k).replace('{n}', user.name || '').replace('{p}', user.phone || '');
  // une boutique existante se modifie par l'administrateur ou le recruteur (le serveur vérifie qu'il s'agit de son prospect)
  if (team && old && !me?.admin && !me?.recruiter && !done) {
    return (
      <View style={[s.wrap, { padding: 20, gap: 14 }]}>
        <Stack.Screen options={{ title: tn('teamT') }} />
        <Text style={[{ fontSize: 16, lineHeight: 24, color: colors.text }, al]}>{t('locked')}</Text>
        {!!user.id && <Pressable style={s.btnLight} onPress={() => router.replace('/vendeur/' + user.id)}><Text style={s.btnLightTxt}>{t('see')}</Text></Pressable>}
      </View>
    );
  }

  const shop = user.shop;
  // Création seulement : assistant en 4 étapes. Modification : une seule page, comme avant.
  // Création (pour soi ou, pour l'équipe, pour un vendeur sans boutique) : même parcours en 4 étapes
  const cr = !old;
  const on = (n) => !cr || step === n;
  const stepOk = (n) => (n === 1 ? !!f.name.trim() : n === 2 ? !!f.city && digits(f.wa).length === 8 : true);
  function go(n) {
    if (n > step && !stepOk(step)) { setWarn(true); return; }
    setWarn(false); setStep(n);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }
  const renamed = old?.verified && (f.name.trim() !== old.name || f.type !== typeOf(old));
  const link = shop?.slug ? 'https://bi3li.net/?b=' + shop.slug : null;
  const logo = photo?.uri || (!logoGone && user.avatar ? mediaUrl(user.avatar) : null);
  const coverUri = coverPhoto?.uri || (!coverGone && user.cover ? mediaUrl(user.cover) : null);
  const waNum = digits(f.wa) || digits(user.phone);
  // Liste de contrôle : ce qui rend la boutique complète ; toucher une ligne fait défiler jusqu'au champ
  const checks = [
    { key: 'logo', ok: !!logo, fr: 'Logo ou photo', ar: 'شعار أو صورة' },
    { key: 'cover', ok: !!coverUri, fr: 'Photo de couverture', ar: 'صورة الغلاف' },
    { key: 'desc', ok: !!f.desc.trim(), fr: 'Présentation', ar: 'تعريف بالمتجر' },
    { key: 'addr', ok: !!f.addr.trim(), fr: 'Adresse', ar: 'العنوان' },
    { key: 'hours', ok: !!f.hours.trim(), fr: 'Horaires', ar: 'أوقات العمل' },
    { key: 'wa', ok: !!f.wa, fr: 'Numéro WhatsApp de la boutique *', ar: 'رقم واتساب المتجر *' },
    { key: 'city', ok: !!f.city, fr: 'Ville *', ar: 'المدينة *' },
  ];
  const pct = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  const goTo = (k) => scrollRef.current?.scrollTo({ y: Math.max(0, (pos.current[k] || 0) - 16), animated: true });
  // Horaires : jours et heures choisis dans des listes, écrits dans le champ « horaires »
  function setHours(patch) {
    const n = { ...hm, ...patch };
    setHM(n);
    set({ hours: hoursText(n, lang) });
  }
  const shareWa = () => Linking.openURL('https://wa.me/?text=' + encodeURIComponent('🏪 ' + (old?.name || f.name) + (link ? '\n' + link : '')));
  // Message de demande de vérification : toutes les informations de la boutique pour que l'équipe puisse contrôler
  const verifyText = (sh) => {
    const ar = lang === 'ar';
    const L = [ar ? 'السلام عليكم، أطلب توثيق متجري.' : 'Bonjour, je demande la vérification de ma boutique.'];
    const add = (fr, arLbl, v) => { if (v) L.push((ar ? arLbl : fr) + ' : ' + v); };
    add('Nom', 'الاسم', sh.name);
    add('Ville', 'المدينة', sh.city ? cityName(sh.city, lang) + (sh.hood ? ' · ' + sh.hood : '') : '');
    add('Marché / lieu', 'السوق / المكان', sh.market);
    add('Adresse', 'العنوان', sh.addr);
    add('Horaires', 'أوقات العمل', sh.hours);
    add('WhatsApp boutique', 'واتساب المتجر', sh.wa);
    add('Lien Google Maps', 'رابط الخرائط', sh.maps);
    add('Mon numéro', 'رقمي', user.phone);
    return L.join('\n');
  };
  const askVerify = () => Linking.openURL('https://wa.me/222' + digits(support).slice(-8) + '?text=' + encodeURIComponent(verifyText(old || { name: f.name, city: f.city, hood: f.hood, market: f.market, addr: f.addr, hours: f.hours, wa: f.wa, maps: f.maps })));

  async function choose() {
    try { const [p] = await pickPhotos('library', 1); if (p) { setPhoto(p); setLogoGone(false); } } catch (e) { if (e.message === 'permission') notify(t('perm')); }
  }
  async function chooseCover() {
    try { const [p] = await pickPhotos('library', 1); if (p) openCrop(p); } catch (e) { if (e.message === 'permission') notify(t('perm')); }
  }
  // Cadrage : image centrée dans un cadre 16/9, à faire glisser ensuite
  function openCrop(p) {
    const pw = p.width || 1, ph = p.height || 1;
    const frameW = winW - 32, frameH = Math.round(frameW * 9 / 16);
    const k = Math.max(frameW / pw, frameH / ph);
    const dispW = pw * k, dispH = ph * k;
    setCropSrc({ uri: p.uri, width: pw, height: ph, frameW, frameH, dispW, dispH, x: (frameW - dispW) / 2, y: (frameH - dispH) / 2 });
  }
  async function validateCrop() {
    const c = cropSrc, k = c.dispW / c.width;
    const originX = Math.max(0, Math.round(-c.x / k)), originY = Math.max(0, Math.round(-c.y / k));
    const width = Math.min(c.width - originX, Math.round(c.frameW / k)), height = Math.min(c.height - originY, Math.round(c.frameH / k));
    try {
      setCoverPhoto(await cropPhoto(c, { originX, originY, width, height }));
      setCoverGone(false);
      setCropSrc(null);
    } catch { notify(t('err')); }
  }

  async function save() {
    if (!f.name.trim()) { notify(t('errName')); return; }
    if (!f.city || !f.wa) { notify(t('errReq')); return; }
    if (digits(f.wa).length !== 8) { notify(t('errWa')); return; }
    if (f.maps.trim() && !mapsOk(f.maps)) { notify(t('errMaps')); return; }
    setBusy(true);
    try {
      const body = { shop: { ...f, name: f.name.trim(), maps: f.maps.trim(), wa: digits(f.wa), delivNote: f.deliv ? f.delivNote : '' } };
      if (photo) body.avatar = await preparePhoto(photo, 400, 0.8);
      else if (logoGone) body.avatar = '';
      if (coverPhoto) body.cover = await preparePhoto(coverPhoto, 1000, 0.7);
      else if (coverGone) body.cover = '';
      if (team) {
        const r = await api.adminShop({ phone: forPhone, name: user.name || String(params.nm || ''), shop: body.shop, avatar: body.avatar });
        if (r.pass) setPass(r.pass);
        const lk = await api.adminLookup(forPhone);
        if (lk.user) setTgt(lk.user);
      } else {
        await api.updateMe(body);
        // La confirmation s'affiche tout de suite : elle ne doit pas dépendre du rechargement du compte
        setDone(old ? 'saved' : 'created');
        await reloadUser();
      }
      invalidateAds(); // le nom de boutique est recopié sur toutes mes annonces
      if (!old) { created.current = true; AsyncStorage.removeItem(DRAFT_KEY).catch(() => {}); }
      setPhoto(null);
      setLogoGone(false);
      setCoverPhoto(null);
      setDone(old ? 'saved' : 'created');
    } catch { notify(t('err')); } finally { setBusy(false); }
  }

  function closeShop() {
    notify(team ? t('delShopQ') : t('closeQ'), [{ text: t('cancel'), style: 'cancel' }, {
      text: team ? t('delShop') : t('close'), style: 'destructive', onPress: async () => {
        try {
          if (team) await api.adminDeleteShop(user.id);
          else { await api.updateMe({ shop: null }); await reloadUser(); }
          invalidateAds(); notify(t('closed')); router.back();
        } catch { notify(t('err')); }
      },
    }]);
  }

  // ---------- Boutique créée / enregistrée : mêmes boutons que la fin de dépôt d'annonce ----------
  if (done) {
    const doneName = shop?.name || f.name;
    return (
      <ScrollView contentContainerStyle={s.okCenter}>
        <Stack.Screen options={{ title: team ? tn('teamT') : t('editT') }} />
        {team && !!pass && (
          <Pressable style={[s.okBtn, { backgroundColor: '#25D366' }]} onPress={() => Linking.openURL('https://wa.me/222' + digits(user.phone).slice(-8) + '?text=' + encodeURIComponent(
            t('credsMsg').replace('{n}', user.name || '').replace('{b}', doneName).replace('{l}', link || 'https://bi3li.net').replace('{p}', user.phone).replace('{w}', pass)))}>
            <Ionicons name="key-outline" size={22} color="#fff" />
            <Text style={s.okBtnTxt}>{t('sendCreds')}</Text>
          </Pressable>
        )}
        <Badge as={done === 'created' ? PartyPopper : CircleCheck} size={80} />
        <Text style={s.okT}>{done === 'created' ? t('created') : t('saved')}</Text>
        <IconText icon={Store} rtl={rtl} center size={20} style={s.okName} text={doneName} />
        {link && (
          <Pressable style={[s.okBtn, { backgroundColor: '#25D366' }]} onPress={shareWa}>
            <Ionicons name="logo-whatsapp" size={24} color="#fff" />
            <Text style={s.okBtnTxt}>{t('share')}</Text>
          </Pressable>
        )}
        <Pressable style={[s.okBtn, { backgroundColor: colors.primary }]} onPress={() => router.replace('/vendeur/' + user.id)}>
          <Ionicons name="eye-outline" size={22} color="#fff" />
          <Text style={s.okBtnTxt}>{t('see')}</Text>
        </Pressable>
        <Pressable style={[s.okBtn, { backgroundColor: '#F0B93A' }]} onPress={() => setDone(null)}>
          <Ionicons name="create-outline" size={22} color={colors.primaryDark} />
          <Text style={[s.okBtnTxt, { color: colors.primaryDark }]}>{lang === 'ar' ? 'تعديل' : 'Modifier'}</Text>
        </Pressable>
      </ScrollView>
    );
  }

  const hourBad = hm.to <= hm.from;
  const dayBad = dayIdx(hm.d2) < dayIdx(hm.d1);

  // Création : assistant en 4 écrans, sans défilement, avec le minimum de champs à chaque étape
  if (cr || old) {
    const typeName = (v) => (lang === 'ar' ? typeInfo(v).ar : typeInfo(v).fr);
    const dA = DAYS.find((d) => d.id === hm.d1);
    const dB = DAYS.find((d) => d.id === hm.d2);
    const hrs = (dA && dB ? (dA.id === dB.id ? dayName(dA, lang) : dayName(dA, lang) + ' – ' + dayName(dB, lang)) : '') + ' · ' + ltr(hm.from + ' h – ' + hm.to + ' h');
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Stack.Screen options={{ title: team ? tn('teamT') : old ? t('editT') : t('createT') }} />
        <KeyboardScroll style={{ flex: 1 }} contentContainerStyle={[s.wiz, { paddingBottom: footerH + 24 }]} keyboardShouldPersistTaps="handled">
          <View style={s.stepHead}>
            <View style={[s.segRow, row]}>
              {[1, 2, 3].map((n) => <View key={n} style={[s.seg, n <= step && s.segOn]} />)}
            </View>
            <Text style={[s.stepLbl, al]}>{t('stepOf').replace('{n}', step)}</Text>
            <Text style={[s.stepTitle, al]}>{t('stepT' + step)}</Text>
            <Text style={[s.stepSub, al]}>{t('stepDesc' + step)}</Text>
          </View>

          <View style={s.wizBody}>
            {step === 1 && (
              <>
                <View style={[s.typeGrid, rtl && { flexDirection: 'row-reverse' }]}>
                  {VISIBLE.map((v) => (v === 'group' ? groupCard(() => openTypes(true)) : typeCard(SHOP_TYPES.find((x) => x.v === v))))}
                </View>
                <Pressable onPress={() => openTypes(false)} style={s.moreBtn} accessibilityRole="button">
                  <Text style={s.moreBtnTxt}>{hiddenType ? (lang === 'ar' ? hiddenType.ar : hiddenType.fr) : (lang === 'ar' ? 'عرض كل الأنواع (10)' : 'Voir tous les types (10)')} ›</Text>
                </Pressable>
                <Text style={[s.label, al]}>{t('name')}</Text>
                <TextInput returnKeyType="done" style={[s.input, al, warn && step === 1 && !f.name.trim() && s.inputErr]} value={f.name} onChangeText={(v) => set({ name: v })} maxLength={60} />
              </>
            )}

            {step === 2 && (
              <>
                <Text style={[s.label, al]}>{t('wa')} *</Text>
                <View style={[s.waRow, { flexDirection: 'row' }]}>
                  <View style={s.waPrefix}><Text style={s.waPrefixTxt}>+222</Text></View>
                  <TextInput style={[s.input, { flex: 1, textAlign: 'left', writingDirection: 'ltr' }]} value={f.wa} onChangeText={(v) => set({ wa: digits(v).slice(0, 8) })} placeholder="37 26 46 46" placeholderTextColor={colors.muted} keyboardType="phone-pad" />
                </View>
                {/* Ville et quartier (مقاطعة) côte à côte ; le quartier n'existe que pour Nouakchott */}
                <View style={[s.pair, row]}>
                  <View style={s.half}>
                    <Text style={[s.label, al]}>{t('city')} *</Text>
                    <PickSheet value={f.city} options={CITY_OPTS} placeholder={t('cityPh')} title={t('city')} rtl={rtl} ar={lang === 'ar'} onPick={(c) => set({ city: c, hood: c === f.city ? f.hood : '' })} />
                  </View>
                  {f.city === 'Nouakchott' && (
                    <View style={s.half}>
                      <Text style={[s.label, al]}>{t('hoodNkc')}</Text>
                      <PickSheet value={f.hood} options={HOOD_OPTS} placeholder={t('hoodPh')} title={t('hoodNkc')} rtl={rtl} ar={lang === 'ar'} onPick={(h) => set({ hood: h })} />
                    </View>
                  )}
                </View>
                <Text style={[s.label, al]}>{t('addr')}</Text>
                <TextInput returnKeyType="done" style={[s.input, al]} value={f.addr} onChangeText={(v) => set({ addr: v })} placeholder={t('addrPh')} placeholderTextColor={colors.muted} maxLength={160} />
                <Text style={[s.label, al]}>{t('hours')}</Text>
                <View style={[s.pair, row]}>
                  <View style={s.half}><PickSheet value={hm.d1} options={DAY_OPTS} placeholder={lang === 'ar' ? 'اختر' : 'Choisir'} title={t('hoursFrom')} rtl={rtl} ar={lang === 'ar'} onPick={(v) => setHours({ d1: v })} /></View>
                  <View style={s.half}><PickSheet value={hm.d2} options={DAY_OPTS} placeholder={lang === 'ar' ? 'اختر' : 'Choisir'} title={t('hoursTo')} rtl={rtl} ar={lang === 'ar'} onPick={(v) => setHours({ d2: v })} /></View>
                </View>
                <View style={[s.pair, row]}>
                  <View style={s.half}><PickSheet value={String(hm.from)} options={HOUR_OPTS} placeholder={lang === 'ar' ? 'اختر' : 'Choisir'} title={t('hoursFrom')} rtl={rtl} ar={lang === 'ar'} onPick={(v) => setHours({ from: +v })} /></View>
                  <View style={s.half}><PickSheet value={String(hm.to)} options={HOUR_OPTS} placeholder={lang === 'ar' ? 'اختر' : 'Choisir'} title={t('hoursTo')} rtl={rtl} ar={lang === 'ar'} onPick={(v) => setHours({ to: +v })} /></View>
                </View>
                {dayBad && <Text style={[s.warn, al]}>{t('hoursDayWarn')}</Text>}
                {hourBad && <Text style={[s.warn, al]}>{t('hoursWarn')}</Text>}
              </>
            )}

            {step === 3 && (
              <>
                {/* Couverture, avec la photo de profil qui la chevauche en bas */}
                <View {...at('cover')} style={{ gap: 10 }}>
                  <Text style={[s.label, al]}>{lang === 'ar' ? 'صور المتجر' : 'Photos de la boutique'}</Text>
                  <View style={{ marginBottom: 34 }}>
                    {coverUri ? <Image source={coverUri} style={s.coverPrev} contentFit="cover" /> : (
                      <Pressable onPress={chooseCover} style={[s.coverPrev, { backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' }]}>
                        <Text style={s.chipTxt}>{t('addCover')}</Text>
                      </Pressable>
                    )}
                    {coverUri ? (
                      <Pressable onPress={() => { setCoverPhoto(null); setCoverGone(true); }} hitSlop={8} accessibilityLabel={lang === 'ar' ? 'حذف الغلاف' : 'Supprimer la couverture'}
                        style={{ position: 'absolute', top: 8, right: 8, width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 }}>
                        <Trash2 size={20} color={colors.danger} strokeWidth={1.8} />
                      </Pressable>
                    ) : null}
                    {coverUri ? (
                      <Pressable onPress={chooseCover} hitSlop={8} accessibilityLabel={lang === 'ar' ? 'تغيير الغلاف' : 'Changer la couverture'}
                        style={{ position: 'absolute', bottom: 8, right: 8, width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 }}>
                        <ImagePlus size={20} color="#000" strokeWidth={1.8} />
                      </Pressable>
                    ) : null}
                    <View style={[{ position: 'absolute', bottom: -34 }, rtl ? { right: 12 } : { left: 12 }]}>
                      {logo ? <Image source={logo} style={s.profileOver} contentFit="cover" /> : <View style={[s.profileOver, s.logoEmpty]}><Store size={30} color={colors.muted} strokeWidth={1.6} /></View>}
                      <Pressable onPress={choose} hitSlop={8} accessibilityLabel={lang === 'ar' ? 'تغيير الصورة الشخصية' : 'Changer la photo de profil'}
                        style={{ position: 'absolute', bottom: -2, right: -2, width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
                        <ImagePlus size={14} color="#000" strokeWidth={1.8} />
                      </Pressable>
                      {logo ? (
                        <Pressable onPress={() => { setPhoto(null); setLogoGone(true); }} hitSlop={8} accessibilityLabel={lang === 'ar' ? 'حذف الصورة الشخصية' : 'Supprimer la photo de profil'}
                          style={{ position: 'absolute', top: -2, right: -2, width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
                          <Trash2 size={14} color={colors.danger} strokeWidth={1.8} />
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                  <Text style={[{ fontSize: 12, color: colors.muted }, al]}>{lang === 'ar' ? 'الصورة الشخصية تظهر أيضاً في حسابك.' : 'La photo de profil est aussi celle de votre compte.'}</Text>
                </View>
                <Text style={[s.label, al]}>{t('desc')}</Text>
                <TextInput style={[s.input, al, { minHeight: 110, textAlignVertical: 'top' }]} value={f.desc} onChangeText={(v) => set({ desc: v })} placeholder={t('descPh')} placeholderTextColor={colors.muted} multiline maxLength={400} />
                <View style={[s.toggle, row]}>
                  <IconText icon={Truck} rtl={rtl} size={18} gap={8} style={s.toggleTxt} text={t('deliv')} />
                  <Switch value={f.deliv} onValueChange={(v) => set({ deliv: v })} trackColor={{ true: colors.primary }} />
                </View>
                {f.deliv && (
                  <TextInput returnKeyType="done" style={[s.input, al]} value={f.delivNote} onChangeText={(v) => set({ delivNote: v })} placeholder={t('delivPh')} placeholderTextColor={colors.muted} maxLength={120} />
                )}
              </>
            )}

            {step === 3 && old && (<>
      {old && (old.verified
        ? <IconText icon={BadgeCheck} rtl={rtl} size={15} box={[s.badge, s.badgeOk]} style={[s.badge, s.badgeOk]} text={t('verified')} />
        : <IconText icon={Clock} rtl={rtl} size={15} box={s.badge} style={s.badge} text={t('pending')} />)}
      {on(3) && (
      <View style={s.progress}>
        <Text style={[s.progTitle, al]}>{t('complete').replace('{p}', pct)}</Text>
        <View style={s.progBar}><View style={[s.progFill, { width: pct + '%' }]} /></View>
        {checks.map((c) => (
          <Pressable key={c.key} onPress={() => goTo(c.key)} style={[s.progRow, row]}>
            <Ionicons name={c.ok ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={c.ok ? colors.primary : colors.muted} />
            <Text style={[s.progItem, al]}>{lang === 'ar' ? c.ar : c.fr}</Text>
          </Pressable>
        ))}
      </View>
      )}
      {old && link && (
        <Pressable style={[s.btn, { backgroundColor: colors.whatsapp, marginTop: 4 }]} onPress={shareWa}>
          <WaLabel style={s.btnTxt}>{t('share')}</WaLabel>
        </Pressable>
      )}
      {!team && old && !old.verified && !!digits(support) && (
        <Pressable style={s.btnLight} onPress={askVerify}><Text style={s.btnLightTxt}>{t('verifyAsk')}</Text></Pressable>
      )}
      {old && (
        <View style={s.adsBox}>
          <Text style={[s.label, al]}>{t('adsT')}</Text>
          {!team && <Pressable style={s.btnLight} onPress={() => router.push('/mes-annonces')}><Text style={s.btnLightTxt}>{t('myAds')}</Text></Pressable>}
          <Pressable style={s.btn} onPress={() => (team ? router.push({ pathname: '/admin/publish', params: { phone: user.phone, name: user.name } }) : router.navigate('/(tabs)/deposer'))}><Text style={s.btnTxt}>{t('addAd')}</Text></Pressable>
        </View>
      )}
      {old && (
        <>
          <Pressable style={s.btnLight} onPress={() => router.push('/vendeur/' + user.id)}><IconText icon={Eye} rtl={rtl} center size={17} style={s.btnLightTxt} text={t('see')} /></Pressable>
          <Pressable onPress={closeShop}><Text style={[s.link, { color: colors.danger }]}>{team ? t('delShop') : t('close')}</Text></Pressable>
        </>
      )}
            </>)}
          </View>
          {/* Espace réservé sous le contenu : la dernière ligne peut remonter au-dessus des boutons */}
          <View style={{ height: footerH + 24 }} />
        </KeyboardScroll>

        {kbOpen ? (
          <View style={s.kbBar}>
            <Pressable hitSlop={12} onPress={() => Keyboard.dismiss()}><Text style={s.kbDone}>{t('kbDone')}</Text></Pressable>
          </View>
        ) : (
          <View onLayout={(e) => setFooterH(e.nativeEvent.layout.height)} style={[s.footer, { paddingBottom: insets.bottom + 16 }]}>
            {warn && <Text style={[s.warn, al]}>{t(step === 1 ? 'needStep1' : 'needStep2')}</Text>}
            <View style={[s.stepRow, row]}>
              {step > 1 && <Pressable style={[s.btnLight, s.stepBtn, { flex: 0.8 }]} onPress={() => go(step - 1)}><Text style={s.btnLightTxt} numberOfLines={1} adjustsFontSizeToFit>{t('back')}</Text></Pressable>}
              {step < 3 ? (
                <Pressable style={[s.btn, { marginTop: 0 }, s.stepBtn]} onPress={() => go(step + 1)}><Text style={s.btnTxt}>{t('next')}</Text></Pressable>
              ) : (
                <>
                  <Pressable style={[s.btnOutline, { marginTop: 0 }, s.stepBtn]} onPress={() => setPreview(true)}><Text style={s.btnOutlineTxt} numberOfLines={1} adjustsFontSizeToFit>{t('preview')}</Text></Pressable>
                  {!old && (
                    <Pressable style={[s.btn, { marginTop: 0 }, s.stepBtn, { flex: 1.4 }, busy && { opacity: 0.6 }]} disabled={busy} onPress={save}>
                      {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt} numberOfLines={1} adjustsFontSizeToFit>{t('create')}</Text>}
                    </Pressable>
                  )}
                </>
              )}
            </View>
            {old && (
              <Pressable style={[s.btn, { marginTop: 8 }, busy && { opacity: 0.6 }]} disabled={busy} onPress={save}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{t('save')}</Text>}
              </Pressable>
            )}
          </View>
        )}
      <Modal visible={typesOpen} transparent animationType="slide" onRequestClose={closeTypes}>
        <View style={s.tsBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={closeTypes} />
          <Animated.View style={[s.tsSheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: sheetY }] }]}>
            <View {...sheetPan.panHandlers}>
              <View style={s.tsHandle} />
              <View style={s.tsHead}>
                {groupView ? (
                  <Pressable style={[s.tsBtn, rtl ? { right: 0 } : { left: 0 }]} onPress={() => setGroupView(false)} hitSlop={12} accessibilityLabel={lang === 'ar' ? 'رجوع' : 'Retour'}>
                    {rtl ? <ChevronRight size={20} color="#1d2b24" /> : <ChevronLeft size={20} color="#1d2b24" />}
                  </Pressable>
                ) : null}
                <Text style={s.tsTitle}>{groupView ? (lang === 'ar' ? 'بائع عن طريق الإنترنت' : 'Vendeur en ligne') : (lang === 'ar' ? 'كل أنواع المتاجر' : 'Tous les types de boutiques')}</Text>
                <Pressable style={[s.tsBtn, rtl ? { left: 0 } : { right: 0 }]} onPress={closeTypes} hitSlop={12} accessibilityLabel={lang === 'ar' ? 'إغلاق' : 'Fermer'}>
                  <X size={20} color="#1d2b24" />
                </Pressable>
              </View>
            </View>
            <ScrollView>
              {groupView ? SHOP_TYPES.filter((x) => isGroup(x.v)).map((x) => {
                const sel = f.type === x.v;
                return (
                  <Pressable key={x.v} onPress={() => { set({ type: x.v }); closeTypes(); }} style={[s.rowOpt, sel && s.typeCardOn]} accessibilityRole="radio" accessibilityState={{ checked: sel }}>
                    <Text style={[s.rowOptTxt, sel && s.typeCardTxtOn, al]}>{lang === 'ar' ? x.ar : x.fr}</Text>
                  </Pressable>
                );
              }) : (
                <View style={[s.typeGrid, rtl && { flexDirection: 'row-reverse' }]}>
                  {SHOP_TYPES.flatMap((x) => (isGroup(x.v)
                    ? (x.v === 'trader' ? [groupCard(() => setGroupView(true))] : [])
                    : [typeCard(x, closeTypes)]))}
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
      <Modal visible={!!cropSrc} animationType="slide" onRequestClose={() => setCropSrc(null)}>
        {cropSrc ? (
          <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 24, paddingHorizontal: 16, paddingBottom: insets.bottom + 16 }}>
            <Text style={[s.h, { textAlign: 'center' }]}>{lang === 'ar' ? 'ضبط صورة الغلاف' : 'Cadrer la couverture'}</Text>
            <Text style={{ fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 6 }}>{lang === 'ar' ? 'اسحب الصورة لاختيار الجزء الظاهر.' : "Faites glisser l'image pour choisir la partie visible."}</Text>
            <View style={{ marginTop: 24, alignItems: 'center' }}>
              <View {...cropPan.panHandlers} style={{ width: cropSrc.frameW, height: cropSrc.frameH, borderRadius: radius.m, overflow: 'hidden', backgroundColor: '#000' }}>
                <Image source={{ uri: cropSrc.uri }} style={{ position: 'absolute', left: cropSrc.x, top: cropSrc.y, width: cropSrc.dispW, height: cropSrc.dispH }} contentFit="cover" />
              </View>
            </View>
            <View style={{ flex: 1 }} />
            <Pressable style={s.btn} onPress={validateCrop}><Text style={s.btnTxt}>{lang === 'ar' ? 'تأكيد الاقتطاع' : 'Valider le cadrage'}</Text></Pressable>
            <Pressable style={s.btnOutline} onPress={() => setCropSrc(null)}><Text style={s.btnOutlineTxt}>{lang === 'ar' ? 'إلغاء' : 'Annuler'}</Text></Pressable>
          </View>
        ) : null}
      </Modal>
      <Modal visible={preview} animationType="slide" onRequestClose={() => setPreview(false)}>
        <ScrollView contentContainerStyle={[s.wrap, { paddingTop: insets.top + 16, paddingBottom: 110 + insets.bottom }]}>
          <View style={s.prevCard}>
            <View style={{ marginBottom: 44 }}>
              {coverUri ? <Image source={coverUri} style={s.prevCover} contentFit="cover" /> : <View style={[s.prevCover, { backgroundColor: '#EEF5F0' }]} />}
              <View style={[{ position: 'absolute', bottom: -38 }, rtl ? { right: 12 } : { left: 12 }]}>
                {logo ? <Image source={logo} style={s.profileOver} contentFit="cover" /> : <View style={[s.profileOver, s.logoEmpty]}><Store size={30} color={colors.muted} strokeWidth={1.6} /></View>}
              </View>
            </View>
            <Text style={[s.h, al]}>{f.name || '—'}</Text>
            {!!f.city && <Text style={[s.p, al]}>{t('previewCity')} : {cityName(f.city, lang)}{f.hood ? ' · ' + f.hood : ''}</Text>}
            {!!f.market && <Text style={[s.p, al]}>{t('previewMarket')} : {f.market}</Text>}
            {!!f.desc && <Text style={[s.p, al]}>{f.desc}</Text>}
            {!!f.addr && <Text style={[s.p, al]}>{t('previewAddr')} : {f.addr}</Text>}
            {!!f.hours && <Text style={[s.p, al]}>{t('previewHours')} : {f.hours}</Text>}
            <Text style={[s.p, al]}>{t('previewWa')} : {waNum}</Text>
            {f.deliv && <Text style={[s.p, al]}>{t('previewDeliv')} : {f.delivNote || '✓'}</Text>}
            {old?.verified && <IconText icon={BadgeCheck} rtl={rtl} size={15} box={[s.badge, s.badgeOk]} style={[s.badge, s.badgeOk]} text={t('verified')} />}
            {!!waNum && (
              <Pressable style={[s.prevBtn, { backgroundColor: colors.whatsapp }]} onPress={() => Linking.openURL('https://wa.me/222' + waNum)}>
                <WaLabel style={s.prevBtnTxt}>{t('contactWa')}</WaLabel>
              </Pressable>
            )}
            {mapsOk(f.maps) && (
              <Pressable style={[s.prevBtn, s.btnLight]} onPress={() => Linking.openURL(f.maps.trim())}>
                <IconText icon={Map} rtl={rtl} center size={17} style={[s.btnLightTxt, { marginTop: 0 }]} text={t('mapsBtn')} />
              </Pressable>
            )}
          </View>
        </ScrollView>
        {/* Bouton en bas : hors de la zone de l'encoche et de la caméra */}
        <View style={[s.prevFoot, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable style={s.prevClose} onPress={() => setPreview(false)}><Text style={s.prevCloseTxt}>{t('previewClose')}</Text></Pressable>
        </View>
      </Modal>
      </View>
    );
  }

}

const s = StyleSheet.create({
  wrap: { padding: 18, gap: 8, paddingBottom: 30 },
  footer: { paddingHorizontal: 18, paddingTop: 12, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
  kbBar: { alignItems: 'flex-end', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#F3F3F3', borderTopWidth: 1, borderColor: colors.border },
  kbDone: { color: colors.primary, fontSize: 17, fontWeight: '800' },
  intro: { backgroundColor: '#EEF5F0', borderRadius: radius.m, padding: 14, gap: 6, borderWidth: 1, borderColor: '#DCEFE3' },
  p: { fontSize: 15, color: colors.text, lineHeight: 22 },
  free: { fontSize: 14, color: colors.primaryDark, fontWeight: '800' },
  h: { fontSize: 20, fontWeight: '800', color: colors.text },
  badge: { fontSize: 13, fontWeight: '700', color: '#8A5A00', backgroundColor: '#FDF3DC', borderRadius: 12, padding: 10, overflow: 'hidden' },
  badgeOk: { color: colors.primaryDark, backgroundColor: '#EEF5F0', alignSelf: 'flex-start' },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 10 },
  sec: { fontSize: 17, fontWeight: '800', color: colors.primaryDark, marginTop: 22, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border },
  help: { fontSize: 13, color: colors.muted },
  warn: { fontSize: 14, fontWeight: '700', color: '#9A3412', marginBottom: 8 },
  inputErr: { borderColor: '#9A3412', borderWidth: 2 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, padding: 13, fontSize: 16, backgroundColor: colors.white, color: colors.text },
  pair: { gap: 10 },
  half: { flex: 1, gap: 4 },
  hoodRow: { gap: 10 },
  waRow: { alignItems: 'stretch', gap: 8 },
  waPrefix: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: '#F4F2EC' },
  waPrefixTxt: { fontSize: 16, fontWeight: '700', color: colors.muted },
  logo: { width: 76, height: 76, borderRadius: 14 },
  logoEmpty: { backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: colors.white },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  typeCard: { width: '31%', flexGrow: 1, alignItems: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 6, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.l, backgroundColor: colors.white },
  typePhoto: { width: 52, height: 52, borderRadius: 26 },
  wiz: { flexGrow: 1, padding: 16, gap: 14, paddingBottom: 140 }, // marge pour que les dernières cartes passent au-dessus des boutons
  wizBody: { flex: 1, gap: 10 },
  wizCard: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 8 },
  wizFoot: { gap: 8 },
  typeCardOn: { borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  moreBtn: { marginTop: 12, height: 46, borderRadius: radius.m, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  moreBtnTxt: { color: colors.primary, fontSize: 15, fontWeight: '800' },
  sheetBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, maxHeight: '80%' },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: '#C9C2B2', marginBottom: 10 },
  sheetT: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 10 },
  typeIco: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' },
  typeIcoOn: { backgroundColor: colors.primary },
  typeCardTxt: { fontSize: 15, fontWeight: '700', color: colors.text, textAlign: 'center' },
  typeCardTxtOn: { color: colors.primaryDark },
  groupSub: { fontSize: 12, color: colors.primaryDark, textAlign: 'center' },
  rowOpt: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.m, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 8, backgroundColor: colors.white },
  rowOptTxt: { fontSize: 15, fontWeight: '700', color: colors.text },
  tsBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  tsSheet: { height: '74%', backgroundColor: '#faf6ee', borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10 },
  tsHandle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: '#d6d0c4', marginBottom: 14 },
  tsHead: { height: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  tsTitle: { fontSize: 19, fontWeight: '800', color: '#1d2b24', textAlign: 'center' },
  tsBtn: { position: 'absolute', top: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: '#ece6d8', alignItems: 'center', justifyContent: 'center' },
  stepHead: { gap: 4, marginTop: 4, marginBottom: 6 },
  segRow: { gap: 6 },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border },
  segOn: { backgroundColor: colors.primary },
  stepLbl: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 8 },
  stepTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  stepSub: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  stepRow: { flexDirection: 'row', gap: 10 },
  stepBtn: { flex: 1, marginTop: 0, height: 52, paddingVertical: 0, paddingHorizontal: 6, justifyContent: 'center' },
  chipTxt: { fontWeight: '700', color: colors.text },
  toggle: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, marginTop: 6 },
  toggleTxt: { fontSize: 15, color: colors.text, flex: 1, fontWeight: '600' },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 15, alignItems: 'center', marginTop: 18 },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  btnLight: { backgroundColor: '#EEF5F0', borderRadius: radius.m, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  btnLightTxt: { color: colors.primaryDark, fontSize: 16, fontWeight: '700' },
  btnOutline: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.white, borderRadius: radius.m, paddingVertical: 14, alignItems: 'center', marginTop: 14 },
  btnOutlineTxt: { color: colors.primary, fontSize: 16, fontWeight: '800' },
  prevBtn: { borderRadius: radius.m, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  prevBtnTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
  link: { color: colors.primaryDark, fontWeight: '700', textAlign: 'center', padding: 12 },
  progress: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 6, marginTop: 8 },
  progTitle: { fontSize: 15, fontWeight: '800', color: colors.text },
  progBar: { height: 8, borderRadius: 4, backgroundColor: '#EEF5F0', overflow: 'hidden' },
  progFill: { height: 8, backgroundColor: colors.primary },
  progRow: { alignItems: 'center', gap: 8, paddingVertical: 3 },
  progItem: { fontSize: 14, color: colors.text, flex: 1 },
  dayTxt: { fontSize: 14, fontWeight: '700', color: colors.text },
  prevCard: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 8, marginTop: 8 },
  prevLogo: { width: 80, height: 80, borderRadius: 14, alignSelf: 'center' },
  prevCover: { width: '100%', height: 120, borderRadius: 12, marginBottom: 8 },
  profileOver: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#fff', backgroundColor: '#EEF5F0' },
  coverPrev: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: '#EEF5F0' },
  prevFoot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border },
  prevClose: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 14, alignItems: 'center' },
  prevCloseTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
  okCenter: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  okT: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' },
  okName: { fontSize: 18, fontWeight: '700', color: colors.primaryDark, textAlign: 'center' },
  okBtn: { width: '100%', height: 56, borderRadius: radius.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 10 },
  okBtnTxt: { fontSize: 17, fontWeight: '800', color: '#fff' },
  adsBox: { gap: 4, marginTop: 14, padding: 12, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
});
