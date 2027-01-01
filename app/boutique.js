// Ouvrir / modifier ma boutique (vitrine) — mêmes champs et mêmes textes que le site.
// Enregistrée dans le compte (PUT /api/me { shop }) : nom, ville, quartier, marché, présentation, adresse, lien Google Maps, horaires, WhatsApp, livraison, agence.
// Le logo de la boutique = la photo du compte. Le serveur met à jour le nom de boutique sur toutes mes annonces.
// Brouillon : à la création, la saisie est gardée sur le téléphone jusqu'à l'enregistrement.
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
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
import { pickPhotos, preparePhoto } from '../src/photos';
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
import Handshake from 'lucide-react-native/icons/handshake';
import House from 'lucide-react-native/icons/house';
import ImagePlus from 'lucide-react-native/icons/image-plus';
import Map from 'lucide-react-native/icons/map';
import PartyPopper from 'lucide-react-native/icons/party-popper';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import Store from 'lucide-react-native/icons/store';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Truck from 'lucide-react-native/icons/truck';
import User from 'lucide-react-native/icons/user';
import { Badge, IconText } from '../src/components/Icon';
import { SHOP_TYPES, TYPE_PHOTO, typeInfo, typeOf } from '../src/shopTypes';
import { ltr } from '../src/ltr';

// v2 : les anciens brouillons (horaires d'avant) ne sont plus repris
const DRAFT_KEY = 'bi3li.shopDraft2';
const TYPE_ICON = { bourse: Car, agency: House, shop: Store, trader: Handshake, traderf: Handshake, particulier: User };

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
    stepOf: 'Étape {n} sur 4', stepT1: 'Type et nom', stepT2: 'Contact et horaires', stepT3: 'Présentation', stepT4: 'Aperçu et publication',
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
    stepOf: 'الخطوة {n} من 4', stepT1: 'النوع والاسم', stepT2: 'التواصل والمواعيد', stepT3: 'التقديم', stepT4: 'المعاينة والنشر',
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
  const logo = photo?.uri || (user.avatar ? mediaUrl(user.avatar) : null);
  const coverUri = coverPhoto?.uri || (!coverGone && user.cover ? mediaUrl(user.cover) : null);
  const waNum = digits(f.wa) || digits(user.phone);
  // Liste de contrôle : ce qui rend la boutique complète ; toucher une ligne fait défiler jusqu'au champ
  const checks = [
    { key: 'logo', ok: !!logo, fr: 'Logo ou photo', ar: 'شعار أو صورة' },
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
    try { const [p] = await pickPhotos('library', 1); if (p) setPhoto(p); } catch (e) { if (e.message === 'permission') notify(t('perm')); }
  }
  async function chooseCover() {
    try { const [p] = await pickPhotos('library', 1); if (p) { setCoverPhoto(p); setCoverGone(false); } } catch (e) { if (e.message === 'permission') notify(t('perm')); }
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
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
        <Stack.Screen options={{ title: team ? tn('teamT') : old ? t('editT') : t('createT') }} />
        <KeyboardScroll style={{ flex: 1 }} contentContainerStyle={s.wiz} keyboardShouldPersistTaps="handled">
          <View style={s.stepHead}>
            <View style={[s.segRow, row]}>
              {[1, 2, 3, 4].map((n) => <View key={n} style={[s.seg, n <= step && s.segOn]} />)}
            </View>
            <Text style={[s.stepLbl, al]}>{t('stepOf').replace('{n}', step)}</Text>
            <Text style={[s.stepTitle, al]}>{t('stepT' + step)}</Text>
            <Text style={[s.stepSub, al]}>{t('stepDesc' + step)}</Text>
          </View>

          <View style={s.wizBody}>
            {step === 1 && (
              <>
                <View style={[s.typeGrid, rtl && { flexDirection: 'row-reverse' }]}>
                  {SHOP_TYPES.map((x) => {
                    const sel = f.type === x.v;
                    const Ico = TYPE_ICON[x.v] || Store;
                    return (
                      <Pressable key={x.v} onPress={() => set({ type: x.v })} style={[s.typeCard, sel && s.typeCardOn]} accessibilityRole="radio" accessibilityState={{ checked: sel }}>
                        {TYPE_PHOTO[x.v] ? <Image source={TYPE_PHOTO[x.v]} style={s.typePhoto} contentFit="cover" /> : (
                          <View style={[s.typeIco, sel && s.typeIcoOn]}><Ico size={26} color={sel ? '#fff' : colors.primaryDark} strokeWidth={1.8} /></View>
                        )}
                        <Text style={[s.typeCardTxt, sel && s.typeCardTxtOn]}>{lang === 'ar' ? x.ar : x.fr}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={[s.label, al]}>{t('name')}</Text>
                <TextInput returnKeyType="done" style={[s.input, al, warn && step === 1 && !f.name.trim() && s.inputErr]} value={f.name} onChangeText={(v) => set({ name: v })} maxLength={60} />
              </>
            )}

            {step === 2 && (
              <>
                <Text style={[s.label, al]}>{t('city')} *</Text>
                <PickSheet value={f.city} options={CITY_OPTS} placeholder={t('cityPh')} title={t('city')} rtl={rtl} ar={lang === 'ar'} onPick={(c) => set({ city: c })} />
                <Text style={[s.label, al]}>{t('wa')} *</Text>
                <View style={[s.waRow, { flexDirection: 'row' }]}>
                  <View style={s.waPrefix}><Text style={s.waPrefixTxt}>+222</Text></View>
                  <TextInput style={[s.input, { flex: 1, textAlign: 'left', writingDirection: 'ltr' }]} value={f.wa} onChangeText={(v) => set({ wa: digits(v).slice(0, 8) })} placeholder="37 26 46 46" placeholderTextColor={colors.muted} keyboardType="phone-pad" />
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
                <View style={[row, { alignItems: 'center', gap: 14 }]}>
                  {logo ? <Image source={logo} style={s.logo} contentFit="cover" /> : <View style={[s.logo, s.logoEmpty]}><Store size={30} color={colors.muted} strokeWidth={1.6} /></View>}
                  <View style={{ flex: 1, gap: 8 }}>
                    <Text style={[s.label, al]}>{t('logo')}</Text>
                    <Pressable style={[s.chip, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]} onPress={choose}><IconText icon={ImagePlus} rtl={rtl} size={16} style={s.chipTxt} text={t('change')} /></Pressable>
                  </View>
                </View>
                <Text style={[s.label, al]}>{t('cover')}</Text>
                {coverUri ? <Image source={coverUri} style={s.coverPrev} contentFit="cover" /> : null}
                <View style={[row, { gap: 10 }]}>
                  <Pressable style={s.chip} onPress={chooseCover}><IconText icon={ImagePlus} rtl={rtl} size={16} style={s.chipTxt} text={coverUri ? t('change') : t('addCover')} /></Pressable>
                  {coverUri ? <Pressable style={s.chip} onPress={() => { setCoverPhoto(null); setCoverGone(true); }}><Text style={s.chipTxt}>{t('delCover')}</Text></Pressable> : null}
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

            {step === 4 && (
              <View style={s.wizCard}>
                {logo ? <Image source={logo} style={s.prevLogo} contentFit="cover" /> : null}
                <Text style={[s.h, al]}>{f.name || '—'}</Text>
                <Text style={[s.badge, al]}>{typeName(f.type)}</Text>
                <Text style={[s.p, al]}>{t('previewCity')} : {cityName(f.city, lang) || '—'}</Text>
                {!!f.addr && <Text style={[s.p, al]}>{t('previewAddr')} : {f.addr}</Text>}
                <Text style={[s.p, al]}>{t('previewHours')} : {hrs}</Text>
                <Text style={[s.p, al]}>{t('previewWa')} : {ltr('+222 ' + waNum)}</Text>
                {f.deliv && <Text style={[s.p, al]}>{t('previewDeliv')} : {f.delivNote || '✓'}</Text>}
                {!!f.desc && <Text style={[s.p, al]} numberOfLines={3}>{f.desc}</Text>}
              </View>
            )}
            {step === 4 && old && (<>
      {old && (old.verified
        ? <IconText icon={BadgeCheck} rtl={rtl} size={15} box={[s.badge, s.badgeOk]} style={[s.badge, s.badgeOk]} text={t('verified')} />
        : <IconText icon={Clock} rtl={rtl} size={15} box={s.badge} style={s.badge} text={t('pending')} />)}
      {on(4) && (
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
      {on(4) && <Pressable style={s.btnOutline} onPress={() => setPreview(true)}><Text style={s.btnOutlineTxt}>{t('preview')}</Text></Pressable>}
      {old && (
        <>
          <Pressable style={s.btnLight} onPress={() => router.push('/vendeur/' + user.id)}><IconText icon={Eye} rtl={rtl} center size={17} style={s.btnLightTxt} text={t('see')} /></Pressable>
          <Pressable onPress={closeShop}><Text style={[s.link, { color: colors.danger }]}>{team ? t('delShop') : t('close')}</Text></Pressable>
        </>
      )}
            </>)}
          </View>
        </KeyboardScroll>

        {kbOpen ? (
          <View style={s.kbBar}>
            <Pressable hitSlop={12} onPress={() => Keyboard.dismiss()}><Text style={s.kbDone}>{t('kbDone')}</Text></Pressable>
          </View>
        ) : (
          <View style={[s.footer, { paddingBottom: insets.bottom + 16 }]}>
            {warn && <Text style={[s.warn, al]}>{t(step === 1 ? 'needStep1' : 'needStep2')}</Text>}
            <View style={[s.stepRow, row]}>
              {step > 1 && <Pressable style={[s.btnLight, s.stepBtn]} onPress={() => go(step - 1)}><Text style={s.btnLightTxt}>{t('back')}</Text></Pressable>}
              {step < 4 ? (
                <Pressable style={[s.btn, { marginTop: 0 }, s.stepBtn]} onPress={() => go(step + 1)}><Text style={s.btnTxt}>{t('next')}</Text></Pressable>
              ) : !old && (
                <Pressable style={[s.btn, { marginTop: 0 }, s.stepBtn, busy && { opacity: 0.6 }]} disabled={busy} onPress={save}>
                  {busy ? <ActivityIndicator color="#fff" /> : <IconText icon={Store} rtl={rtl} center size={18} style={s.btnTxt} text={t('create')} />}
                </Pressable>
              )}
            </View>
            {old && (
              <Pressable style={[s.btn, { marginTop: 8 }, busy && { opacity: 0.6 }]} disabled={busy} onPress={save}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{t('save')}</Text>}
              </Pressable>
            )}
          </View>
        )}
      <Modal visible={preview} animationType="slide" onRequestClose={() => setPreview(false)}>
        <ScrollView contentContainerStyle={[s.wrap, { paddingTop: insets.top + 16, paddingBottom: 110 + insets.bottom }]}>
          <View style={s.prevCard}>
            {logo ? <Image source={logo} style={s.prevLogo} contentFit="cover" /> : null}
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
      </KeyboardAvoidingView>
    );
  }

  return (
    // Le clavier ne doit pas cacher les champs (nom, lieu…) : la page remonte quand un champ est sélectionné
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
    <KeyboardScroll ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: team ? tn('teamT') : old ? t('editT') : t('createT') }} />
      {team && <Text style={[{ marginHorizontal: 16, marginTop: 10, color: colors.muted, fontSize: 14 }, al]}>{tn('teamHelp')}</Text>}

      {cr && (
        <View style={s.stepHead}>
          <View style={[s.segRow, row]}>
            {[1, 2, 3, 4].map((n) => <View key={n} style={[s.seg, n <= step && s.segOn]} />)}
          </View>
          <Text style={[s.stepLbl, al]}>{t('stepOf').replace('{n}', step)}</Text>
          <Text style={[s.stepTitle, al]}>{t('stepT' + step)}</Text>
          <Text style={[s.stepSub, al]}>{t('stepDesc' + step)}</Text>
        </View>
      )}
      {!old && on(1) && (
        <View style={s.intro}>
          <IconText icon={Store} rtl={rtl} size={18} style={s.p} text={t('intro')} />
          <IconText icon={Gift} rtl={rtl} size={17} style={s.free} text={t('free')} />
        </View>
      )}



      {on(1) && (<>
      <Text style={[s.label, al]}>{t('typeT')}</Text>
      <View style={[s.typeGrid, rtl && { flexDirection: 'row-reverse' }]}>
        {SHOP_TYPES.map((x) => {
          const sel = f.type === x.v;
          const Ico = TYPE_ICON[x.v] || Store;
          return (
            <Pressable key={x.v} onPress={() => set({ type: x.v })} style={[s.typeCard, sel && s.typeCardOn]} accessibilityRole="radio" accessibilityState={{ checked: sel }}>
              {TYPE_PHOTO[x.v] ? <Image source={TYPE_PHOTO[x.v]} style={s.typePhoto} contentFit="cover" /> : (
                <View style={[s.typeIco, sel && s.typeIcoOn]}>
                  <Ico size={26} color={sel ? '#fff' : colors.primaryDark} strokeWidth={1.8} />
                </View>
              )}
              <Text style={[s.typeCardTxt, sel && s.typeCardTxtOn]}>{lang === 'ar' ? x.ar : x.fr}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[s.help, al]}>{t('typeHelp')}</Text>
      </>)}

      {on(3) && (<>
      <View {...at('logo')}>
        <Text style={[s.label, al]}>{t('logo')}</Text>
        <View style={[row, { alignItems: 'center', gap: 14, marginTop: 6 }]}>
          {logo ? <Image source={logo} style={s.logo} contentFit="cover" /> : <View style={[s.logo, s.logoEmpty]}><Store size={30} color={colors.muted} strokeWidth={1.6} /></View>}
          <Pressable style={s.chip} onPress={choose}><IconText icon={ImagePlus} rtl={rtl} size={16} style={s.chipTxt} text={t('change')} /></Pressable>
        </View>
      </View>
      </>)}

      {on(1) && (<>
      <Text style={[s.label, al]}>{t('name')}</Text>
      <TextInput returnKeyType="done" style={[s.input, al]} value={f.name} onChangeText={(v) => set({ name: v })} maxLength={60} />
      <Text style={[s.help, al]}>{t('nameHelp')}</Text>
      {renamed && <IconText icon={TriangleAlert} rtl={rtl} size={16} style={s.warn} text={t('rename')} />}
      </>)}

      {on(1) && (<>
      <View {...at('city')} style={[s.hoodRow, row]}>
      <View style={s.half}>
      <Text style={[s.label, al]}>{t('city')} *</Text>
      <PickSheet value={f.city} options={CITY_OPTS} placeholder={t('cityPh')} title={t('city')} rtl={rtl} ar={lang === 'ar'}
        onPick={(c) => set({ city: c, hood: c === f.city ? f.hood : '' })} />
      </View>
      <View style={s.half}>
      {f.city === 'Nouakchott' ? (
        <>
          <Text style={[s.label, al]}>{t('hoodNkc')}</Text>
          <PickSheet value={f.hood} options={HOOD_OPTS} placeholder={t('hoodPh')} title={t('hoodNkc')} rtl={rtl} ar={lang === 'ar'} onPick={(h) => set({ hood: h })} />
        </>
      ) : (
        <>
          <Text style={[s.label, al]}>{t('hood')}</Text>
          <TextInput returnKeyType="done" style={[s.input, al]} value={f.hood} onChangeText={(v) => set({ hood: v })} maxLength={40} />
        </>
      )}
      </View>
      </View>
      </>)}

      {on(3) && (<>
      <Text style={[s.label, al]}>{t('market')}</Text>
      <TextInput returnKeyType="done" style={[s.input, al]} value={f.market} onChangeText={(v) => set({ market: v })} placeholder={t('marketPh')} placeholderTextColor={colors.muted} maxLength={100} />

      <View {...at('desc')}>
        <Text style={[s.label, al]}>{t('desc')}</Text>
        <TextInput style={[s.input, al, { minHeight: 90, textAlignVertical: 'top' }]} value={f.desc} onChangeText={(v) => set({ desc: v })} placeholder={t('descPh')} placeholderTextColor={colors.muted} multiline maxLength={400} />
        <Text style={[s.help, { textAlign: rtl ? 'left' : 'right' }]}>{f.desc.length}/400</Text>
      </View>
      </>)}

      {on(2) && (<>
      <View {...at('addr')}>
        <Text style={[s.label, al]}>{t('addr')}</Text>
        <TextInput returnKeyType="done" style={[s.input, al]} value={f.addr} onChangeText={(v) => set({ addr: v })} placeholder={t('addrPh')} placeholderTextColor={colors.muted} maxLength={160} />
      </View>

      <Text style={[s.label, al]}>{t('maps')}</Text>
      <TextInput returnKeyType="done" style={[s.input, al]} value={f.maps} onChangeText={(v) => set({ maps: v })} placeholder={t('mapsPh')} placeholderTextColor={colors.muted}
        autoCapitalize="none" keyboardType="url" maxLength={300} />
      <Text style={[s.help, al]}>{t('mapsHelp')}</Text>

      <View {...at('hours')}>
        <Text style={[s.label, al]}>{t('hours')}</Text>
        {hoursSel ? (
          <View style={{ gap: 6 }}>
            <Text style={[s.help, al]}>{t('hoursDays')}</Text>
            <View style={[s.pair, row]}>
              <View style={s.half}>
                <Text style={[s.help, al]}>{t('hoursFrom')}</Text>
                <PickSheet value={hm.d1} options={DAY_OPTS} placeholder={lang === 'ar' ? 'اختر' : 'Choisir'} title={t('hoursFrom')} rtl={rtl} ar={lang === 'ar'} onPick={(v) => setHours({ d1: v })} />
              </View>
              <View style={s.half}>
                <Text style={[s.help, al]}>{t('hoursTo')}</Text>
                <PickSheet value={hm.d2} options={DAY_OPTS} placeholder={lang === 'ar' ? 'اختر' : 'Choisir'} title={t('hoursTo')} rtl={rtl} ar={lang === 'ar'} onPick={(v) => setHours({ d2: v })} />
              </View>
            </View>
            <Text style={[s.help, al]}>{t('hoursHour')}</Text>
            <View style={[s.pair, row]}>
              <View style={s.half}>
                <Text style={[s.help, al]}>{t('hoursFrom')}</Text>
                <PickSheet value={String(hm.from)} options={HOUR_OPTS} placeholder={lang === 'ar' ? 'اختر' : 'Choisir'} title={t('hoursFrom')} rtl={rtl} ar={lang === 'ar'} onPick={(v) => setHours({ from: +v })} />
              </View>
              <View style={s.half}>
                <Text style={[s.help, al]}>{t('hoursTo')}</Text>
                <PickSheet value={String(hm.to)} options={HOUR_OPTS} placeholder={lang === 'ar' ? 'اختر' : 'Choisir'} title={t('hoursTo')} rtl={rtl} ar={lang === 'ar'} onPick={(v) => setHours({ to: +v })} />
              </View>
            </View>
            {dayBad && <Text style={[s.warn, al]}>{t('hoursDayWarn')}</Text>}
            {hourBad && <Text style={[s.warn, al]}>{t('hoursWarn')}</Text>}
            {!!f.hours && <Text style={[s.p, al]}>{f.hours}</Text>}
            <Pressable onPress={() => setHoursSel(false)}><Text style={s.link}>{t('hoursFree')}</Text></Pressable>
          </View>
        ) : (
          <View style={{ gap: 4 }}>
            <TextInput returnKeyType="done" style={[s.input, al]} value={f.hours} onChangeText={(v) => set({ hours: v })} placeholder={t('hoursPh')} placeholderTextColor={colors.muted} maxLength={80} />
            <Pressable onPress={() => setHoursSel(true)}><Text style={s.link}>{t('hoursSel')}</Text></Pressable>
          </View>
        )}
      </View>

      <Text style={[s.sec, al]}>{t('secContact')}</Text>
      <View {...at('wa')}>
        <Text style={[s.label, al]}>{t('wa')} *</Text>
        <View style={[s.waRow, { flexDirection: 'row' }]}>
          <View style={s.waPrefix}><Text style={s.waPrefixTxt}>+222</Text></View>
          <TextInput style={[s.input, { flex: 1, textAlign: 'left', writingDirection: 'ltr' }]} value={f.wa} onChangeText={(v) => set({ wa: digits(v).slice(0, 8) })} placeholder="37 26 46 46" placeholderTextColor={colors.muted} keyboardType="phone-pad" />
        </View>
        <Text style={[s.help, al]}>{t('waHelp')}</Text>
      </View>
      </>)}

      {on(3) && (<>
      <Text style={[s.sec, al]}>{t('secOptions')}</Text>
      <View style={[s.toggle, row]}>
        <IconText icon={Truck} rtl={rtl} size={18} gap={8} style={s.toggleTxt} text={t('deliv')} />
        <Switch value={f.deliv} onValueChange={(v) => set({ deliv: v })} trackColor={{ true: colors.primary }} />
      </View>
      <Text style={[s.help, al]}>{t('delivHelp')}</Text>
      {f.deliv && (
        <TextInput returnKeyType="done" style={[s.input, al]} value={f.delivNote} onChangeText={(v) => set({ delivNote: v })} placeholder={t('delivPh')} placeholderTextColor={colors.muted} maxLength={120} />
      )}
      </>)}




    </KeyboardScroll>

    {/* Bouton d'enregistrement en bas (clavier fermé) ; clavier ouvert : « Terminé » à la place, comme sur le dépôt d'annonce */}
    {kbOpen ? (
      <View style={s.kbBar}>
        <Pressable hitSlop={12} onPress={() => Keyboard.dismiss()}><Text style={s.kbDone}>{t('kbDone')}</Text></Pressable>
      </View>
    ) : (
      <View style={[s.footer, { paddingBottom: insets.bottom + 16 }]}>
        {cr && warn && <Text style={[s.warn, al]}>{t(step === 1 ? 'needStep1' : 'needStep2')}</Text>}
        {cr && (
          <View style={[s.stepRow, row]}>
            {step > 1 && <Pressable style={[s.btnLight, s.stepBtn]} onPress={() => go(step - 1)}><Text style={s.btnLightTxt}>{t('back')}</Text></Pressable>}
            {step < 4 && <Pressable style={[s.btn, { marginTop: 0 }, s.stepBtn]} onPress={() => go(step + 1)}><Text style={s.btnTxt}>{t('next')}</Text></Pressable>}
          </View>
        )}
        {(!cr || step === 4) && (
          <Pressable style={[s.btn, { marginTop: 0 }, busy && { opacity: 0.6 }]} disabled={busy} onPress={save}>
            {busy ? <ActivityIndicator color="#fff" /> : <IconText icon={old ? null : Store} rtl={rtl} center size={18} style={s.btnTxt} text={old ? t('save') : t('create')} />}
          </Pressable>
        )}
      </View>
    )}
    </KeyboardAvoidingView>
  );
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
  wiz: { flex: 1, padding: 16, gap: 14 },
  wizBody: { flex: 1, gap: 10 },
  wizCard: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 8 },
  wizFoot: { gap: 8 },
  typeCardOn: { borderColor: colors.primary, backgroundColor: '#EEF5F0' },
  typeIco: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' },
  typeIcoOn: { backgroundColor: colors.primary },
  typeCardTxt: { fontSize: 15, fontWeight: '700', color: colors.text, textAlign: 'center' },
  typeCardTxtOn: { color: colors.primaryDark },
  stepHead: { gap: 4, marginTop: 4, marginBottom: 6 },
  segRow: { gap: 6 },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border },
  segOn: { backgroundColor: colors.primary },
  stepLbl: { fontSize: 13, fontWeight: '700', color: colors.muted, marginTop: 8 },
  stepTitle: { fontSize: 22, fontWeight: '800', color: colors.text },
  stepSub: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  stepRow: { flexDirection: 'row', gap: 10 },
  stepBtn: { flex: 1, marginTop: 0 },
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
