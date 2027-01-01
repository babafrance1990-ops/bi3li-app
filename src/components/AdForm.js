// Formulaire d'annonce en 3 étapes (dépôt d'une nouvelle annonce ET modification d'une annonce existante), comme sur le site :
// 1) catégorie et type ; 2) photos, titre (facultatif), description ; 3) prix, lieu, contact, aperçu, « Publier ».
// Les photos partent au serveur dès qu'elles sont ajoutées : à « Publier », il ne reste presque que le texte à envoyer.
import { brandLine } from '../brandLine';
import SiteLogo from './SiteLogo';
import { forwardRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, AppState, Dimensions, Keyboard, KeyboardAvoidingView, Linking, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Switch, Text, TextInput, View, findNodeHandle,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKbHeight } from '../useKbPad';
import { Ionicons } from './Ion';
import ShareArrow from './ShareArrow';
import { Image } from 'expo-image';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { adCache, api, mediaUrl, priceText } from '../api';
import { invalidateAds } from '../store';
import { useAuth } from '../auth';
import { CATEGORIES, catById } from '../categories';
import { SUB_KEY, subsOf } from '../subcategories';
import { CatArt, GroupArt, KindArt, SubArt } from './Art';
import { KIND_L } from '../kindArt';
import AdCard from './AdCard';
import { clearDraft, loadDraft, newDraft, saveDraft, saveLast } from '../draft';
import { useLang } from '../i18n';
import { notify, ask } from '../notify';
import { MAX_PHOTOS, pickPhotos, preparePhoto, uploadPhoto } from '../photos';
import { suggestFromPhoto } from '../photoSuggest';
import { pickVideo, uploadVideo, voiceDataUrl } from '../media';
import { AdVideo } from './AdMedia';
import VoiceRecorder from './VoiceRecorder';
import PlateEditor from './PlateEditor';
import { hidePlate } from '../plate';
import { CITY_OPTS, HOOD_OPTS } from '../places';
import PickSheet from './PickSheet';
import BrandGrid from './BrandGrid';
import BrandPick from './BrandPick';

import { colors, radius } from '../theme';
import { setCatCallback, takeCatCallback } from '../catPick';
import { suggestCat, suggestLocal } from '../catSuggest';
import { GROUPS, groupById, groupOf } from '../catGroups';

// Formulaire sur une seule page (catégorie en haut, puis photos, texte, prix et contact, un seul bouton « Publier »).
// Mettre false pour revenir à l'ancien formulaire en 3 étapes : tout le code des étapes est gardé.
const ONE_SCREEN = true;
const CF = { paddingVertical: 10 }; // champs plus bas (une seule page)
import { MODELS, VEH_ERR, mlab } from '../details/vehicles';
import { ELEC_ERR } from '../details/electronics';
import { L3 } from '../details/labels3';
const T3 = (k, ar) => (ar ? L3[k][1] : L3[k][0]);
import { detailAdObject, detailErrors, detailFields, detailsFilled, detailsOpenByDefault, detailTitle, l3FromAd, l4FromAd, l5FromAd, l6FromAd, restFields, topFields } from '../details';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import Clapperboard from 'lucide-react-native/icons/clapperboard';
import Images from 'lucide-react-native/icons/images';
import Plus from 'lucide-react-native/icons/plus';
import RotateCw from 'lucide-react-native/icons/rotate-cw';
import Square from 'lucide-react-native/icons/square';
import SquareCheck from 'lucide-react-native/icons/square-check';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import Video from 'lucide-react-native/icons/video';
import X from 'lucide-react-native/icons/x';
import { Badge, IconText } from './Icon';

// ---------- Textes du dépôt ----------
const D = {
  fr: {
    stepOf: 'Étape {n} sur 3', next: 'Suivant', prev: 'Retour', publish: 'Publier',
    catL: 'Catégorie', catPh: 'Choisir la catégorie', pick1: '1 · Catégorie', pick2: '2 · Type',
    pickOk: 'Valider le choix', eFix: 'Complétez les champs marqués en rouge.',
    addPhS: 'Ajouter photos', ePhotoAny: 'Ajoutez au moins une photo ou une vidéo.', cancelL: 'Annuler', contactN: 'Contact', optSuffix: ' (facultatif)', reqSuffix: ' (obligatoire)', reqCount: '{n} sur {m} obligatoires', reqMiss: 'Il manque : {x}', reqDone: 'Tous les champs obligatoires sont remplis', previewT: 'Aperçu de l’annonce', previewBtn: 'Aperçu', kbPrev: 'Précédent', kbNext: 'Suivant', descOpt: 'Description (facultatif)', sufNew: 'MRU', sufOld: 'MRO', kbDone: 'Terminé', msgApp: 'Messagerie Bi3li', msgAlways: 'Toujours activée : les acheteurs peuvent toujours vous écrire ici.', secPres: 'Présentation de l’article', secDet: 'Détails de l’article', secLoc: 'Lieu',
    moreOpt: 'Vidéo et message vocal (facultatif)',
    st1: 'Que vendez-vous ?', st1sub: 'Choisissez la catégorie, puis le type.',
    st2: 'Photos et description', st2sub: 'Ajoutez de vraies photos : elles attirent plus d’acheteurs.',
    st3: 'Prix et lieu', st3sub: 'Vérifiez votre annonce, puis publiez.',
    deal: 'Vente ou location ?', sale: 'Vente', rent: 'Location', kind: 'Type de bien', surface: 'Surface (m², facultatif)',
    photos: 'Photos', photosN: '{n} / 6', titlePh: 'Facultatif : sinon, le début de la description', gallery: 'Galerie', camera: 'Appareil photo', main: 'Principale',
    photoErr: 'Échec — toucher pour réessayer', perm: 'Autorisez l’accès aux photos dans les réglages du téléphone.',
    permAv: 'Autorisez l’accès à la caméra, aux photos ou au micro dans les réglages du téléphone.',
    vidL: 'Vidéo (facultatif, 2 minutes max)', vidCam: 'Filmer', vidGal: 'Galerie vidéo', vidOk: 'Vidéo ajoutée', vidPrep: 'Préparation de la vidéo…', vidSee: 'Touchez pour voir la vidéo', vidDel: 'Retirer la vidéo',
    vidHelp: 'Une courte vidéo montre mieux votre article. 20 Mo maximum après allègement.', vidBig: 'Vidéo trop lourde (20 Mo maximum). Essayez une vidéo plus courte.',
    upVid: 'Envoi de la vidéo… {p} %',
    animInfo: 'Détails de l’animal', species: 'Espèce', count: 'Nombre de têtes', sex: 'Sexe', sx_m: 'Mâle', sx_f: 'Femelle', sx_mix: 'Mâles et femelles',
    age: 'Âge', ag_0: 'Moins d’1 an', ag_1: '1 à 2 ans', ag_2: '2 à 4 ans', ag_4: 'Plus de 4 ans', breed: 'Race (facultatif)', breedPh: 'Ex. : Touabire, Ladoum',
    addDet: 'Ajouter des détails (facultatif)', vehInfo: 'Détails du véhicule', detHelpVeh: 'Facultatif : marque, année et kilométrage aident les acheteurs.',
    elecInfo: 'Détails de l’appareil', detHelpElec: 'Facultatif : marque, modèle et état aident les acheteurs.', detHelp: 'Facultatif : sexe, âge, race et Tabaski aident les acheteurs à mieux choisir.', tabaski: 'Idéal pour la Tabaski', errSpecies: 'Choisissez l’espèce.', errCount: 'Indiquez le nombre de têtes.',
    voiceL: 'Message vocal (facultatif, 1 minute max)', voiceRec: 'Enregistrer un message vocal', voiceStop: 'Arrêter', voiceListen: 'Écouter',
    voiceOk: 'Message vocal ajouté', voiceDel: 'Supprimer le vocal', voiceHelp: 'Décrivez votre article en 30 secondes, en hassaniya, en arabe ou en français.',
    voiceErr: 'Impossible d’enregistrer le message. Réessayez.', recDenied: 'Autorisez le micro dans les réglages du téléphone.',
    moreMed: 'Ajouter une vidéo ou un message vocal (facultatif)',
    voiceBig: 'Message vocal trop long : 1 minute maximum.', priceOpt: 'Prix masqué : le prix ne s’affichera pas sur la carte de l’annonce, et il n’est plus obligatoire.',
    title: 'Titre (facultatif)', titleHelp: 'Laissez vide : un titre sera écrit automatiquement.', desc: 'Description',
    descPh: 'État, couleur, quartier, raison de la vente…',
    price: 'Prix', unit: 'Monnaie', unitNew: 'Nouvelle ouguiya (MRU)', unitOld: 'Ancienne ouguiya',
    eqNew: '= {v} MRU (nouvelles ouguiyas)', eqOld: '= {v} MRO (anciennes ouguiyas)', nego: 'Prix à discuter', hidep: 'Masquer le prix à l’acheteur', priceS: 'Prix', negoS: 'À discuter', delivS: 'Livraison possible', hidepS: 'Sans prix',
    city: 'Ville', hood: 'Quartier (facultatif)', hoodNkc: 'Moughataa (facultatif)', near: 'Repère (facultatif)', nearPh: 'ex. près de la mosquée…',
    deliv: 'Livraison possible', delivNote: 'Précisions sur la livraison (facultatif)',
    contactAt: 'Les acheteurs vous contacteront au', msgS: 'Messages · toujours', wa: 'WhatsApp', call: 'Appels',
    preview: 'Aperçu de votre annonce',
    eCat: 'Choisissez une catégorie.', eDeal: 'Choisissez vente ou location.', eKind: 'Choisissez le type de bien.',
    ePhotoImmo: 'Ajoutez au moins une photo du bien.', ePrice: 'Indiquez un prix.', eUnit: 'Choisissez nouvelle ou ancienne ouguiya.',
    eContact: 'Gardez au moins un moyen de contact.',
    upPh: 'Envoi des photos {i}/{n}…', upSave: 'Publication…', upFail: 'Certaines photos n’ont pas pu être envoyées. Vérifiez votre connexion et réessayez.',
    needLogin: 'Connectez-vous pour déposer une annonce.', login: 'Se connecter / Créer un compte',
    restored: 'Brouillon repris', restart: 'Recommencer',
    eVerify: 'Votre numéro n’est pas vérifié : 3 annonces en ligne au maximum. Vérifiez-le en un message WhatsApp pour publier sans limite.', verifyNow: 'Vérifier mon numéro',
    eTooMany: 'Limite de 60 annonces par jour atteinte.', eNet: 'Connexion impossible. Vérifiez votre réseau et réessayez.',
    shareVia: 'Partager via :', shopQ: 'Vous vendez souvent ?', shopP: 'Regroupez vos annonces dans un seul magasin.', shopGo: 'Ouvrir ma boutique gratuitement',
    okT: 'Votre annonce est en ligne !', okS: 'Partagez-la pour trouver un acheteur plus vite.', fb: 'Facebook', wa: 'WhatsApp', shareMore: 'Autre partage',
    see: 'Voir mon annonce', share: 'Partager sur WhatsApp', another: 'Déposer une autre annonce',
    open: 'Ouvrir bi3li.net',
    editTitle: 'Modifier l’annonce', jump: 'Touchez une barre pour aller directement à une étape.', save: 'Enregistrer', saving: 'Enregistrement…',
    savedT: 'Modifications enregistrées !', back: 'Retour à mes annonces',
  },
  ar: {
    stepOf: 'الخطوة {n} من 3', next: 'التالي', prev: 'رجوع', publish: 'نشر',
    addPhS: 'إضافة صور', ePhotoAny: 'أضف صورة أو فيديو على الأقل.', cancelL: 'إلغاء', contactN: 'التواصل', optSuffix: ' (اختياري)', reqSuffix: ' (إلزامي)', reqCount: '{n} من {m} إلزامية', reqMiss: 'ينقص: {x}', reqDone: 'كل الحقول الإلزامية مملوءة', previewT: 'معاينة الإعلان', previewBtn: 'معاينة', kbPrev: 'السابق', kbNext: 'التالي', descOpt: 'الوصف (اختياري)', sufNew: 'أوقية جديدة', sufOld: 'أوقية قديمة', kbDone: 'تم', msgApp: 'الرسائل داخل بيعلي', msgAlways: 'مفعّلة دائماً: يمكن للمشترين مراسلتك هنا دائماً.', secPres: 'عرض المنتج', secDet: 'تفاصيل المنتج', secLoc: 'المكان',
    moreOpt: 'فيديو ورسالة صوتية (اختياري)',
    catL: 'الفئة', catPh: 'اختر الفئة', pick1: '1 · الفئة', pick2: '2 · النوع',
    pickOk: 'تأكيد الاختيار', eFix: 'أكمل الحقول المعلّمة باللون الأحمر.',
    st1: 'ماذا تبيع؟', st1sub: 'اختر الفئة ثم النوع.',
    st2: 'الصور والوصف', st2sub: 'أضف صوراً حقيقية: تجذب مشترين أكثر.',
    st3: 'السعر والمكان', st3sub: 'راجع إعلانك ثم انشره.',
    deal: 'بيع أم إيجار؟', sale: 'بيع', rent: 'إيجار', kind: 'نوع العقار', surface: 'المساحة (م²، اختياري)',
    photos: 'الصور', photosN: '{n} / 6', titlePh: 'اختياري: وإلا فبداية الوصف', gallery: 'المعرض', camera: 'الكاميرا', main: 'الرئيسية',
    photoErr: 'فشل — اضغط لإعادة المحاولة', perm: 'اسمح بالوصول إلى الصور من إعدادات الهاتف.',
    permAv: 'اسمح بالوصول إلى الكاميرا أو الصور أو الميكروفون من إعدادات الهاتف.',
    vidL: 'فيديو (اختياري، دقيقتان كحد أقصى)', vidCam: 'تصوير', vidGal: 'معرض الفيديو', vidOk: 'تمت إضافة الفيديو', vidPrep: 'جارٍ تجهيز الفيديو…', vidSee: 'اضغط لمشاهدة الفيديو', vidDel: 'حذف الفيديو',
    vidHelp: 'فيديو قصير يُظهر سلعتك أفضل. 20 ميغابايت كحد أقصى بعد التخفيف.', vidBig: 'الفيديو كبير جداً (20 ميغابايت كحد أقصى). جرّب فيديو أقصر.',
    upVid: 'جارٍ إرسال الفيديو… {p}٪',
    animInfo: 'تفاصيل الحيوان', species: 'النوع', count: 'عدد الرؤوس', sex: 'الجنس', sx_m: 'ذكر', sx_f: 'أنثى', sx_mix: 'ذكور وإناث',
    age: 'العمر', ag_0: 'أقل من سنة', ag_1: 'من سنة إلى سنتين', ag_2: 'من 2 إلى 4 سنوات', ag_4: 'أكثر من 4 سنوات', breed: 'السلالة (اختياري)', breedPh: 'مثال: توابير، لادوم',
    addDet: 'إضافة تفاصيل (اختياري)', vehInfo: 'تفاصيل المركبة', detHelpVeh: 'اختياري: الماركة والسنة والكيلومترات تساعد المشترين.',
    elecInfo: 'تفاصيل الجهاز', detHelpElec: 'اختياري: الماركة والموديل والحالة تساعد المشترين.', detHelp: 'اختياري: الجنس والعمر والسلالة والتبريد لعيد الأضحى تساعد المشترين على الاختيار.', tabaski: 'مناسب لعيد الأضحى', errSpecies: 'اختر النوع.', errCount: 'حدد عدد الرؤوس.',
    voiceL: 'رسالة صوتية (اختياري، دقيقة كحد أقصى)', voiceRec: 'سجّل رسالة صوتية', voiceStop: 'إيقاف', voiceListen: 'استمع',
    voiceOk: 'تمت إضافة الرسالة الصوتية', voiceDel: 'حذف الرسالة الصوتية', voiceHelp: 'صف سلعتك في 30 ثانية بالحسانية أو العربية أو الفرنسية.',
    voiceErr: 'تعذّر تسجيل الرسالة. أعد المحاولة.', recDenied: 'اسمح بالميكروفون من إعدادات الهاتف.',
    moreMed: 'إضافة فيديو أو رسالة صوتية (اختياري)',
    voiceBig: 'الرسالة طويلة جداً: دقيقة واحدة كحد أقصى.', priceOpt: 'السعر مخفي: لن يظهر السعر على بطاقة الإعلان، ولم يعد إلزامياً.',
    title: 'العنوان (اختياري)', titleHelp: 'اتركه فارغاً: سنكتب عنواناً تلقائياً.', desc: 'الوصف',
    descPh: 'الحالة، اللون، الحي، سبب البيع…',
    price: 'السعر', unit: 'العملة', unitNew: 'الأوقية الجديدة', unitOld: 'الأوقية القديمة',
    eqNew: '= {v} أوقية جديدة', eqOld: '= {v} أوقية قديمة', nego: 'السعر قابل للنقاش', hidep: 'إخفاء السعر عن المشتري', priceS: 'السعر', negoS: 'قابل للنقاش', delivS: 'توصيل ممكن', hidepS: 'بدون سعر',
    city: 'المدينة', hood: 'الحي (اختياري)', hoodNkc: 'المقاطعة (اختياري)', near: 'معلم قريب (اختياري)', nearPh: 'مثلاً قرب المسجد…',
    deliv: 'التوصيل ممكن', delivNote: 'تفاصيل التوصيل (اختياري)',
    contactAt: 'سيتصل بك المشترون على الرقم', msgS: 'رسائل · دائماً', wa: 'واتساب', call: 'اتصال',
    preview: 'معاينة إعلانك',
    eCat: 'اختر فئة.', eDeal: 'اختر بيع أو إيجار.', eKind: 'اختر نوع العقار.',
    ePhotoImmo: 'أضف صورة واحدة على الأقل للعقار.', ePrice: 'اكتب السعر.', eUnit: 'اختر الأوقية الجديدة أو القديمة.',
    eContact: 'اترك وسيلة تواصل واحدة على الأقل.',
    upPh: 'جارٍ رفع الصور {i}/{n}…', upSave: 'جارٍ النشر…', upFail: 'تعذّر رفع بعض الصور. تحقق من الاتصال وأعد المحاولة.',
    needLogin: 'سجّل الدخول لنشر إعلان.', login: 'تسجيل الدخول / إنشاء حساب',
    restored: 'تم استرجاع المسودة', restart: 'البدء من جديد',
    eVerify: 'رقمك غير موثّق: 3 إعلانات منشورة كحد أقصى. وثّقه برسالة واتساب واحدة لتنشر بلا حدود.', verifyNow: 'توثيق رقمي',
    eTooMany: 'بلغت حد 60 إعلاناً في اليوم.', eNet: 'تعذّر الاتصال. تحقق من الشبكة وأعد المحاولة.',
    shareVia: 'شاركه عبر:', shopQ: 'تبيع بانتظام؟', shopP: 'اجمع إعلاناتك في متجر واحد.', shopGo: 'افتح متجرك مجاناً',
    okT: 'إعلانك منشور الآن!', okS: 'شاركه لتجد مشترياً أسرع.', fb: 'فيسبوك', wa: 'واتساب', shareMore: 'مشاركة أخرى',
    see: 'عرض إعلاني', share: 'مشاركة على واتساب', another: 'نشر إعلان آخر',
    open: 'فتح bi3li.net',
    editTitle: 'تعديل الإعلان', jump: 'اضغط على أحد الأشرطة للانتقال مباشرة إلى خطوة.', save: 'حفظ', saving: 'جارٍ الحفظ…',
    savedT: 'تم حفظ التعديلات!', back: 'العودة إلى إعلاناتي',
  },
};

// Types de biens immobiliers (mêmes identifiants que le site : SALE_KINDS / KINDS)
const KINDS = {
  sale: ['house', 'villa', 'duplex', 'land', 'apt', 'building', 'shop', 'farm'],
  rent: ['apt', 'house', 'villa', 'duplex', 'room', 'shop', 'office', 'warehouse', 'land'],
};

const digits = (v) => String(v || '').replace(/\D/g, '');
const ltr = (x) => '\u2066' + x + '\u2069'; // nombre lu de gauche à droite dans une phrase en arabe
const fmtN = (n) => Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ');
let photoKey = 0;

// ---------- Petits éléments du formulaire (définis hors de l'écran pour que le clavier ne se ferme pas à chaque lettre) ----------
const alignOf = (rtl) => (rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null);
const rowOf = (rtl) => (rtl ? { flexDirection: 'row-reverse' } : { flexDirection: 'row' });
// Choix dans une liste : un seul bouton montre la réponse, la liste s'ouvre en dessous (plus simple pour débuter)
const MONTHS = [['janvier', 'يناير'], ['février', 'فبراير'], ['mars', 'مارس'], ['avril', 'أبريل'], ['mai', 'مايو'], ['juin', 'يونيو'],
  ['juillet', 'يوليو'], ['août', 'أغسطس'], ['septembre', 'سبتمبر'], ['octobre', 'أكتوبر'], ['novembre', 'نوفمبر'], ['décembre', 'ديسمبر']];
const pad2 = (n) => String(n).padStart(2, '0');
const range = (from, to, f = (i) => String(i)) => Array.from({ length: to - from + 1 }, (_, i) => ({ v: f(from + i), fr: f(from + i), ar: f(from + i) }));

// Champ d'un véhicule (liste de choix, texte, nombre ou case à cocher)
const VehField = ({ f, d, update, lang, rtl, errors }) => {
  const ar = lang === 'ar';
  const al = alignOf(rtl);
  const row = rowOf(rtl);
  // Compteurs (chambres, salons, hol) : valeurs par défaut = minimum (0, 0, 0), enregistrées dans le brouillon
  useEffect(() => {
    if (f.type !== 'counters') return;
    const patch = {};
    f.items.forEach((it) => { if (d[it.k] === undefined || d[it.k] === '') patch[it.k] = String(it.min); });
    if (Object.keys(patch).length) update(patch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f.type]);
  const label = (ar ? f.label[1] : f.label[0]) + (ar ? ' (اختياري)' : ' (facultatif)');
  const err = errors[f.k] ? <Text style={[s.err, al]}>{errors[f.k]}</Text> : null;
  if (f.type === 'counters') {
    // Plusieurs compteurs sur une seule ligne : − valeur +
    return (
      <>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {f.items.map((it) => {
            const raw = d[it.k];
            const v = raw === undefined || raw === '' ? null : Number(raw);
            const set = (n) => update({ [it.k]: String(Math.max(it.min, Math.min(it.max, n))) });
            const shown = v === null ? '—' : v >= it.max ? `${v}+` : String(v);
            const itemLabel = ar ? it.label[1] : it.label[0];
            return (
              <View key={it.k} style={{ flex: 1, minWidth: 0, gap: 6 }}>
                <Text style={[s.help, { textAlign: 'center', fontWeight: '700', color: colors.text }]}>{itemLabel}</Text>
                <View style={s.stepBox}>
                  <Pressable onPress={() => set(v === null ? it.min : v - 1)} disabled={v !== null && v <= it.min} style={s.stepBtn} accessibilityLabel={`− ${itemLabel}`}>
                    <Text style={s.stepTxt}>−</Text>
                  </Pressable>
                  <Text style={s.stepVal}>{shown}</Text>
                  <Pressable onPress={() => set(v === null ? it.min : v + 1)} style={[s.stepBtn, s.stepBtnOn]} accessibilityLabel={`+ ${itemLabel}`}>
                    <Text style={[s.stepTxt, s.stepTxtOn]}>+</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
        {err}
      </>
    );
  }
  if (f.type === 'checks') {
    const sel = d[f.k] || [];
    return (
      <>
        <Label rtl={rtl}>{label}</Label>
        {f.opts.map((o) => {
          const on = sel.includes(o.v);
          return <Toggle key={o.v} rtl={rtl} label={ar ? o.ar : o.fr} value={on} onChange={() => update({ [f.k]: on ? sel.filter((x) => x !== o.v) : [...sel, o.v] })} />;
        })}
      </>
    );
  }
  if (f.type === 'check') return <Toggle rtl={rtl} label={label} value={!!d[f.k]} onChange={(v) => update({ [f.k]: v })} />;
  if (f.type === 'model') {
    // Modèles selon la marque choisie (liste déroulante), ou saisie libre (« Autre modèle », ou marque sans liste)
    const bk = f.bk || 'brand';                      // champ de la marque
    const mk = f.k;                                  // champ du modèle
    const ok = modelOtherKey(mk);                    // indicateur « modèle saisi à la main »
    const list = (f.models ? f.models(d) : MODELS[d[bk]]) || [];
    const other = !!d[ok] || (!!d[mk] && !list.includes(d[mk]));
    const opts = [...list.map((m) => ({ v: m, fr: mlab(m), ar: mlab(m) })), { v: '__other', fr: 'Autre modèle (je l’écris)', ar: 'موديل آخر (أكتبه)' }];
    return (
      <>
        <Label rtl={rtl}>{label}</Label>
        {!d[bk] ? (
          <Text style={[s.help, al]}>{ar ? 'اختر الماركة أولاً' : 'Choisissez d’abord la marque'}</Text>
        ) : list.length ? (
          <PickSheet value={other ? '__other' : d[mk]} options={opts} placeholder={ar ? 'اختر…' : 'Choisir…'} title={label} rtl={rtl} ar={ar}
            onPick={(v) => update(v === '__other' ? { [mk]: '', [ok]: true } : { [mk]: v, [ok]: false })} />
        ) : null}
        {(other || (!!d[bk] && !list.length)) && (
          <Field rtl={rtl} value={d[mk]} maxLength={30} placeholder={ar ? 'مثال: هايلكس' : 'Ex. : Hilux'} onChangeText={(v) => update({ [mk]: v })} style={{ marginTop: 8 }} />
        )}
        {err}
      </>
    );
  }
  // Marques (tous les champs « …brand ») : grille logo + nom, comme dans les filtres
  // Champ à ligne (comme la marque) : vignette + nom, écran de choix avec « Voir plus » au-delà de 6
  if (f.type === 'chips' && f.row && !/brand$/.test(f.k)) {
    const items = f.opts.map((o) => ({ id: o.v, label: ar ? o.ar : o.fr, img: o.img }));
    return (
      <>
        <Label rtl={rtl}>{label}</Label>
        <BrandPick rtl={rtl} ar={ar} label={label} placeholder={ar ? 'اختر…' : 'Choisir…'} value={d[f.k]} items={items}
          onPick={(v) => update({ [f.k]: d[f.k] === v ? '' : v })} />
        {err}
      </>
    );
  }
  if (f.type === 'chips' && /brand$/.test(f.k)) {
    // « Autre » ouvre un champ pour écrire la marque (comme le modèle)
    const ok = f.k + 'Other';
    const mk = f.k.replace(/brand$/, '') + 'model';
    const picked = d[f.k];
    const isOther = f.opts.some((o) => o.v === 'Autre') && (!!d[ok] || (!!picked && !f.opts.some((o) => o.v === picked)));
    const items = f.opts.map((o) => ({ id: o.v === 'Autre' ? '__other' : o.v, label: ar ? o.ar : o.fr }));
    return (
      <>
        <Label rtl={rtl}>{label}</Label>
        {(() => {
          const onPickBrand = (v) => {
            if (v === '__other') { update({ [f.k]: '', [ok]: true, [mk]: '', [modelOtherKey(mk)]: false }); return; }
            const on = !isOther && picked === v;
            update({ [f.k]: on ? '' : v, [ok]: false, [mk]: '', [modelOtherKey(mk)]: false });
          };
          // Voiture : une ligne marque (logo + nom) qui ouvre un écran de choix avec recherche
          return f.row
            ? <BrandPick rtl={rtl} ar={ar} label={label} placeholder={ar ? 'اختر الماركة' : 'Choisir la marque'}
                value={isOther ? '__other' : picked} items={items} onPick={onPickBrand} />
            : <BrandGrid rtl={rtl} value={isOther ? '__other' : picked} items={items} onPick={onPickBrand} />;
        })()}
        {isOther && <Field rtl={rtl} value={picked} maxLength={30} placeholder={ar ? 'اكتب الماركة' : 'Écrivez la marque'} onChangeText={(v) => update({ [f.k]: v })} style={{ marginTop: 8 }} />}
        {err}
      </>
    );
  }
  if (f.type === 'chips' && f.opts.length > 4) {
    return (
      <>
        <Label rtl={rtl}>{label}</Label>
        <PickSheet value={d[f.k]} options={f.opts} placeholder={ar ? 'اختر…' : 'Choisir…'} title={label} rtl={rtl} ar={ar}
          onPick={(v) => update(f.k === 'brand' ? { brand: v, model: '', modelOther: false } : { [f.k]: v })} />
        {err}
      </>
    );
  }
  if (f.type === 'chips') {
    return (
      <>
        <Label rtl={rtl}>{label}</Label>
        <View style={[row, { flexWrap: 'wrap', gap: 8 }]}>
          {f.opts.map((o) => {
            const on = d[f.k] === o.v;
            // Changer de marque efface le modèle, comme sur le site
            const press = () => update(f.k === 'brand' ? { brand: on ? '' : o.v, model: '', modelOther: false } : { [f.k]: on ? '' : o.v });
            return (
              <Pressable key={o.v} onPress={press} style={[s.chip, on && s.chipOn]}>
                <Text style={[s.chipTxt, on && s.chipTxtOn]}>{ar ? o.ar : o.fr}</Text>
              </Pressable>
            );
          })}
        </View>
        {err}
      </>
    );
  }
  if (f.type === 'date') {
    // Date : jour, mois et année à choisir dans des listes (pas de saisie au clavier)
    const [y, m, dd] = (d[f.k] || '').split('-');
    const now = new Date();
    const set = (part, v) => {
      const cur = { y: y || String(now.getFullYear()), m: m || pad2(now.getMonth() + 1), d: dd || pad2(now.getDate()) };
      cur[part] = part === 'y' ? v : pad2(v);
      update({ [f.k]: cur.y + '-' + cur.m + '-' + cur.d });
    };
    const ph = ar ? 'اختر' : 'Choisir';
    return (
      <>
        <Label rtl={rtl}>{label}</Label>
        <View style={[row, { gap: 8 }]}>
          <View style={{ flex: 1 }}><PickSheet value={dd ? String(+dd) : ''} options={range(1, 31)} placeholder={ar ? 'اليوم' : 'Jour'} title={label} rtl={rtl} ar={ar} onPick={(v) => set('d', v)} /></View>
          <View style={{ flex: 2 }}><PickSheet value={m ? String(+m) : ''} options={MONTHS.map((x, i) => ({ v: String(i + 1), fr: x[0], ar: x[1] }))} placeholder={ar ? 'الشهر' : 'Mois'} title={label} rtl={rtl} ar={ar} onPick={(v) => set('m', v)} /></View>
          <View style={{ flex: 1.3 }}><PickSheet value={y || ''} options={range(now.getFullYear(), now.getFullYear() + 1)} placeholder={ar ? 'السنة' : 'Année'} title={label} rtl={rtl} ar={ar} onPick={(v) => set('y', v)} /></View>
        </View>
        {err}
      </>
    );
  }
  if (f.type === 'time') {
    // Heure : heure et minutes (par pas de 5) dans des listes
    const [hh, mm] = (d[f.k] || '').split(':');
    const set = (part, v) => update({ [f.k]: part === 'h' ? pad2(v) + ':' + (mm || '00') : (hh || '08') + ':' + pad2(v) });
    return (
      <>
        <Label rtl={rtl}>{label}</Label>
        <View style={[row, { gap: 8 }]}>
          <View style={{ flex: 1 }}><PickSheet value={hh || ''} options={range(0, 23, pad2)} placeholder={ar ? 'الساعة' : 'Heure'} title={label} rtl={rtl} ar={ar} onPick={(v) => set('h', v)} /></View>
          <View style={{ flex: 1 }}><PickSheet value={mm || ''} options={range(0, 11, (i) => pad2(i * 5))} placeholder={ar ? 'الدقيقة' : 'Minute'} title={label} rtl={rtl} ar={ar} onPick={(v) => set('m', v)} /></View>
        </View>
        {err}
      </>
    );
  }
  if (f.type === 'note') return <Text style={[s.help, al, { marginTop: 4 }]}>{ar ? f.label[1] : f.label[0]}</Text>;
  const numeric = f.type === 'num' || f.numeric;
  return (
    <>
      <Label rtl={rtl}>{label}</Label>
      <Field rtl={rtl} value={d[f.k]} placeholder={f.ph} keyboardType={numeric ? 'number-pad' : 'default'} maxLength={f.len || (numeric ? 7 : 40)}
        onChangeText={(v) => update({ [f.k]: numeric ? digits(v) : v })} />
      {err}
    </>
  );
};

const Err = ({ errors, k, rtl }) => (errors[k] ? <Text style={[s.err, alignOf(rtl)]}>{errors[k]}</Text> : null);
const Label = ({ children, rtl }) => <Text style={[s.label, alignOf(rtl)]}>{children}</Text>;
const Chip = ({ on, label, onPress, color, icon }) => (
  <Pressable onPress={onPress} style={[s.chip, s.chipRow, on && { backgroundColor: color || colors.primary, borderColor: color || colors.primary }]}>
    {!!icon && <Ionicons name={icon} size={18} color={on ? '#fff' : (color || colors.primaryDark)} />}
    <Text style={[s.chipTxt, on && { color: '#fff' }]}>{label}</Text>
  </Pressable>
);
// Vidéo choisie : aperçu (image de la vidéo + ▶ pour la regarder), ou « préparation… » pendant la compression
function VideoPicked({ loading, uri, rtl, row, t, onDel }) {
  const [w, setW] = useState(0);
  if (loading) {
    return (
      <View style={[s.mediaRow, row, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} />
        <Text style={s.mediaOk}>{t('vidPrep')}</Text>
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && <View style={{ borderRadius: radius.m, overflow: 'hidden' }}><AdVideo url={uri} width={w} label={t('vidSee')} /></View>}
      <View style={[s.mediaRow, row]}>
        <IconText icon={CircleCheck} rtl={rtl} text={t('vidOk')} style={s.mediaOk} />
        <Pressable hitSlop={8} onPress={onDel}><Text style={s.linkDanger}>{t('vidDel')}</Text></Pressable>
      </View>
    </View>
  );
}

// Chaque champ prévient le formulaire quand on le touche (pour le faire remonter au-dessus du clavier,
// même quand le clavier est déjà ouvert et qu'on passe d'un champ des détails à l'autre)
let onAnyFieldFocus = null;
const Field = forwardRef(({ rtl, style, onFocus, ...props }, ref) => <TextInput returnKeyType="done" ref={ref} placeholderTextColor={colors.muted} {...props}
  onFocus={(e) => { onFocus?.(e); onAnyFieldFocus?.(); }} style={[s.input, alignOf(rtl), style]} />);
// Choix à cocher : un cadre avec la case et le libellé
const Toggle = ({ label, icon, iconColor = colors.whatsapp, value, onChange, rtl }) => (
  <Pressable onPress={() => onChange(!value)} style={[s.checkRow, rowOf(rtl)]}>
    <Ionicons name={value ? 'checkbox' : 'square-outline'} size={26} color={value ? colors.primary : colors.muted} />
    {!!icon && <Ionicons name={icon} size={22} color={iconColor} />}
    <Text style={[s.checkTxt, alignOf(rtl)]}>{label}</Text>
  </Pressable>
);

// Moyens de contact en 3 pastilles (comme le prix) : WhatsApp et appels au choix (cochés par défaut),
// messagerie Bi3li toujours active (pastille grisée, non modifiable)
const ContactBox = ({ d, update, t, rtl }) => (
  <View style={[rowOf(rtl), { gap: 6, flexWrap: 'wrap' }]}>
    <Pill on={d.wa} icon="logo-whatsapp" label={t('wa')} onPress={() => update({ wa: !d.wa })} />
    <Pill on={d.call} icon="call-outline" label={t('call')} onPress={() => update({ call: !d.call })} />
    <View style={[s.pill, s.pillFixed, rowOf(rtl), { alignItems: 'center', gap: 5 }]} accessibilityLabel={t('msgAlways')}>
      <Ionicons name="chatbubble-ellipses-outline" size={15} color={colors.muted} />
      <Text style={[s.pillTxt, { color: colors.muted }]} maxFontSizeMultiplier={1.2}>{t('msgS')}</Text>
    </View>
  </View>
);

// Bloc repliable encadré : un en-tête cliquable, le contenu s'ouvre dessous
const Fold = ({ title, open, onToggle, rtl, children, onLayout }) => (
  <View style={s.fold} onLayout={onLayout}>
    <Pressable onPress={onToggle} style={[s.foldHead, rowOf(rtl)]}>
      <Text style={[s.foldTitle, alignOf(rtl)]}>{title}</Text>
      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.primaryDark} />
    </Pressable>
    {open && <View style={s.foldBody}>{children}</View>}
  </View>
);
// Case à cocher en pastille (masquer le prix, négociable, livraison)
// Petite pastille à cocher (prix : à discuter, livraison, sans prix)
const Pill = ({ on, label, onPress, icon }) => (
  <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: !!on }} hitSlop={4} style={[s.pill, on && s.pillOn, icon && { flexDirection: 'row', alignItems: 'center', gap: 5 }]}>
    {!!icon && <Ionicons name={icon} size={15} color={on ? colors.primary : colors.muted} />}
    <Text style={[s.pillTxt, on && s.pillTxtOn]} maxFontSizeMultiplier={1.2}>{on ? '✓ ' : ''}{label}</Text>
  </Pressable>
);

// Annonce existante → formulaire (à partir de la copie « _d » gardée par le site, sinon des champs de l'annonce)
export function adToDraft(a) {
  const base = newDraft();
  const d0 = a._d || {};
  const pick = Object.fromEntries(Object.keys(base).filter((k) => d0[k] !== undefined && d0[k] !== null).map((k) => [k, d0[k]]));
  const d = { ...base, ...pick, step: 1 };
  d.cat = a.cat; d.title = a.title || ''; d.desc = a.desc || '';
  d.sub = (SUB_KEY[a.cat] && a[SUB_KEY[a.cat]]) || d0.sub || '';
  if (a.cat === 'covoit') d.sub = (a.trip && a.trip.type) || ''; // type de trajet : choisi à l'étape catégorie
  d.punit = a.punit === 'old' ? 'old' : 'new';
  d.price = String(a.punit === 'old' ? a.priceOld || a.price * 10 : a.price || '');
  d.nego = !!a.nego; d.hidep = !!a.hidep; d.city = a.city || d.city; d.hood = a.hood || ''; d.near = a.near || '';
  d.deliv = !!a.deliv; d.delivNote = a.delivNote || '';
  if (a.contacts) { d.wa = !!a.contacts.wa; d.call = !!a.contacts.call; d.msg = true; }
  // Véhicule : si l'annonce n'a pas le brouillon, on reprend les champs de l'annonce
  if (a.car) Object.entries({ brand: a.car.brand, model: a.car.model, vtype: a.car.vtype, color: a.car.color, seats: a.car.seats, doors: a.car.doors, year: a.car.year, km: a.car.km, fuel: a.car.fuel, gear: a.car.gear, cond: a.car.cond }).forEach(([k, v]) => { if (!d0[k] && v != null) d[k] = String(v); });
  if (a.veh) { const v = a.veh; Object.entries({ vbrand: v.brand, vmodel: v.model, vmtype: v.mtype, vcc: v.cc, vyear: v.year, vkm: v.km, vfuel: v.fuel, vseats: v.seats, vttype: v.ttype, vload: v.load, vbtype: v.btype, vpart: v.part, vcompat: v.compat, vservice: v.service, vhours: v.hours, vcond: v.cond }).forEach(([k, x]) => { if (!d0[k] && x != null) d[k] = String(x); }); if (!d0.vhome) d.vhome = !!v.home; if (!d0.vdriver) d.vdriver = !!v.driver; }
  if (a.dev) { const v = a.dev; Object.entries({ pbrand: v.brand, pmodel: v.model, pstorage: v.storage, pram: v.ram, pcond: v.cond, pcolor: v.color, pbatt: v.battery }).forEach(([k, x]) => { if (!d0[k] && x != null) d[k] = String(x); }); if (!d0.pdual && v.dual) d.pdual = v.dual; if (!d0.punlock && v.unlocked) d.punlock = v.unlocked; if (!d0.pincl && v.incl) d.pincl = v.incl; }
  if (a.mm) { const v = a.mm; Object.entries({ macc: v.acc, mbrand: v.brand, mmodel: v.model, msize: v.size, mres: v.res, msmart: v.smart, mpads: v.pads, mgames: v.games, mcpu: v.cpu, mram: v.ram, mstorage: v.storage, mstype: v.stype, mscreen: v.screen, mcompat: v.compat, mcond: v.cond }).forEach(([k, x]) => { if (!d0[k] && x != null) d[k] = String(x); }); if (!d0.pincl && v.incl) d.pincl = v.incl; }
  if (a.anim) { d.count = String(a.anim.count || 1); d.sex = a.anim.sex || ''; d.age = a.anim.age || ''; d.breed = a.anim.breed || ''; d.tabaski = !!a.anim.tabaski; }
  if (a.estate) { d.deal = a.estate.deal || d.deal; d.kind = a.estate.kind || d.kind; d.surface = a.estate.surface ? String(a.estate.surface) : d.surface; }
  ['surface', 'title', 'desc', 'hood', 'near', 'delivNote'].forEach((k) => { d[k] = d[k] == null ? '' : String(d[k]); });
  d.video = a.video || ''; d.voice = a.voice || ''; d.videoUri = ''; d.voiceUri = '';
  d.photos = (a.photos || []).map((url) => ({ key: 'p' + ++photoKey, url, status: 'ok', at: Date.now() }));
  Object.entries({ ...l3FromAd(a), ...l4FromAd(a), ...l5FromAd(a), ...l6FromAd(a) }).forEach(([k, v]) => { if (d0[k] === undefined || d0[k] === '' || (Array.isArray(d0[k]) && !d0[k].length)) d[k] = v; });
  return d;
}

// Modification : on garde tout ce que l'application ne sait pas encore modifier (vidéo, message vocal,
// détails de catégorie saisis sur le site…), et on remplace seulement ce que le formulaire contient.
const CAT_OBJ = ['estate', 'car', 'veh', 'home', 'anim', 'mm', 'fam', 'dev', 'bty', 'trip', 'mo', 'job', 'serv'];
function mergeAd(orig, ad) {
  const keep = { ...orig };
  ['id', 'owner', 't', 'status', 'sv', 'seller', 'phone', 'shop', 'edited', 'modAt'].forEach((k) => delete keep[k]);
  if (orig.cat !== ad.cat) CAT_OBJ.forEach((k) => delete keep[k]);
  const out = { ...keep, ...ad };
  if (orig.cat === ad.cat) {
    if (ad.estate) out.estate = { ...(orig.estate || {}), ...ad.estate, eq: orig.estate?.eq || [], pub: orig.estate?.pub || 'owner' };
    if (ad.car) out.car = { ...(orig.car || {}), ...ad.car };
  }
  if (orig.stype) out.stype = orig.stype;
  if (ad.punit !== 'old') delete out.priceOld;
  out._d = { ...(orig._d || {}), ...ad._d, stype: orig._d?.stype || ad._d.stype, pub: orig._d?.pub || ad._d.pub, eq: orig._d?.eq || ad._d.eq };
  return out;
}

// Indicateur « modèle saisi à la main » : modelOther pour la voiture, pmodelOther / mmodelOther pour l'électronique
const modelOtherKey = (mk) => (mk === 'model' ? 'modelOther' : mk + 'Other');

export default function AdForm({ editAd = null, adminTarget = null }) {
  const [vidLoading, setVidLoading] = useState(false); // vidéo en cours de préparation
  // Catégorie proposée d'après le titre ou la description (tant qu'aucune catégorie n'est choisie)
  const [catSug, setCatSug] = useState(null);
  const [photoSug, setPhotoSug] = useState(null); // proposition faite à partir de la photo principale
  const aiCalls = useRef(0);
  // Boutons Publier / Aperçu au-dessus des boutons du téléphone quand le formulaire est un écran à part
  // (modifier une annonce, admin) ; dans l'onglet « Déposer », la barre d'onglets s'en charge.
  const safeBottom = useSafeAreaInsets().bottom;
  const inTab = (usePathname() || '').startsWith('/deposer');
  const footPad = inTab ? 12 : Math.max(40, safeBottom + 12); // dans l'onglet : boutons plus bas, sans la place du bouton jaune
  // Android : l'écran ne se réduit pas avec le clavier ; on ajoute sa hauteur en bas de la page
  // (seulement pendant qu'il est ouvert) pour pouvoir faire remonter les derniers champs au-dessus.
  const kbA = useKbHeight();
  const kbARef = useRef(0); kbARef.current = kbA; // lu dans les minuteries (valeur toujours à jour)
  // (revealField est déclarée plus bas : les fonctions sont connues dans tout le composant)
  useEffect(() => {
    onAnyFieldFocus = () => [200, 500, 850].forEach((ms) => setTimeout(revealField, ms));
    return () => { onAnyFieldFocus = null; };
  });
  const editing = !!editAd;
  const admin = !!adminTarget; // publication pour un autre compte (administrateur) : rien n'est gardé comme brouillon
  const { user } = useAuth();
  const { lang, rtl } = useLang();
  const t = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replace('{' + a + '}', b), D[lang][k] ?? k);
  const L = lang === 'ar' ? 1 : 0;
  const ar = lang === 'ar';

  const [d, setD] = useState(null);         // brouillon
  const [restored, setRestored] = useState(false);
  const [askClear, setAskClear] = useState(false); // confirmation centrée avant de vider l'annonce
  const [errors, setErrors] = useState({});
  const [detOpen, setDetOpen] = useState(false); // détails de catégorie (fin de l'étape 3, comme sur le site)
  const [moreOpen, setMoreOpen] = useState(false); // vidéo et message vocal repliés à l'étape 2
  const [descH, setDescH] = useState(44);          // hauteur de la description : elle grandit avec le texte
  const [kbOpen, setKbOpen] = useState(false);     // clavier ouvert
  const [previewOpen, setPreviewOpen] = useState(false);
  const [triedPub, setTriedPub] = useState(false); // bordure rouge sur les obligatoires seulement après un essai de publication
  const fref = useRef({});                          // champs de saisie (pour Précédent / Suivant)
  const curF = useRef(null);                        // champ en cours de saisie
  const kbTop = useRef(0);                          // haut du clavier (coordonnées écran)
  const offY = useRef(0);                           // position de défilement de la page
  const descWrap = useRef(null);                    // bloc de la description (mesuré pour le défilement)
  const pos = useRef({ pres: 0, desc: 0, price: 0 }); // positions dans la page (onLayout), pour remonter le champ
  const foldY = useRef({ more: 0, anim: 0, det: 0 }); // position des blocs repliables (onLayout)
  // Quand un bloc repliable s'ouvre, sa tête remonte en haut de l'écran pour voir le contenu
  function revealFold(k) { setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, foldY.current[k] - 12), animated: true }), 50); }
  // Retour dans l'appli (après l'avoir quittée) : le clavier se rouvre tout seul sur le même champ,
  // qui est déjà bien placé ; on ne fait rien remonter pendant 1,5 s (sinon le champ montait trop haut).
  const resumedAt = useRef(0);
  useEffect(() => {
    let st = AppState.currentState;
    const sub = AppState.addEventListener('change', (n) => { if (st !== 'active' && n === 'active') resumedAt.current = Date.now(); st = n; });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', (e) => {
      setKbOpen(true); kbTop.current = e.endCoordinates.screenY;
      if (Date.now() - resumedAt.current < 1500) return;
      [0, 150, 350, 600].forEach((ms) => setTimeout(revealField, ms));
    });
    const b = Keyboard.addListener('keyboardDidHide', () => setKbOpen(false));
    return () => { a.remove(); b.remove(); };
  }, []);
  const [busy, setBusy] = useState('');     // texte du bouton pendant la publication
  const [done, setDone] = useState(null);   // annonce publiée
  const [plateFor, setPlateFor] = useState(null); // véhicules : photo dont on cache la plaque (hook avant tout « return »)
  const pending = useRef({});               // envois de photos en cours (clé → promesse)
  const urls = useRef({});                  // adresses des photos déjà envoyées (clé → /api/media/ID)
  const scroll = useRef(null);
  const subY = useRef(0);              // position des sous-catégories dans la page (étape 1)
  const pendingSub = useRef(false);    // vrai : on vient de choisir une catégorie avec des sous-catégories
  // Quand les sous-catégories apparaissent, la page descend jusqu'à elles
  const onSubLayout = (e) => {
    subY.current = e.nativeEvent.layout.y;
    if (pendingSub.current) {
      pendingSub.current = false;
      scroll.current?.scrollTo({ y: Math.max(0, subY.current - 12), animated: true });
    }
  };

  // Mise à jour du brouillon (+ sauvegarde sur le téléphone)
  const update = (patch) => setD((prev) => {
    const n = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
    if (!editing && !admin) saveDraft(n); // en modification, rien n'est gardé comme brouillon
    return n;
  });
  const setPhoto = (key, patch) => update((p) => ({ ...p, photos: p.photos.map((x) => (x.key === key ? { ...x, ...patch } : x)) }));

  // ---------- Envoi d'une photo (1 nouvel essai automatique en cas d'échec) ----------
  function startUpload(item) {
    setPhoto(item.key, { status: 'up' });
    const run = async (tries) => {
      try {
        const url = await uploadPhoto(item);
        urls.current[item.key] = url;
        setPhoto(item.key, { url, status: 'ok', at: Date.now() });
        return url;
      } catch (e) {
        if (tries > 0 && e.code !== 'limit') return run(tries - 1);
        setPhoto(item.key, { status: 'err' });
        throw e;
      }
    };
    const pr = run(1);
    pending.current[item.key] = pr;
    pr.catch(() => {}).finally(() => { if (pending.current[item.key] === pr) delete pending.current[item.key]; });
    return pr;
  }

  useEffect(() => {
    if (editing) { const dd = adToDraft(editAd); setD(dd); setDetOpen(detailsFilled(dd)); setMoreOpen(!!(dd.title || dd.video || dd.voice)); return; }
    if (admin) {
      // جلب البائعين : l'annonce trouvée sur les réseaux (titre, prix, description, photos) pré-remplit le formulaire
      const it = adminTarget.item;
      if (it && (it.title || it.desc || it.price || it.cat || (adminTarget.photos || []).length)) {
        const dd = adToDraft({ ...it, price: Number(it.price) || 0, photos: adminTarget.photos || [] });
        if (!it.price) dd.price = '';
        if (!it.cat) dd.cat = '';
        dd.wa = true; dd.call = true; dd.msg = true;
        setD(dd); setDetOpen(detailsFilled(dd)); setMoreOpen(!!dd.title);
        return;
      }
      setD({ ...newDraft(), wa: true, call: true }); return;
    }
    loadDraft().then(({ draft, restored: r }) => {
      draft.photos = draft.photos.map((p) => ({ ...p, key: p.key || 'p' + ++photoKey }));
      if (!draft.city && user?.city) draft.city = user.city; // ville du compte par défaut
      if (!editing) { draft.nego = false; draft.wa = true; draft.call = true; draft.msg = true; draft.punit = 'new'; } // les 3 contacts cochés (le bouton « à discuter » a été retiré) ; prix en nouvelles ouguiya
      setDetOpen(detailsFilled(draft));
      setMoreOpen(!!(draft.title || draft.video || draft.voice || draft.videoUri || draft.voiceUri));
      setD(draft);
      setRestored(r && (draft.cat || draft.photos.length > 0));
      draft.photos.filter((p) => p.status === 'todo').forEach((p) => setTimeout(() => startUpload(p), 0));
    });
  }, []);

  useEffect(() => {
    if (!d || d.cat) { setCatSug(null); return undefined; }
    const local = suggestLocal(d.title, d.desc);
    if (local) { setCatSug(local); return undefined; }
    setCatSug(null);
    // Pas de mot connu : l'IA, après une pause dans la frappe, 3 fois au plus par annonce
    if (((d.title || '') + (d.desc || '')).trim().length < 6 || aiCalls.current >= 3) return undefined;
    const id = setTimeout(() => { aiCalls.current += 1; suggestCat(d.title, d.desc).then((r) => setCatSug(r)); }, 1500);
    return () => clearTimeout(id);
  }, [d?.title, d?.desc, d?.cat]);
  if (!d) return <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />;

  const al = alignOf(rtl);
  const row = rowOf(rtl);

  // Partage après publication : WhatsApp et Facebook côte à côte, puis le menu de partage du téléphone (Messenger, SMS, TikTok…)
  const shareRow = (ad, link) => {
    const msg = ad.title + '\n' + priceText(ad, lang) + '\n' + link + '\n\n' + brandLine(lang);
    return (
      <>
        <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap: 10, width: '100%', marginTop: 10 }}>
          <Pressable style={[s.okBtn, s.okHalf, { backgroundColor: '#25D366' }]} onPress={() => Linking.openURL('https://wa.me/?text=' + encodeURIComponent(msg))}>
            <Ionicons name="logo-whatsapp" size={24} color="#fff" />
            <Text style={[s.okBtnTxt, { color: '#fff' }]}>{t('wa')}</Text>
          </Pressable>
          <Pressable style={[s.okBtn, s.okHalf, { backgroundColor: '#1877F2' }]} onPress={() => Linking.openURL('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link))}>
            <Ionicons name="logo-facebook" size={24} color="#fff" />
            <Text style={[s.okBtnTxt, { color: '#fff' }]}>{t('fb')}</Text>
          </Pressable>
        </View>
        <Pressable style={[s.okBtn, s.okOutline]} onPress={() => Share.share({ message: msg }).catch(() => {})}>
          <ShareArrow size={20} color={colors.text} />
          <Text style={[s.okBtnTxt, { color: colors.text, fontSize: 15, fontWeight: '700' }]}>{t('shareMore')}</Text>
        </Pressable>
      </>
    );
  };

  // ---------- Pas connecté ----------
  if (!user) {
    return (
      <View style={s.center}>
        <SiteLogo />
        <Text style={s.centerTxt}>{t('needLogin')}</Text>
        <Pressable style={s.btnMain} onPress={() => router.push('/connexion')}><Text style={s.btnMainTxt}>{t('login')}</Text></Pressable>
      </View>
    );
  }

  // ---------- Modification enregistrée ----------
  if (done && editing) {
    const link = 'https://bi3li.net/?annonce=' + done.id;
    // Mêmes boutons que après une publication : WhatsApp, voir, retour
    return (
      <ScrollView contentContainerStyle={s.center}>
        <Badge as={CircleCheck} size={80} />
        <Text style={s.okT}>{t('savedT')}</Text>
        {shareRow(done, link)}
        <Pressable style={[s.okBtn, { backgroundColor: colors.primary }]} onPress={() => { adCache.set(done.id, done); router.replace('/annonce/' + done.id); }}>
          <Ionicons name="eye-outline" size={22} color="#fff" />
          <Text style={[s.okBtnTxt, { color: '#fff' }]}>{t('see')}</Text>
        </Pressable>
        <Pressable style={[s.okBtn, { backgroundColor: '#F0B93A' }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back-outline" size={22} color={colors.primaryDark} />
          <Text style={[s.okBtnTxt, { color: colors.primaryDark }]}>{t('back')}</Text>
        </Pressable>
      </ScrollView>
    );
  }

  // ---------- Annonce publiée ----------
  if (done) {
    const link = 'https://bi3li.net/?annonce=' + done.id;
    const msg = done.title + '\n' + priceText(done, lang) + '\n' + link + '\n\n' + brandLine(lang);
    const circle = { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' };
    return (
      <ScrollView contentContainerStyle={[s.center, { gap: 14, paddingTop: 30 }]}>
        <Badge as={CircleCheck} size={80} />
        <Text style={s.okT}>{t('okT')}</Text>
        <Text style={s.centerTxt}>{t('okS')}</Text>
        <Text style={[s.centerTxt, { fontSize: 13, marginTop: 10 }]}>{t('shareVia')}</Text>
        <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', gap: 16, justifyContent: 'center' }}>
          <Pressable accessibilityLabel={t('wa')} style={[circle, { backgroundColor: '#25D366' }]} onPress={() => Linking.openURL('https://wa.me/?text=' + encodeURIComponent(msg))}>
            <Ionicons name="logo-whatsapp" size={26} color="#fff" />
          </Pressable>
          <Pressable accessibilityLabel={t('fb')} style={[circle, { backgroundColor: '#1877F2' }]} onPress={() => Linking.openURL('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link))}>
            <Ionicons name="logo-facebook" size={26} color="#fff" />
          </Pressable>
          <Pressable accessibilityLabel={t('shareMore')} style={[circle, { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }]} onPress={() => Share.share({ message: msg }).catch(() => {})}>
            <Ionicons name="share-social-outline" size={24} color={colors.text} />
          </Pressable>
        </View>
        <Pressable style={[s.okBtn, { backgroundColor: colors.primary, width: '100%', marginTop: 8 }]} onPress={() => { adCache.set(done.id, done); router.push('/annonce/' + done.id); }}>
          <Text style={[s.okBtnTxt, { color: '#fff' }]}>{t('see')}</Text>
        </Pressable>
        {!user?.shop && (
          <Pressable style={{ width: '100%', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 14, flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 12 }} onPress={() => { adCache.set(done.id, done); router.push('/boutique'); }}>
            <View style={{ flex: 1, alignItems: rtl ? 'flex-end' : 'flex-start' }}>
              <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, textAlign: rtl ? 'right' : 'left' }}>{t('shopQ')}</Text>
              <Text style={{ fontSize: 13, color: colors.muted, marginTop: 2, textAlign: rtl ? 'right' : 'left' }}>{t('shopP')}</Text>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.primary, marginTop: 6, textAlign: rtl ? 'right' : 'left' }}>{t('shopGo')} {rtl ? '←' : '→'}</Text>
            </View>
            <Ionicons name="storefront-outline" size={28} color={colors.primary} />
          </Pressable>
        )}
        <Pressable style={[s.okBtn, { width: '100%', borderWidth: 1.5, borderColor: colors.primary, backgroundColor: 'transparent' }]} onPress={() => setDone(null)}>
          <Text style={[s.okBtnTxt, { color: colors.primary }]}>{t('another')}</Text>
        </Pressable>
      </ScrollView>
    );
  }

  // ---------- Titre automatique (si le vendeur n'en écrit pas) ----------
  function autoTitle() {
    const c = catById(d.cat);
    if (d.cat === 'immo' && d.kind) return KIND_L[d.kind][L] + ' ' + (d.deal === 'rent' ? t('rent') : t('sale')).toLowerCase();
    // Sans titre saisi : la sous-catégorie (sinon la catégorie)
    const sub = (subsOf(d.cat).find((x) => x.id === d.sub) || {})[lang] || '';
    return sub || (c ? c[lang] : '');
  }

  // ---------- Vérification de chaque étape ----------
  function collect(step) {
    const e = {};
    if (step === 1) {
      if (!d.cat) e.cat = t('eCat');
      else if (d.cat === 'anim' && !d.sub) e.cat = t('errSpecies');
      else if (d.cat === 'auto' && !d.sub) e.cat = lang === 'ar' ? VEH_ERR.errVkind[1] : VEH_ERR.errVkind[0];
      else if ((d.cat === 'phone' || d.cat === 'multi') && !d.sub) e.cat = ELEC_ERR.errDtype[lang === 'ar' ? 1 : 0];
      else if ((d.cat === 'job' || d.cat === 'serv') && !d.sub) e.cat = T3(d.cat === 'job' ? 'errOffer' : 'errSsub', lang === 'ar');
      else if ((d.cat === 'mode' || d.cat === 'beaute' || d.cat === 'maison') && !d.sub) e.cat = T3('errHsub', lang === 'ar');
      else if (d.cat === 'menager' && !d.sub) e.cat = T3('errHitem', lang === 'ar');
      else if ((d.cat === 'fam' || d.cat === 'alim' || d.cat === 'equip') && !d.sub) e.cat = T3('errHsub', lang === 'ar');
      // Sous-catégorie obligatoire partout où il y a une liste (« Autre » existe dans la liste ou est ajouté)
      else if (d.cat !== 'immo' && subsOf(d.cat).length > 0 && !d.sub) e.cat = lang === 'ar' ? 'اختر الفئة الفرعية (أو «أخرى»).' : 'Choisissez un type (ou « Autre »).';
      if (d.cat === 'immo') {
        if (!d.deal) e.deal = t('eDeal');
        else if (!d.kind || !KINDS[d.deal].includes(d.kind)) e.kind = t('eKind');
      }
    }
    if (step === 2 && (d.photos.length === 0 && !d.videoUri && !d.video)) e.photos = d.cat === 'immo' ? t('ePhotoImmo') : t('ePhotoAny');
    if (step === 3 && d.cat === 'anim' && !(+digits(d.count) > 0)) e.count = t('errCount');
    if (step === 3) Object.assign(e, detailErrors(d, lang === 'ar'));
    if (step === 3) {
      // Prix facultatif : sans prix, la fiche affiche « Contactez le vendeur pour le prix ».
      // L'unité n'est demandée que si un prix est écrit.
      if (!d.hidep && +digits(d.price) > 0 && d.punit !== 'old' && d.punit !== 'new') e.punit = t('eUnit');
    }
    return e;
  }
  function check(step) {
    const e = collect(step);
    setErrors(e);
    return Object.keys(e).length === 0;
  }
  // Formulaire sur une seule page : toutes les étapes d'un coup
  function checkAll() {
    const e = { ...collect(1), ...collect(2), ...collect(3) };
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  // Catégories qui ont un écran de choix : sous-catégories, ou vente/location + type pour l'immobilier
  const hasSub = (c) => c === 'immo' || subsOf(c).length > 0;

  // Choisir une sous-catégorie (ou « Tous ») : on reste sur la grille, le choix est entouré ; « Suivant » passe à l'étape 2
  function pickSub(id) { update({ sub: id }); }

  // Précédent / Suivant entre les champs de saisie (dans l'ordre de la page)
  const FIELD_ORDER = ['desc', 'price', 'hood', 'title'];
  function stepField(dir) {
    const i = FIELD_ORDER.indexOf(curF.current);
    for (let j = i + dir; j >= 0 && j < FIELD_ORDER.length; j += dir) {
      const r = fref.current[FIELD_ORDER[j]];
      if (r) { r.focus(); return; }
    }
    Keyboard.dismiss();
  }

  // Le champ en cours de saisie remonte au-dessus du clavier s'il est caché
  function revealField() {
    // Le champ réellement en cours de saisie : les champs des détails (année, km, marque…)
    // n'appellent pas focusedOn ; sans ça, on remontait vers l'ancien champ (la description).
    const cur = TextInput.State?.currentlyFocusedInput?.();
    if (cur) {
      const known = Object.keys(fref.current).find((k) => fref.current[k] === cur);
      curF.current = known || '_other';
      // Prix et description : on passe par la mesure à l'écran (qui tient compte du clavier), comme les détails ;
      // l'ancienne position « onLayout » les remontait sans tenir compte du clavier, qui les cachait.
      if (!known || known === 'price' || known === 'desc') {
        // Position du champ à l'écran (measureInWindow marche sur Android et iPhone ; measureLayout
        // vers la page échouait sans rien dire sur Android). On le fait remonter vers le haut de la
        // zone visible, sous l'en-tête et le bandeau (≈ 190 px du haut de l'écran).
        if (cur.measureInWindow) {
          cur.measureInWindow((x, y, w, h) => {
            if (!(h > 0)) return;
            const keyTop = Platform.OS === 'android' && kbARef.current > 0 ? Dimensions.get('window').height - kbARef.current : (kbTop.current || Dimensions.get('window').height);
            if (y + h + 16 <= keyTop && y >= 150) return; // déjà visible au-dessus du clavier
            // Caché par le clavier : on remonte juste assez pour que le champ soit posé au-dessus
            // du clavier (pas tout en haut de l'écran). Caché sous l'en-tête : on le redescend.
            const delta = y < 150 ? y - 190 : (y + h + 40) - keyTop;
            scroll.current?.scrollTo({ y: Math.max(0, offY.current + delta), animated: true });
          });
        }
        return;
      }
    }
    // Position connue par onLayout (plus fiable que la mesure native sur ce champ)
    if (curF.current === 'desc') { scroll.current?.scrollTo({ y: Math.max(0, pos.current.pres + pos.current.desc - 120), animated: true }); return; }
    if (curF.current === 'price') { scroll.current?.scrollTo({ y: Math.max(0, pos.current.price - 120), animated: true }); return; }
    // Le champ en cours remonte à 120 px du haut de la zone visible : il reste au-dessus du clavier
    const input = curF.current === 'desc' && descWrap.current ? descWrap.current : fref.current[curF.current];
    const host = scroll.current ? findNodeHandle(scroll.current) : null;
    // measureLayout n'est plus appelé : la bibliothèque du clavier remonte déjà le champ en cours (KeyboardScroll)
    if (!input || !host) return;
  }
  function focusedOn(k) { curF.current = k; [150, 450, 800].forEach((ms) => setTimeout(revealField, ms)); }

  // Photos : une feuille « Galerie / Appareil photo » s'ouvre au clic
  function askPhotos() {
    ask(t('addPhS'), undefined, [
      { text: t('gallery'), onPress: () => addPhotos('library') },
      { text: t('camera'), onPress: () => addPhotos('camera') },
      { text: t('cancelL'), style: 'cancel' },
    ]);
  }

  function acceptSug() {
    const g = catSug; if (!g) return;
    if (g.cat === 'immo' && !g.kind) { update({ cat: 'immo', sub: '', deal: g.deal || 'sale', kind: '' }); setTimeout(openCat, 50); return; }
    update({ cat: g.cat, sub: g.sub || '', deal: g.deal || '', kind: g.kind || '', ctype: g.cat === 'covoit' ? g.sub || '' : '' });
    setErrors((e) => ({ ...e, cat: undefined, deal: undefined, kind: undefined }));
  }
  // Une seule page : la catégorie s'ouvre sur sa propre page ; le choix revient ici
  function openCat() {
    setCatCallback((c) => { update(c); setErrors((e) => ({ ...e, cat: undefined, deal: undefined, kind: undefined })); });
    router.push({ pathname: '/choisir-categorie', params: { cat: d.cat || '', sub: d.sub || '', deal: d.deal || '', kind: d.kind || '' } });
  }

  // Vidéo : caméra ou galerie → fichier gardé sur le téléphone, envoyé à la publication
  // Pendant le choix et la préparation (compression) de la vidéo : indicateur « préparation… »
  async function addVideo(source) {
    setVidLoading(true);
    try {
      const v = await pickVideo(source);
      if (v) update({ videoUri: v.uri, video: '' });
    } catch (e) {
      if (e.code === 'permission') notify(t('permAv'));
    } finally { setVidLoading(false); }
  }

  function go(step) {
    if (step > d.step && !check(d.step)) {
      return;
    }
    setErrors({});
    update({ step });
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  // ---------- Photos ----------
  async function addPhotos(source) {
    try {
      const list = await pickPhotos(source, MAX_PHOTOS - d.photos.length);
      if (!list.length) return;
      const items = list.map((p) => ({ ...p, key: 'p' + ++photoKey, status: 'up', url: null }));
      // Première photo, catégorie pas encore choisie : on propose catégorie, type, marque et modèle (petite photo, peu coûteuse)
      if (!d.photos.length && !d.cat && items[0]) {
        preparePhoto(items[0], 512, 0.6).then((img) => suggestFromPhoto(img)).then((g) => { if (g) setPhotoSug(g); }).catch(() => {});
      }
      update((p) => ({ ...p, photos: [...p.photos, ...items].slice(0, MAX_PHOTOS) }));
      setErrors((e) => ({ ...e, photos: undefined }));
      items.forEach((it) => setTimeout(() => startUpload(it), 0));
    } catch (e) {
      if (e.message === 'permission') notify(t('perm'));
    }
  }
  // Applique la proposition de la photo, seulement si la catégorie n'a pas été choisie entre-temps
  function applyPhotoSug() {
    const g = photoSug;
    setPhotoSug(null);
    if (!g || d.cat) return;
    const patch = { cat: g.cat, sub: g.sub };
    if (g.cat === 'auto') Object.assign(patch, { brand: g.brand, model: g.model, modelOther: false });
    if (g.cat === 'phone') Object.assign(patch, { pbrand: g.brand, pmodel: g.model });
    update(patch);
  }
  // Véhicules : cacher la plaque d'une photo (autocollant Bi3li), puis renvoyer la nouvelle photo
  async function applyPlate(r) {
    const p = plateFor;
    try {
      const np = await hidePlate(p, r);
      const item = { ...np, key: 'p' + ++photoKey, status: 'up', url: null, plate: true };
      update((x) => ({ ...x, photos: x.photos.map((q) => (q.key === p.key ? item : q)) }));
      setPlateFor(null);
      setTimeout(() => startUpload(item), 0);
    } catch (e) { throw e; } // message affiché dans la fenêtre (une alerte serait cachée derrière)
  }
  const removePhoto = (key) => update((p) => ({ ...p, photos: p.photos.filter((x) => x.key !== key) }));
  const makeMain = (key) => update((p) => {
    const i = p.photos.findIndex((x) => x.key === key);
    if (i <= 0) return p;
    const ph = [...p.photos]; const [x] = ph.splice(i, 1); ph.unshift(x);
    return { ...p, photos: ph };
  });

  // ---------- Construction de l'annonce (même format que le site) ----------
  function buildAd(photoUrls, video, voice) {
    const p = +digits(d.price);
    const ad = {
      punit: d.punit === 'old' ? 'old' : 'new',
      priceOld: d.punit === 'old' ? p : undefined,
      title: (d.title.trim() || autoTitle()).slice(0, 70),
      tauto: !d.title.trim(), // titre écrit automatiquement : les cartes et la fiche ne l'affichent pas comme un titre
      cat: d.cat,
      price: d.punit === 'old' ? Math.round(p / 10) : p,
      city: d.city, hood: d.hood.trim(), near: d.near.trim(),
      nego: !!d.nego, hidep: !!d.hidep || !(p > 0), deliv: !!d.deliv, delivNote: d.deliv ? d.delivNote.trim() : '',
      desc: d.desc.trim(), photos: photoUrls,
      video: video || '', voice: voice || '', // vidéo et message vocal, comme sur le site (vide = rien)
      contacts: { wa: !!d.wa, call: !!d.call, msg: true }, // la messagerie Bi3li reste toujours ouverte
      stype: 'part',
    };
    if (d.sub && SUB_KEY[d.cat]) ad[SUB_KEY[d.cat]] = d.sub; // sous-catégorie : même champ que sur le site
    Object.assign(ad, detailAdObject(d));
    if (d.cat === 'anim') ad.anim = { species: d.sub, count: +digits(d.count) || 1, sex: d.sex, age: d.age, breed: d.breed.trim(), tabaski: !!d.tabaski && d.sub !== 'volaille' && d.sub !== 'autre', delivery: !!d.deliv };
    // Copie du formulaire pour pouvoir modifier l'annonce plus tard sur le site (sans la vidéo ni le vocal, trop lourds)
    const { photos, step, voice: _v, voiceUri, video: _vid, videoUri, ...rest } = d;
    ad._d = { ...rest, price: digits(d.price), eq: [], pub: 'owner', stype: 'part' };
    return ad;
  }

  // ---------- Publication ----------
  async function publish() {
    if (busy) return;
    if (ONE_SCREEN ? !checkAll() : !check(3)) { if (ONE_SCREEN) { setTriedPub(true); setDetOpen(true); notify(t('eFix')); } return; }
    try {
      // 1) photos : on relance celles qui ont échoué, puis on attend celles en cours
      d.photos.filter((p) => p.status === 'err' || p.status === 'todo').forEach((p) => startUpload(p));
      const total = d.photos.length;
      const keys = d.photos.map((p) => p.key);
      while (keys.some((k) => pending.current[k])) {
        const left = keys.filter((k) => pending.current[k]).length;
        setBusy(t('upPh', { i: total - left, n: total }));
        await Promise.race(keys.filter((k) => pending.current[k]).map((k) => pending.current[k].catch(() => null)));
      }
      const list = d.photos.map((p) => urls.current[p.key] || p.url);
      if (list.some((u) => !u)) { setBusy(''); notify(t('upFail')); return; }

      // 2) vidéo (envoyée par morceaux) et message vocal (déjà sur le téléphone)
      let video = d.video || '';
      if (d.videoUri) {
        setBusy(t('upVid', { p: 0 }));
        try {
          video = await uploadVideo(d.videoUri, (p) => setBusy(t('upVid', { p })));
        } catch (e) {
          if (e.code === 'big') { notify(t('vidBig')); return; }
          throw e;
        }
      }
      let voice = d.voice || '';
      if (d.voiceUri) {
        try {
          voice = await voiceDataUrl(d.voiceUri);
        } catch (e) {
          if (e.code === 'voiceBig') { notify(t('voiceBig')); return; }
          throw e;
        }
      }

      // 3) annonce
      setBusy(t('upSave'));
      if (editing) {
        setBusy(t('saving'));
        const r = await api.updateAd(editAd.id, mergeAd(editAd, buildAd(list, video, voice)));
        const saved = { ...editAd, ...r.ad };
        adCache.set(saved.id, saved);
        invalidateAds();
        setDone(saved);
        return;
      }
      if (admin) {
        const ad = buildAd(list, video, voice);
        const r = adminTarget.kind === 'prospect'
          ? await api.adminProspectPublish(adminTarget.id, ad)
          : await api.adminPublish({ phone: adminTarget.phone, name: adminTarget.name, verify: adminTarget.verify, ad });
        invalidateAds();
        adminTarget.onDone?.(r);
        return;
      }
      const r = await api.publish(buildAd(list, video, voice));
      invalidateAds();
      saveLast(d);
      await clearDraft();
      const last = { city: d.city, hood: d.hood, wa: d.wa, call: d.call, msg: d.msg };
      setD(newDraft(last));
      setRestored(false);
      setDone(r.ad);
    } catch (e) {
      const ar = lang === 'ar';
      const msg = e.code === 'verify_needed' ? t('eVerify') : e.code === 'too_many' ? t('eTooMany')
        : e.code === 'team_off' ? (ar ? 'هذا البائع رفض أن يُنشر له من طرف الفريق.' : 'Ce vendeur a refusé que l’équipe publie pour lui.')
        : e.code === 'not_yours' ? (ar ? 'لا يمكن النشر لهذا الحساب.' : 'Impossible de publier pour ce compte.')
        : e.code === 'blocked' ? (ar ? 'هذا الحساب محظور.' : 'Ce compte est bloqué.') : t('eNet');
      notify(msg, e.code === 'verify_needed'
        ? [{ text: 'OK' }, { text: t('verifyNow'), onPress: () => router.push('/verifier') }]
        : undefined);
    } finally {
      setBusy('');
    }
  }

  const step = d.step;
  const pu = +digits(d.price);
  // Compteur : les champs obligatoires qui manquent encore
  const reqErr = collect(3);
  // outil « cacher la plaque » : seulement pour les véhicules avec plaque (voiture, location, bus, camion, moto)
  const plateOk = d.cat === 'auto' && ['car', 'rental', 'bus', 'truck', 'moto'].includes(d.sub || d.vkind);
  const reqMissing = [];
  if (Object.keys(collect(1)).length) reqMissing.push(t('catL'));
  if (reqErr.punit) reqMissing.push(t('price'));
  if (d.photos.length === 0 && !d.videoUri && !d.video) reqMissing.push(t('photos'));
  const reqLine = reqMissing.length
    ? t('reqCount', { n: 2 - reqMissing.length, m: 2 }) + ' · ' + t('reqMiss', { x: reqMissing.join(', ') })
    : t('reqDone');
  // Exemples affichés dans les champs titre et description (texte indicatif, pas une aide)
  // Titre : vide sans catégorie ; pour la sous-catégorie Voiture, « voiture corolla » ; sinon la sous-catégorie choisie
  const titleEx = (() => {
    if (!d.cat) return '';
    if (d.cat === 'auto' && d.sub === 'car') return lang === 'ar' ? 'مثال: سيارة كورولا' : 'Ex. : voiture corolla';
    const sub = (subsOf(d.cat).find((x) => x.id === d.sub) || {})[lang];
    const name = sub || (catById(d.cat) || {})[lang] || '';
    return name ? (lang === 'ar' ? 'مثال: ' : 'Ex. : ') + name : '';
  })();
  // Description : vide sans catégorie ; exemple détaillé uniquement pour la sous-catégorie Voiture
  const descEx = (() => {
    if (!d.cat || !(d.cat === 'auto' && d.sub === 'car')) return '';
    return lang === 'ar' ? 'مثال: حالة ممتازة، 2008، 144 ألف كم، سبب البيع…' : 'Ex. : très bon état, 2008, 144 000 km, raison de la vente…';
  })();
  const previewAd = {
    ...(SUB_KEY[d.cat] ? { [SUB_KEY[d.cat]]: d.sub } : {}), ...detailAdObject(d),
    id: 'preview', status: 'online', cat: d.cat, title: d.title.trim() || autoTitle(), tauto: !d.title.trim(), punit: 'new', hidep: !!d.hidep || !(pu > 0),
    price: pu, city: d.city, hood: d.hood, photos: d.photos.map((p) => p.uri || p.url).filter(Boolean),
  };
  // Ligne « sous-catégorie » sous la catégorie choisie (formulaire sur une page)
  const catSub = (() => {
    if (!d.cat) return '';
    if (d.cat === 'immo') return [d.deal && t(d.deal === 'rent' ? 'rent' : 'sale'), d.kind && KIND_L[d.kind]?.[L]].filter(Boolean).join(' · ');
    return (subsOf(d.cat).find((x) => x.id === d.sub) || {})[lang] || '';
  })();

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      {/* En-tête : étape + barre de progression */}
      <View style={s.head}>
        <View style={[row, { justifyContent: 'space-between', alignItems: 'center' }]}>
          {ONE_SCREEN && !editing && (
            <Pressable hitSlop={8} style={s.clearBtn} onPress={() => setAskClear(true)}>
              <Text style={s.clearTxt}>{lang === 'ar' ? 'تفريغ' : 'Vider'}</Text>
            </Pressable>
          )}
          <Text style={[s.stepOf, s.stepCenter, ONE_SCREEN && (reqMissing.length ? s.stepMissing : s.stepDone)]}>{editing ? t('editTitle') + (ONE_SCREEN ? '' : ' · ') : ''}{ONE_SCREEN ? reqLine : t('stepOf', { n: step })}</Text>
        </View>
        {/* Brouillon repris : ligne à part, sous le compteur (avant, les deux textes se chevauchaient) */}
        {restored && !editing && (
          <View style={[row, s.restartRow]}>
            <Text style={s.restartInfo}>{t('restored')}</Text>
            <Pressable hitSlop={8} style={[s.restartBtn, row]} onPress={() => { clearDraft(); setD(newDraft({ city: d.city, hood: d.hood })); setRestored(false); setErrors({}); }}>
              <RotateCw size={14} color={colors.primary} strokeWidth={2.4} />
              <Text style={s.restart}>{t('restart')}</Text>
            </Pressable>
          </View>
        )}
        {editing && !ONE_SCREEN && <Text style={[s.help, al]}>{t('jump')}</Text>}
        {!ONE_SCREEN && <View style={[s.bar, row]}>
          {[1, 2, 3].map((n) => (editing
            // en modification : toucher une barre = aller directement à cette étape (ex. changer seulement le prix)
            ? <Pressable key={n} hitSlop={{ top: 12, bottom: 12 }} style={[s.barPart, { height: 8 }, n <= step && { backgroundColor: colors.primary }]} onPress={() => go(n)} />
            : <View key={n} style={[s.barPart, n <= step && { backgroundColor: colors.primary }]} />))}
        </View>}
      </View>

      <ScrollView ref={scroll} contentContainerStyle={[s.body, kbA > 0 && { paddingBottom: kbA }]} keyboardShouldPersistTaps="handled" scrollEventThrottle={16} onScroll={(e) => { offY.current = e.nativeEvent.contentOffset.y; }}>
        {/* ---------- Une seule page : la catégorie ouvre sa propre page (voir plus bas, « Détails de l'article ») ---------- */}

        {/* ---------- Étape 1 : catégorie et type (ancien formulaire en 3 étapes) ---------- */}
        {!ONE_SCREEN && step === 1 && (
          <>
            <Text style={[s.h1, al]}>{t('st1')}</Text>
            <Text style={[s.sub, al]}>{t('st1sub')}</Text>
            <View style={[s.grid, row]}>
              {CATEGORIES.map((c) => {
                const on = d.cat === c.id;
                return (
                  <Pressable key={c.id} onPress={() => { pendingSub.current = hasSub(c.id); update({ cat: c.id, sub: '' }); setErrors({}); }}
                    style={[s.cat, on && { borderColor: c.c, backgroundColor: c.c + '18' }]}>
                    <CatArt cat={c.id} size={52} />
                    <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, on && { color: c.c, fontWeight: '800' }]} numberOfLines={3}>{c[lang]}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Err errors={errors} rtl={rtl} k="cat" />
            {hasSub(d.cat) && (
              <View key={d.cat} onLayout={onSubLayout} collapsable={false}>
                <Label rtl={rtl}>{(CATEGORIES.find((c) => c.id === d.cat) || {})[lang]}</Label>
                {d.cat === 'immo' ? (
                  /* Immobilier : vente ou location, puis le type de bien (ce sont ses sous-catégories) */
                  <>
                    <Label rtl={rtl}>{t('deal')}</Label>
                    <View style={[s.chips, row]}>
                      <Chip on={d.deal === 'sale'} label={t('sale')} onPress={() => update({ deal: 'sale', kind: KINDS.sale.includes(d.kind) ? d.kind : '' })} />
                      <Chip on={d.deal === 'rent'} label={t('rent')} onPress={() => update({ deal: 'rent', kind: KINDS.rent.includes(d.kind) ? d.kind : '' })} />
                    </View>
                    <Err errors={errors} rtl={rtl} k="deal" />
                    {!!d.deal && (
                      <>
                        <Label rtl={rtl}>{t('kind')}</Label>
                        <View style={[s.chips, row]}>
                          {KINDS[d.deal].map((k) => <Chip key={k} on={d.kind === k} label={KIND_L[k][L]} onPress={() => { update({ kind: k }); setErrors({}); }} />)}
                        </View>
                        <Err errors={errors} rtl={rtl} k="kind" />
                        <Field rtl={rtl} value={d.surface} onChangeText={(v) => update({ surface: digits(v) })} placeholder={t('surface')} keyboardType="number-pad" />
                      </>
                    )}
                  </>
                ) : (
                  <>
                  <Text style={[s.help, al]}>{lang === 'ar' ? 'اختر النوع: بهذا يجدك المشترون بسهولة.' : 'Choisissez le type : c’est ce qui aide les acheteurs à vous trouver.'}</Text>
                  <View style={[s.grid, row]}>
                    {subsOf(d.cat).map((x) => {
                      const on = d.sub === x.id;
                      return (
                        <Pressable key={x.id} onPress={() => pickSub(x.id)} style={[s.cat, s.subCat, on && { borderColor: colors.primary, backgroundColor: colors.primary + '18' }]}>
                          <SubArt cat={d.cat} sub={x.id} size={52} />
                          <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, on && { color: colors.primary, fontWeight: '800' }]} numberOfLines={3}>{x[lang]}</Text>
                        </Pressable>
                      );
                    })}
                    {!subsOf(d.cat).some((x) => /other|autre/i.test(x.id)) && (
                      <Pressable onPress={() => pickSub('autre')} style={[s.cat, s.subCat, d.sub === 'autre' && { borderColor: colors.primary, backgroundColor: colors.primary + '18' }]}>
                        <View style={s.allIcon}><Ionicons name="ellipsis-horizontal-outline" size={30} color={colors.primaryDark} /></View>
                        <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, d.sub === 'autre' && { color: colors.primary, fontWeight: '800' }]} numberOfLines={3}>{lang === 'ar' ? 'أخرى' : 'Autre'}</Text>
                      </Pressable>
                    )}
                  </View>
                  </>
                )}
              </View>
            )}
          </>
        )}

        {/* ---------- Étape 2 : photos, titre, description ---------- */}
        {/* ---------- Une seule page : photos, présentation, détails, prix, lieu, contact ---------- */}
        {ONE_SCREEN && (
          <>
            <View style={s.card}>
            <View style={[row, s.secRow]}>
              <Text style={[s.secT, al]}>{t('photos')}{t('reqSuffix')}</Text>
              <Text style={s.count}>{t('photosN', { n: d.photos.length })}</Text>
            </View>
            <View style={[s.dash, triedPub && (d.photos.length === 0 && !d.videoUri && !d.video) && s.reqBad]}>
              {(
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[row, { gap: 8, flexGrow: 1 }]}>
                  {d.photos.map((p, i) => (
                    <Pressable key={p.key} style={s.thumbS} onPress={() => (p.status === 'err' ? startUpload(p) : makeMain(p.key))}>
                      <Image source={p.uri || mediaUrl(p.url) || null} style={s.thumbImg} contentFit="cover" />
                      {p.status === 'up' && <View style={s.thumbOver}><ActivityIndicator color="#fff" /></View>}
                      {(p.status === 'err' || (p.status === 'todo' && !p.uri)) && <View style={[s.thumbOver, { backgroundColor: 'rgba(220,38,38,0.7)' }]}><View style={{ flexDirection: 'row', gap: 4 }}><TriangleAlert size={16} color="#fff" strokeWidth={2.2} /><RotateCw size={16} color="#fff" strokeWidth={2.2} /></View></View>}
                      {i === 0 && <Text style={s.mainTag}>{t('main')}</Text>}
                      <Pressable style={s.del} hitSlop={8} onPress={() => removePhoto(p.key)}><X size={13} color="#fff" strokeWidth={3} /></Pressable>
                      {/* Véhicules : cacher la plaque d'immatriculation */}
                      {plateOk && !!p.uri && p.status !== 'up' && (
                        <Pressable style={[s.plateBtn, p.plate && s.plateOn]} hitSlop={6} onPress={() => setPlateFor(p)} accessibilityLabel={rtl ? 'إخفاء اللوحة' : 'Cacher la plaque'}>
                          <Ionicons name={p.plate ? 'checkmark' : 'eye-off-outline'} size={14} color="#fff" />
                        </Pressable>
                      )}
                    </Pressable>
                  ))}
                  {d.photos.length < MAX_PHOTOS && (
                    <Pressable style={s.tileAdd} onPress={askPhotos} accessibilityLabel={t('addPhS')}>
                      <Ionicons name="add" size={22} color={colors.primary} />
                      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primaryDark }}>{t('addPhS')}</Text>
                    </Pressable>
                  )}
                </ScrollView>
              )}
            </View>
            <Err errors={errors} rtl={rtl} k="photos" />
            {!!photoSug && !d.cat && (
              <View style={s.topBox}>
                <Text style={[s.help, al]}>{ar ? 'اقتراح من الصورة' : 'Suggestion d’après la photo'}</Text>
                <Text style={[s.help, al, { color: colors.text, fontWeight: '700' }]}>{[catById(photoSug.cat) && (ar ? catById(photoSug.cat).ar : catById(photoSug.cat).fr), ((subsOf(photoSug.cat).find((x) => x.id === photoSug.sub) || {})[lang] || ''), photoSug.brand, photoSug.model].filter(Boolean).join(' · ')}</Text>
                <View style={[row, { gap: 8 }]}>
                  <Pressable style={[s.btnLight, s.addBtn, { flex: 1 }]} onPress={applyPhotoSug}><Text style={s.btnLightTxt}>{ar ? 'تطبيق' : 'Appliquer'}</Text></Pressable>
                  <Pressable style={[s.btnLight, s.addBtn, { flex: 1 }]} onPress={() => setPhotoSug(null)}><Text style={s.btnLightTxt}>{ar ? 'تجاهل' : 'Ignorer'}</Text></Pressable>
                </View>
              </View>
            )}
            {d.photos.some((p) => p.status === 'err') && <Text style={[s.err, al]}>{t('photoErr')}</Text>}
            {plateOk && d.photos.some((p) => p.uri) && (
              <Text style={[s.plateHint, al]}>{rtl ? '🔒 لإخفاء لوحة الترقيم، اضغط على الزر الأخضر أعلى الصورة.' : '🔒 Pour cacher la plaque, touchez le bouton vert en haut de la photo.'}</Text>
            )}
            {!!plateFor && <PlateEditor photo={plateFor} rtl={rtl} onApply={applyPlate} onClose={() => setPlateFor(null)} />}

            </View>

            <View style={s.card} onLayout={(e) => { pos.current.pres = e.nativeEvent.layout.y; }}>
            {/* Catégorie juste après les photos ; titre et description viennent après les champs importants */}
            <Label rtl={rtl}>{t('catL')}{t('reqSuffix')}</Label>
            <Pressable onPress={openCat} style={[s.catRow, row, triedPub && !d.cat && s.reqBad]}>
              {d.cat && <CatArt cat={d.cat} size={34} />}
              <View style={{ flex: 1 }}>
                <Text style={[s.catRowTxt, al, !d.cat && { color: colors.muted, fontWeight: '600' }]}>
                  {(CATEGORIES.find((c) => c.id === d.cat) || {})[lang] || (t('catL') + t('reqSuffix'))}
                </Text>
                {!!catSub && <Text style={[s.help, al]}>{catSub}</Text>}
              </View>
              <Ionicons name={d.cat ? (rtl ? 'chevron-back' : 'chevron-forward') : 'add'} size={22} color={colors.primary} />
            </Pressable>
            {!d.cat && !!catSug && (
              <Pressable onPress={acceptSug} style={[s.sugBox, row]}>
                <CatArt cat={catSug.cat} size={30} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.help, al]}>{lang === 'ar' ? 'اقتراح حسب ما كتبت:' : 'Proposé d’après votre texte :'}</Text>
                  <Text style={[s.sugTxt, al]} numberOfLines={2}>{[(groupOf(catSug.cat) || {})[lang], catSug.cat === 'immo' ? (catSug.kind ? KIND_L[catSug.kind]?.[L] : '') : (subsOf(catSug.cat).find((x) => x.id === catSug.sub) || {})[lang]].filter(Boolean).join(' › ')}</Text>
                </View>
                <View style={s.sugBtn}><Text style={s.sugBtnTxt}>{lang === 'ar' ? 'اختيار' : 'Choisir'}</Text></View>
              </Pressable>
            )}
            <Err errors={errors} rtl={rtl} k="cat" />
            <Err errors={errors} rtl={rtl} k="deal" />
            <Err errors={errors} rtl={rtl} k="kind" />
            {d.cat === 'immo' && !!d.kind && (
              <Field rtl={rtl} style={CF} value={d.surface} onChangeText={(v) => update({ surface: digits(v) })} placeholder={t('surface')} keyboardType="number-pad" />
            )}
            {/* Champs importants juste sous la catégorie (optionnels) : marque, modèle, année, capacité, pièces */}
            {topFields(d).length > 0 && (
              <View style={s.topBox}>
                <Text style={[s.help, al]}>{detailTitle(d, lang === 'ar')}</Text>
                {topFields(d).map((f) => (
                  <VehField key={f.k} f={f} d={d} update={update} lang={lang} rtl={rtl} errors={errors} />
                ))}
              </View>
            )}

            </View>

            {/* Titre, description : facultatifs, dans un cadre discret */}
            <View style={[s.card, s.cardSoft]}>
            <Label rtl={rtl}>{t('title')}</Label>
            <Field rtl={rtl} style={[CF, { paddingVertical: 8 }]} ref={(r) => { fref.current.title = r; }} onFocus={() => focusedOn('title')}
              value={d.title} onChangeText={(v) => update({ title: v })} placeholder={titleEx} maxLength={70} />
            <View ref={descWrap} collapsable={false} onLayout={(e) => { pos.current.desc = e.nativeEvent.layout.y; }}>
            <Label rtl={rtl}>{t('descOpt')}</Label>
            <Field rtl={rtl} ref={(r) => { fref.current.desc = r; }} onFocus={() => focusedOn('desc')} style={[CF, { height: d.desc ? Math.min(Math.max(44, descH), 200) : 36, textAlignVertical: 'top' }]} scrollEnabled value={d.desc} onChangeText={(v) => update({ desc: v })}
              // hauteur limitée à 200 : au-delà, le texte défile dans le champ (sinon le bas passe sous le clavier)
              onContentSizeChange={(e) => { setDescH(e.nativeEvent.contentSize.height + 22); setTimeout(revealField, 60); }}
              placeholder={descEx} multiline maxLength={3000} />
            </View>

            </View>

            <View style={[s.card, s.cardSoft]} onLayout={(e) => { pos.current.price = e.nativeEvent.layout.y; }}>
            {/* Prix compact : « السعر » et le champ sur une ligne, puis 3 petites pastilles */}
            <View>
            <Text style={[s.secT, al, { marginBottom: 4 }]}>{t('priceS')}</Text>
            <View style={[s.priceBox, row, triedPub && (reqErr.price || reqErr.punit) && s.reqBad]}>
              <Field rtl={rtl} ref={(r) => { fref.current.price = r; }} onFocus={() => focusedOn('price')} style={s.priceIn} value={pu ? fmtN(pu).replace(/[\u2066\u2069]/g, '') : ''}
                onChangeText={(v) => update({ price: digits(v).slice(0, 12) })} placeholder="0" keyboardType="number-pad" />
              <Text style={s.priceUnit}>{t(d.punit === 'old' ? 'sufOld' : 'sufNew')}</Text>
            </View>
            </View>
            <Err errors={errors} rtl={rtl} k="punit" />
            <Err errors={errors} rtl={rtl} k="price" />
            {pu > 0 && d.punit === 'old' && <Text style={[s.help, al]}>{t('eqNew', { v: ltr(fmtN(pu / 10)) })}</Text>}
            {pu > 0 && d.punit === 'new' && <Text style={[s.help, al]}>{t('eqOld', { v: ltr(fmtN(pu * 10)) })}</Text>}
            <View style={[row, { gap: 6, flexWrap: 'wrap', marginTop: 2 }]}>
              <Pill on={d.deliv} label={t('delivS')} onPress={() => update({ deliv: !d.deliv })} />
              <Pill on={d.hidep} label={t('hidepS')} onPress={() => { update({ hidep: !d.hidep }); setErrors((e) => ({ ...e, price: undefined, punit: undefined })); }} />
            </View>
            {d.deliv && <Field rtl={rtl} style={CF} value={d.delivNote} onChangeText={(v) => update({ delivNote: v })} placeholder={t('delivNote')} maxLength={80} />}

            </View>

            <Text style={[s.secT, s.secGap, al]}>{t('secLoc')}</Text>
            <View style={[row, { gap: 8 }]}>
              <View style={{ flex: 1 }}>
                <PickSheet value={d.city} options={CITY_OPTS} placeholder={ar ? 'اختر المدينة' : 'Choisir la ville'} title={t('city')} rtl={rtl} ar={ar}
                  onPick={(c) => update({ city: c, hood: c === d.city ? d.hood : '' })} />
              </View>
              <View style={{ flex: 1 }}>
                {d.city === 'Nouakchott' ? (
                  <PickSheet value={d.hood} options={HOOD_OPTS} placeholder={ar ? 'المقاطعة' : 'Quartier'} title={t('hoodNkc')} rtl={rtl} ar={ar}
                    onPick={(h) => update({ hood: h })} />
                ) : (
                  <Field rtl={rtl} style={CF} ref={(r) => { fref.current.hood = r; }} onFocus={() => focusedOn('hood')} value={d.hood} onChangeText={(v) => update({ hood: v })} placeholder={t('hood')} maxLength={40} />
                )}
              </View>
            </View>

            {/* Contacts sans cadre : réglage, pas du contenu à rédiger */}
            <View style={{ gap: 8, marginTop: 4 }}>
              <Text style={[s.secT, al]}>{t('contactN')} <Text style={s.cPhone}>{'\u2066' + user.phone + '\u2069'}</Text></Text>
              <ContactBox d={d} update={update} t={t} rtl={rtl} />
              <Err errors={errors} rtl={rtl} k="contact" />
            </View>

            <Fold title={t('moreOpt')} rtl={rtl} open={moreOpen} onLayout={(e) => { foldY.current.more = e.nativeEvent.layout.y; }} onToggle={() => { if (!moreOpen) revealFold('more'); setMoreOpen((v) => !v); }}>
              {vidLoading || d.videoUri || d.video ? (
                <VideoPicked loading={vidLoading} uri={d.videoUri || mediaUrl(d.video)} rtl={rtl} row={row} t={t} onDel={() => update({ videoUri: '', video: '' })} />
              ) : (
              <View style={[row, { gap: 8 }]}>
                {(
                  <>
                    <Pressable style={[s.btnLight, { flex: 1 }]} onPress={() => addVideo('camera')}><IconText icon={Video} center rtl={rtl} size={18} text={t('vidCam')} style={s.btnLightTxt} /></Pressable>
                    <Pressable style={[s.btnLight, { flex: 1 }]} onPress={() => addVideo('library')}><IconText icon={Images} center rtl={rtl} size={18} text={t('vidGal')} style={s.btnLightTxt} /></Pressable>
                  </>
                )}
              </View>
              )}
              <VoiceRecorder t={t} rtl={rtl} uri={d.voiceUri} saved={!!d.voice} savedData={d.voice} savedId={editAd ? editAd.id : 'nouvelle'}
                onRecorded={(uri) => update({ voiceUri: uri, voice: '' })}
                onRemove={() => update({ voiceUri: '', voice: '' })} />
            </Fold>

            {d.cat === 'anim' && (
              <>
                <Label rtl={rtl}>{t('count')}</Label>
                <Field rtl={rtl} style={CF} value={d.count} keyboardType="number-pad" maxLength={4} placeholder="1"
                  onChangeText={(v) => update({ count: digits(v).slice(0, 4) })} />
                <Err errors={errors} rtl={rtl} k="count" />
                <Label rtl={rtl}>{t('sex')}</Label>
                <View style={[row, { flexWrap: 'wrap', gap: 8 }]}>
                  {['m', 'f', 'mix'].map((x) => (
                    <Pressable key={x} onPress={() => update({ sex: d.sex === x ? '' : x })} style={[s.chip, d.sex === x && s.chipOn]}>
                      <Text style={[s.chipTxt, d.sex === x && s.chipTxtOn]}>{t('sx_' + x)}</Text>
                    </Pressable>
                  ))}
                </View>
              <Fold title={t('animInfo') + t('optSuffix')} rtl={rtl}
                open={detOpen} onLayout={(e) => { foldY.current.anim = e.nativeEvent.layout.y; }}
                onToggle={() => { if (!detOpen) revealFold('anim'); setDetOpen((v) => !v); }}>
                <Text style={[s.help, al]}>{t('species')} : {(subsOf('anim').find((x) => x.id === d.sub) || {})[lang] || '—'}</Text>
                <Label rtl={rtl}>{t('age')}</Label>
                <View style={[row, { flexWrap: 'wrap', gap: 8 }]}>
                  {['0', '1', '2', '4'].map((x) => (
                    <Pressable key={x} onPress={() => update({ age: d.age === x ? '' : x })} style={[s.chip, d.age === x && s.chipOn]}>
                      <Text style={[s.chipTxt, d.age === x && s.chipTxtOn]}>{t('ag_' + x)}</Text>
                    </Pressable>
                  ))}
                </View>
                <Label rtl={rtl}>{t('breed')}</Label>
                <Field rtl={rtl} style={CF} value={d.breed} maxLength={30} placeholder={t('breedPh')} onChangeText={(v) => update({ breed: v })} />
                {d.sub !== 'volaille' && d.sub !== 'autre' && (
                  <Pressable onPress={() => update({ tabaski: !d.tabaski })} style={[row, { alignItems: 'center', gap: 8 }]}>
                    {d.tabaski ? <SquareCheck size={20} color={colors.primary} strokeWidth={2.2} /> : <Square size={20} color={colors.muted} strokeWidth={2} />}
                    <Text style={s.chipTxt}>{t('tabaski')}</Text>
                  </Pressable>
                )}
              </Fold>
              </>
            )}
            {restFields(d).length > 0 && (
              <Fold title={detailTitle(d, lang === 'ar') + t('optSuffix')} rtl={rtl}
                open={detOpen} onLayout={(e) => { foldY.current.det = e.nativeEvent.layout.y; }}
                onToggle={() => { if (!detOpen) revealFold('det'); setDetOpen((v) => !v); }}>
                {restFields(d).map((f) => (
                  <VehField key={f.k} f={f} d={d} update={update} lang={lang} rtl={rtl} errors={errors} />
                ))}
              </Fold>
            )}
          </>
        )}

        {/* ---------- Étape 2 : photos, titre, description (ancien formulaire en 3 étapes) ---------- */}
        {!ONE_SCREEN && step === 2 && (
          <>
            <Text style={[s.h1, al]}>{t('st2')}</Text>
            <Text style={[s.sub, al]}>{t('st2sub')}</Text>

            <View style={[row, { justifyContent: 'space-between' }]}>
              <Label rtl={rtl}>{t('photos')}</Label>
              <Text style={s.count}>{t('photosN', { n: d.photos.length })}</Text>
            </View>
            <View style={[s.photos, row]}>
              {d.photos.map((p, i) => (
                <Pressable key={p.key} style={s.thumb}
                  onPress={() => (p.status === 'err' ? startUpload(p) : makeMain(p.key))}>
                  <Image source={p.uri || mediaUrl(p.url) || null} style={s.thumbImg} contentFit="cover" />
                  {p.status === 'up' && <View style={s.thumbOver}><ActivityIndicator color="#fff" /></View>}
                  {(p.status === 'err' || (p.status === 'todo' && !p.uri)) && <View style={[s.thumbOver, { backgroundColor: 'rgba(220,38,38,0.7)' }]}><View style={{ flexDirection: 'row', gap: 4 }}><TriangleAlert size={16} color="#fff" strokeWidth={2.2} /><RotateCw size={16} color="#fff" strokeWidth={2.2} /></View></View>}
                  {i === 0 && <Text style={s.mainTag}>{t('main')}</Text>}
                  <Pressable style={s.del} hitSlop={8} onPress={() => removePhoto(p.key)}><X size={13} color="#fff" strokeWidth={3} /></Pressable>
                </Pressable>
              ))}
            </View>
            {d.photos.some((p) => p.status === 'err') && <Text style={[s.err, al]}>{t('photoErr')}</Text>}
            {d.photos.length < MAX_PHOTOS && (
              <View style={[row, { gap: 8 }]}>
                <Pressable style={[s.btnLight, s.addBtn]} onPress={() => addPhotos('library')}><Ionicons name="images-outline" size={22} color={colors.primaryDark} /><Text style={s.btnLightTxt}>{t('gallery')}</Text></Pressable>
                <Pressable style={[s.btnLight, s.addBtn]} onPress={() => addPhotos('camera')}><Ionicons name="camera-outline" size={22} color={colors.primaryDark} /><Text style={s.btnLightTxt}>{t('camera')}</Text></Pressable>
              </View>
            )}
            <Err errors={errors} rtl={rtl} k="photos" />

            <Label rtl={rtl}>{t('title')}</Label>
            <Field rtl={rtl} value={d.title} onChangeText={(v) => update({ title: v })} placeholder={autoTitle() || t('title')} maxLength={70} />
            <Text style={[s.help, al]}>{t('titleHelp')}</Text>

            <Label rtl={rtl}>{t('desc')}</Label>
            <Field rtl={rtl} value={d.desc} onChangeText={(v) => update({ desc: v })} placeholder={t('descPh')} multiline
              style={{ minHeight: 120, textAlignVertical: 'top' }} maxLength={3000} />

            {(moreOpen || d.videoUri || d.video || d.voiceUri || d.voice) ? (
              <>
              <Label rtl={rtl}>{t('vidL')}</Label>
              {vidLoading || d.videoUri || d.video ? (
                <VideoPicked loading={vidLoading} uri={d.videoUri || mediaUrl(d.video)} rtl={rtl} row={row} t={t} onDel={() => update({ videoUri: '', video: '' })} />
              ) : (
                <View style={[row, { gap: 8 }]}>
                  <Pressable style={[s.btnLight, { flex: 1 }]} onPress={() => addVideo('camera')}><IconText icon={Video} center rtl={rtl} size={18} text={t('vidCam')} style={s.btnLightTxt} /></Pressable>
                  <Pressable style={[s.btnLight, { flex: 1 }]} onPress={() => addVideo('library')}><IconText icon={Images} center rtl={rtl} size={18} text={t('vidGal')} style={s.btnLightTxt} /></Pressable>
                </View>
              )}
              <Text style={[s.help, al]}>{t('vidHelp')}</Text>

              <Label rtl={rtl}>{t('voiceL')}</Label>
              <VoiceRecorder t={t} rtl={rtl} uri={d.voiceUri} saved={!!d.voice} savedData={d.voice} savedId={editAd ? editAd.id : 'nouvelle'}
                onRecorded={(uri) => update({ voiceUri: uri, voice: '' })}
                onRemove={() => update({ voiceUri: '', voice: '' })} />
              </>
            ) : (
              <Pressable onPress={() => setMoreOpen(true)} style={s.moreBtn}>
                <Text style={s.moreTxt}>+ {t('moreMed')}</Text>
              </Pressable>
            )}

          </>
        )}

        {/* ---------- Étape 3 : prix, lieu, contact, aperçu ---------- */}
        {(ONE_SCREEN || step === 3) && (
          <>
            {ONE_SCREEN ? <View style={s.sep} /> : <Text style={[s.h1, al]}>{t('st3')}</Text>}
            {!ONE_SCREEN && <Text style={[s.sub, al]}>{t('st3sub')}</Text>}

            {!ONE_SCREEN && <>
            <Label rtl={rtl}>{t('unit')}</Label>
            <View style={[s.chips, row]}>
              <Chip on={d.punit === 'new'} label={t('unitNew')} onPress={() => update({ punit: 'new' })} />
              <Chip on={d.punit === 'old'} label={t('unitOld')} onPress={() => update({ punit: 'old' })} />
            </View>
            <Err errors={errors} rtl={rtl} k="punit" />
            {pu > 0 && d.punit === 'old' && <Text style={[s.help, al]}>{t('eqNew', { v: ltr(fmtN(pu / 10)) })}</Text>}
            {pu > 0 && d.punit === 'new' && <Text style={[s.help, al]}>{t('eqOld', { v: ltr(fmtN(pu * 10)) })}</Text>}
            <Label rtl={rtl}>{t('price')}</Label>
            <Field rtl={rtl} value={pu ? fmtN(pu).replace(/[\u2066\u2069]/g, '') : ''} onChangeText={(v) => update({ price: digits(v).slice(0, 12) })} placeholder="0" keyboardType="number-pad" style={{ fontSize: 20, fontWeight: '700', writingDirection: 'ltr', textAlign: 'right' }} />
            <Err errors={errors} rtl={rtl} k="price" />
            <Toggle rtl={rtl} label={t('nego')} value={d.nego} onChange={(v) => update({ nego: v })} />
            <Toggle rtl={rtl} label={t('hidep')} value={d.hidep} onChange={(v) => { update({ hidep: v }); setErrors({}); }} />
            {d.hidep && <Text style={[s.help, al]}>{t('priceOpt')}</Text>}

            <Label rtl={rtl}>{t('city')}</Label>
            <PickSheet value={d.city} options={CITY_OPTS} placeholder={ar ? 'اختر المدينة' : 'Choisir la ville'} title={t('city')} rtl={rtl} ar={ar}
              onPick={(c) => update({ city: c, hood: c === d.city ? d.hood : '' })} />

            {d.city === 'Nouakchott' ? (
              <>
                <Label rtl={rtl}>{t('hoodNkc')}</Label>
                <PickSheet value={d.hood} options={HOOD_OPTS} placeholder={ar ? 'اختر (اختياري)' : 'Choisir (facultatif)'} title={t('hoodNkc')} rtl={rtl} ar={ar}
                  onPick={(h) => update({ hood: h })} />
              </>
            ) : (
              <>
                <Label rtl={rtl}>{t('hood')}</Label>
                <Field rtl={rtl} value={d.hood} onChangeText={(v) => update({ hood: v })} placeholder={t('hood')} maxLength={40} />
              </>
            )}
            <Field rtl={rtl} value={d.near} onChangeText={(v) => update({ near: v })} placeholder={t('nearPh')} maxLength={60} />

            <Toggle rtl={rtl} label={t('deliv')} value={d.deliv} onChange={(v) => update({ deliv: v })} />
            {d.deliv && <Field rtl={rtl} value={d.delivNote} onChangeText={(v) => update({ delivNote: v })} placeholder={t('delivNote')} maxLength={80} />}

            <Text style={[s.label, al]}>{t('contactAt')} <Text style={{ color: colors.primaryDark }}>{'\u2066' + user.phone + '\u2069'}</Text></Text>
            <ContactBox d={d} update={update} t={t} rtl={rtl} />
            <Err errors={errors} rtl={rtl} k="contact" />

            <Label rtl={rtl}>{t('preview')}</Label>
            <View style={{ width: '55%', alignSelf: rtl ? 'flex-end' : 'flex-start' }}>
              <AdCard preview ad={{
                id: 'preview', status: 'online', title: d.title.trim() || autoTitle(), punit: d.punit || 'new', hidep: d.hidep,
                price: d.punit === 'old' ? Math.round(pu / 10) : pu, priceOld: d.punit === 'old' ? pu : undefined,
                city: d.city, hood: d.hood, photos: d.photos.map((p) => p.uri || p.url).filter(Boolean),
              }} />
            </View>
            </>}

          </>
        )}
      </ScrollView>

      {/* Boutons du bas (clavier ouvert : un bouton « Terminé » à la place, pour le fermer) */}
      {ONE_SCREEN && kbOpen ? (
        <View style={s.kbBar}>
          <Pressable hitSlop={12} onPress={() => Keyboard.dismiss()}><Text style={s.kbDone}>{t('kbDone')}</Text></Pressable>
        </View>
      ) : (
      <View style={[s.foot, row, { paddingBottom: footPad }]}>
        {!ONE_SCREEN && step > 1 && (
          <Pressable style={[s.btnLight, { flex: 1 }]} onPress={() => go(step - 1)} disabled={!!busy}>
            <Text style={s.btnLightTxt}>{t('prev')}</Text>
          </Pressable>
        )}
        {ONE_SCREEN && (
          <Pressable style={[s.btnLight, { flex: 1 }]} onPress={() => setPreviewOpen(true)}>
            <Text style={s.btnLightTxt}>{t('previewBtn')}</Text>
          </Pressable>
        )}
        <Pressable style={[s.btnMain, { flex: 2 }, !!busy && { opacity: 0.7 }]} disabled={!!busy}
          onPress={() => (ONE_SCREEN || step === 3 ? publish() : go(step + 1))}>
          {busy
            ? <View style={[row, { gap: 8, alignItems: 'center' }]}><ActivityIndicator color="#fff" /><Text style={s.btnMainTxt}>{busy}</Text></View>
            : <Text style={s.btnMainTxt}>{!ONE_SCREEN && step < 3 ? t('next') : editing ? t('save') : t('publish')}</Text>}
        </Pressable>
      </View>
      )}

      {/* Aperçu de l'annonce, avant de la publier */}
      <Modal visible={askClear} transparent animationType="fade" onRequestClose={() => setAskClear(false)}>
        <View style={s.clearOverlay}>
          <View style={s.clearCard}>
            <Text style={s.clearT}>{lang === 'ar' ? 'تفريغ الإعلان؟' : 'Vider l’annonce ?'}</Text>
            <Text style={s.clearM}>{lang === 'ar' ? 'ستُمسح كل المعلومات المكتوبة.' : 'Toutes les informations saisies seront effacées.'}</Text>
            <View style={s.clearRow}>
              <Pressable style={[s.clearB, s.clearCancel]} onPress={() => setAskClear(false)}>
                <Text style={s.clearCancelT}>{lang === 'ar' ? 'إلغاء' : 'Annuler'}</Text>
              </Pressable>
              <Pressable style={[s.clearB, s.clearOk]} onPress={() => { setAskClear(false); clearDraft(); setD({ ...newDraft({ city: d.city, hood: d.hood }), wa: true, call: true }); setRestored(false); setErrors({}); }}>
                <Text style={s.clearOkT}>{lang === 'ar' ? 'مسح' : 'Effacer'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal visible={ONE_SCREEN && previewOpen} animationType="slide" onRequestClose={() => setPreviewOpen(false)}>
        <ScrollView contentContainerStyle={{ paddingTop: 60, paddingHorizontal: 16, paddingBottom: 24, gap: 12, alignItems: 'center' }} style={{ backgroundColor: colors.bg }}>
          <Text style={s.secT}>{t('previewT')}</Text>
          <View style={{ width: '60%' }}>
            <AdCard preview ad={previewAd} />
          </View>
          {!!d.desc.trim() && <Text style={[s.sub, al, { alignSelf: 'stretch' }]}>{d.desc}</Text>}
          <View style={[row, s.pvRow]}>
            {d.wa && <View style={[s.pvBtn, { backgroundColor: colors.whatsapp }]}><Ionicons name="logo-whatsapp" size={18} color="#fff" /><Text style={s.pvTxtW}>{t('wa')}</Text></View>}
            {d.call && <View style={[s.pvBtn, { backgroundColor: colors.primary }]}><Ionicons name="call-outline" size={18} color="#fff" /><Text style={s.pvTxtW}>{lang === 'ar' ? 'اتصال' : 'Appeler'}</Text></View>}
            <View style={[s.pvBtn, s.pvLight]}><Ionicons name="chatbubble-outline" size={18} color={colors.primaryDark} /><Text style={s.pvTxtD}>{lang === 'ar' ? 'رسالة' : 'Message'}</Text></View>
          </View>
        </ScrollView>
        <View style={[s.foot, { paddingBottom: Math.max(40, safeBottom + 12) }]}>
          <Pressable style={s.btnMain} onPress={() => setPreviewOpen(false)}><Text style={s.btnMainTxt}>{t('back')}</Text></Pressable>
        </View>
      </Modal>

    </KeyboardAvoidingView>
  );
}

// Page « Choisir la catégorie » (formulaire sur une seule page) : 1 · catégorie, puis 2 · type.
// Le choix est rendu au formulaire par src/catPick.js, puis la page se ferme.
export function CatPickScreen() {
  const params = useLocalSearchParams();
  const { lang, rtl } = useLang();
  const t = (k, v = {}) => Object.entries(v).reduce((x, [a, b]) => x.replace('{' + a + '}', b), D[lang][k] ?? k);
  const L = lang === 'ar' ? 1 : 0;
  const al = alignOf(rtl);
  const row = rowOf(rtl);
  const [v, setV] = useState(() => ({
    cat: String(params.cat || ''), sub: String(params.sub || ''), deal: String(params.deal || ''), kind: String(params.kind || ''),
  }));
  const scroll = useRef(null);
  const subY = useRef(0);
  const pendingSub = useRef(false);
  // Grande catégorie ouverte (10 au lieu de 16) ; « المزيد » : toutes les sous-catégories d'une catégorie
  const [grp, setGrp] = useState(() => (groupOf(String(params.cat || '')) || {}).id || '');
  const [more, setMore] = useState({});
  const SHOW = 7; // 7 cases + « المزيد » = 2 rangées
  const hasSub = (c) => c === 'immo' || subsOf(c).length > 0;
  const complete = !!v.cat && (v.cat === 'immo'
    ? !!v.deal && KINDS[v.deal].includes(v.kind)
    : (!hasSub(v.cat) || !!v.sub));

  // Choix automatique : la catégorie ouvre directement ses sous-catégories, avec la première sélectionnée (immobilier : vente)
  function chooseCat(id) {
    pendingSub.current = hasSub(id);
    const first = id === 'immo' ? { deal: 'sale' } : { sub: subsOf(id)[0] ? subsOf(id)[0].id : '' };
    setV({ cat: id, sub: '', deal: '', kind: '', ...first });
  }
  function chooseGroup(g) {
    setGrp(g.id);
    if (g.cats.length === 1) chooseCat(g.cats[0]);
    else { pendingSub.current = true; if (!g.cats.includes(v.cat)) setV({ cat: '', sub: '', deal: '', kind: '' }); }
  }
  // Quand les sous-catégories apparaissent, la page descend jusqu'à elles
  const onSubLayout = (e) => {
    subY.current = e.nativeEvent.layout.y;
    if (pendingSub.current) {
      pendingSub.current = false;
      scroll.current?.scrollTo({ y: Math.max(0, subY.current - 12), animated: true });
    }
  };
  function confirm() {
    if (!complete) return;
    const give = takeCatCallback();
    give?.(v.cat === 'immo'
      ? { cat: v.cat, sub: '', deal: v.deal, kind: v.kind }
      : { cat: v.cat, sub: v.sub, deal: '', kind: '', ctype: v.cat === 'covoit' ? v.sub : '' });
    router.back();
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={scroll} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
        <View style={s.pickBlock}>
          <Text style={[s.pickHead, al]}>{t('pick1')}</Text>
          {/* 10 catégories sur 3 colonnes : la dernière, seule sur sa rangée, est centrée */}
          <View style={[s.grid, row, { justifyContent: 'center' }]}>
            {GROUPS.map((g) => {
              const on = grp === g.id;
              return (
                <Pressable key={g.id} onPress={() => chooseGroup(g)}
                  style={[s.cat, on && { borderColor: g.c, backgroundColor: g.c + '18' }]}>
                  <GroupArt group={g.id} cat={g.cats[0]} size={52} />
                  <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, on && { color: g.c, fontWeight: '800' }]} numberOfLines={3}>{g[lang]}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {(() => { const g = groupById(grp); return g && g.cats.length > 1; })() && (
          <View key={'g' + grp} onLayout={onSubLayout} collapsable={false} style={[s.pickBlock, s.pickBlockTint]}>
            <Text style={[s.pickHead, al]}>{t('pick2')}</Text>
            {groupById(grp).cats.map((cid) => {
              const all = subsOf(cid);
              const list = more[cid] || all.length <= SHOW + 1 ? all : all.slice(0, SHOW);
              return (
                <View key={cid} style={{ gap: 6 }}>
                  <Label rtl={rtl}>{(CATEGORIES.find((c) => c.id === cid) || {})[lang]}</Label>
                  <View style={[s.frame, s.grid, row]}>
                    {(all.length ? list : [{ id: '', fr: 'Tout', ar: 'الكل' }]).map((x) => {
                      const on = v.cat === cid && v.sub === x.id;
                      return (
                        <Pressable key={cid + x.id} onPress={() => setV({ cat: cid, sub: x.id, deal: '', kind: '' })}
                          style={[s.cat, s.subCat, on && { borderColor: colors.primary, backgroundColor: colors.primary + '18' }]}>
                          {x.id ? <SubArt cat={cid} sub={x.id} size={52} /> : <CatArt cat={cid} size={52} />}
                          <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, on && { color: colors.primary, fontWeight: '800' }]} numberOfLines={3}>{x[lang]}</Text>
                        </Pressable>
                      );
                    })}
                    {/* « المزيد » : dernière case de la grille */}
                    {list.length < all.length && (<Pressable key="__more" onPress={() => setMore((m) => ({ ...m, [cid]: true }))} style={[s.cat, s.subCat]}>
                          <View style={s.allIcon}><Ionicons name="chevron-down" size={28} color={colors.primaryDark} /></View>
                          <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, { color: colors.primary, fontWeight: '800' }]} numberOfLines={2}>{(lang === 'ar' ? 'المزيد' : 'Voir plus') + ' (' + (all.length - list.length) + ')'}</Text>
                        </Pressable>)}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {!!v.cat && (groupById(grp) || { cats: [] }).cats.length <= 1 && (
          <View key={v.cat} onLayout={onSubLayout} collapsable={false} style={[s.pickBlock, s.pickBlockTint]}>
            <Text style={[s.pickHead, al]}>{t('pick2')}</Text>
            {v.cat === 'immo' ? (
              <>
                <Label rtl={rtl}>{t('deal')}</Label>
                <View style={[s.chips, row]}>
                  <Chip on={v.deal === 'sale'} label={t('sale')}
                    onPress={() => setV((p) => ({ ...p, deal: 'sale', kind: KINDS.sale.includes(p.kind) ? p.kind : '' }))} />
                  <Chip on={v.deal === 'rent'} label={t('rent')}
                    onPress={() => setV((p) => ({ ...p, deal: 'rent', kind: KINDS.rent.includes(p.kind) ? p.kind : '' }))} />
                </View>
                {!!v.deal && (
                  <>
                    <Label rtl={rtl}>{t('kind')}</Label>
                    <View style={[s.frame, s.grid, row]}>
                      {KINDS[v.deal].map((k) => {
                        const on = v.kind === k;
                        return (
                          <Pressable key={k} onPress={() => setV((p) => ({ ...p, kind: k }))}
                            style={[s.cat, s.subCat, on && { borderColor: colors.primary, backgroundColor: colors.primary + '18' }]}>
                            <KindArt kind={k} size={52} />
                            <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, on && { color: colors.primary, fontWeight: '800' }]} numberOfLines={3}>{KIND_L[k][L]}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </>
                )}
              </>
            ) : (
              <>
              <View style={[s.frame, s.grid, row]}>
                {(more[v.cat] || subsOf(v.cat).length <= SHOW + 1 || subsOf(v.cat).slice(0, SHOW).some((x) => x.id === v.sub) === false && !!v.sub ? subsOf(v.cat) : subsOf(v.cat).slice(0, SHOW)).map((x) => {
                  const on = v.sub === x.id;
                  return (
                    <Pressable key={x.id} onPress={() => setV((p) => ({ ...p, sub: x.id }))}
                      style={[s.cat, s.subCat, on && { borderColor: colors.primary, backgroundColor: colors.primary + '18' }]}>
                      <SubArt cat={v.cat} sub={x.id} size={52} />
                      <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, on && { color: colors.primary, fontWeight: '800' }]} numberOfLines={3}>{x[lang]}</Text>
                    </Pressable>
                  );
                })}
                {!more[v.cat] && subsOf(v.cat).length > SHOW + 1 && !(v.sub && !subsOf(v.cat).slice(0, SHOW).some((x) => x.id === v.sub)) && (<Pressable key="__more" onPress={() => setMore((m) => ({ ...m, [v.cat]: true }))} style={[s.cat, s.subCat]}>
                          <View style={s.allIcon}><Ionicons name="chevron-down" size={28} color={colors.primaryDark} /></View>
                          <Text maxFontSizeMultiplier={1.2} style={[s.catTxt, { color: colors.primary, fontWeight: '800' }]} numberOfLines={2}>{(lang === 'ar' ? 'المزيد' : 'Voir plus') + ' (' + (subsOf(v.cat).length - SHOW) + ')'}</Text>
                        </Pressable>)}
              </View>
              </>
            )}
          </View>
        )}
      </ScrollView>

      <View style={[s.foot, { paddingBottom: Math.max(40, useSafeAreaInsets().bottom + 12) }]}>
        <Pressable style={[s.btnMain, !complete && { opacity: 0.5 }]} disabled={!complete} onPress={confirm}>
          <Text style={s.btnMainTxt}>{t('pickOk')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  stepBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 12, paddingHorizontal: 4, backgroundColor: '#F3F8F4' },
  stepBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  stepBtnOn: { backgroundColor: colors.primary },
  stepTxt: { fontSize: 20, fontWeight: '700', color: colors.primary },
  stepTxtOn: { color: '#FFFFFF' },
  stepVal: { fontSize: 17, fontWeight: '700', color: colors.text },
  moreLink: { color: colors.primary, fontWeight: '800', fontSize: 14, paddingVertical: 4 },
  sugBox: { alignItems: 'center', gap: 10, marginTop: 8, padding: 10, borderRadius: radius.m, borderWidth: 1, borderColor: colors.primary, borderStyle: 'dashed', backgroundColor: colors.primary + '10' },
  sugTxt: { fontSize: 15, fontWeight: '800', color: colors.text },
  sugBtn: { backgroundColor: colors.primary, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 7 },
  sugBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 14 },
  swBox: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.l, paddingHorizontal: 12 },
  swRow: { alignItems: 'center', gap: 12, paddingVertical: 12 },
  swSep: { borderBottomWidth: 1, borderBottomColor: colors.border },
  swIc: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  swTxt: { fontSize: 16, fontWeight: '700', color: colors.text },
  swSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  sep: { height: 1, backgroundColor: colors.border, marginVertical: 8 },
  fold: { borderWidth: 1, borderColor: '#E0A526', borderRadius: 14, backgroundColor: colors.white, marginTop: 10, overflow: 'hidden' },
  foldHead: { alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: 12, backgroundColor: '#EEF5F0' },
  foldTitle: { flex: 1, fontSize: 15, fontWeight: '800', color: colors.primaryDark },
  foldBody: { padding: 12, gap: 8 },
  tick: { alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.primary, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10, backgroundColor: colors.white },
  tickOn: { borderColor: colors.primary, backgroundColor: colors.primary + '12' },
  tickTxt: { fontSize: 14, fontWeight: '600', color: colors.text },
  segRow: { gap: 8 },
  segBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.white, alignItems: 'center' },
  segOn: { borderColor: colors.primary, backgroundColor: colors.primary + '18' },
  segTxt: { fontSize: 15, fontWeight: '700', color: colors.text },
  segTxtOn: { color: colors.primary, fontWeight: '800' },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kbBar: { alignItems: 'flex-end', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#F3F3F3', borderTopWidth: 1, borderColor: colors.border },
  kbDone: { color: colors.primary, fontSize: 17, fontWeight: '800' },
  pvRow: { alignSelf: 'stretch', gap: 8, flexWrap: 'wrap' },
  pvBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flexGrow: 1, minWidth: 100, height: 44, borderRadius: 12 },
  pvLight: { backgroundColor: '#EEF5F0', borderWidth: 1, borderColor: colors.primary },
  pvTxtW: { color: '#fff', fontWeight: '800', fontSize: 15 },
  pvTxtD: { color: colors.primaryDark, fontWeight: '800', fontSize: 15 },
  kbNav: { color: colors.primaryDark, fontSize: 16, fontWeight: '700' },
  kbRow: { width: '100%', justifyContent: 'space-between', alignItems: 'center' },
  priceBox: { alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.m, backgroundColor: colors.white, paddingHorizontal: 12, minHeight: 48 },
  pill: { borderWidth: 1, borderColor: colors.line || '#D9D4C7', borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, backgroundColor: colors.white },
  pillFixed: { borderStyle: 'dashed', backgroundColor: '#F3F1EC' },
  pillOn: { borderColor: colors.primary, backgroundColor: colors.primary + '14' },
  pillTxt: { fontSize: 13.5, fontWeight: '600', color: colors.text },
  pillTxtOn: { color: colors.primary, fontWeight: '800' },
  priceIn: { flex: 1, borderWidth: 0, backgroundColor: 'transparent', padding: 0, fontSize: 22, fontWeight: '800', color: colors.text, writingDirection: 'ltr', textAlign: 'right' },
  priceUnit: { fontSize: 14, fontWeight: '700', color: colors.muted },
  cardSoft: { borderColor: '#F1EDE4', gap: 10, marginTop: 4 },
  cPhone: { color: colors.primaryDark, fontSize: 15, fontWeight: '700' },
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: '#E0A526', borderRadius: radius.l, padding: 10, gap: 6 },
  secRow: { justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  secT: { fontSize: 17, fontWeight: '800', color: colors.text },
  secGap: { marginTop: 6 },
  topBox: { marginTop: 8, padding: 10, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, backgroundColor: '#FBF5E6', gap: 8 },
  dash: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#E0A526', borderRadius: 14, padding: 8, backgroundColor: '#F7FBF8' },
  addPh: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 12, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.white },
  addPhTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 16 },
  tileAdd: { width: 64, height: 64, borderRadius: radius.m, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  tile: { width: 84, height: 84, borderRadius: radius.m, backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center', gap: 4 },
  tileTxt: { fontSize: 11, fontWeight: '700', color: colors.primaryDark },
  thumbS: { width: 64, height: 64, borderRadius: radius.m, overflow: 'hidden', backgroundColor: colors.border },
  catRow: { alignItems: 'center', gap: 12, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.m, backgroundColor: colors.white, padding: 10 },
  catRowTxt: { fontSize: 16, fontWeight: '700', color: colors.text },
  pickBlock: { backgroundColor: colors.white, borderWidth: 1, borderColor: '#E0A526', borderRadius: 14, padding: 10, gap: 8 },
  pickBlockTint: { backgroundColor: '#EEF5F0', borderColor: '#CFE3D6' },
  frame: { borderWidth: 1, borderColor: '#E0A526', borderRadius: radius.m, padding: 8, backgroundColor: colors.white },
  pickHead: { fontSize: 15, fontWeight: '800', color: colors.primaryDark },
  detBox: { backgroundColor: '#EEF5F0', borderRadius: 12, padding: 12, gap: 8, marginBottom: 12 },
  checkRow: { alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.m, backgroundColor: colors.white, paddingVertical: 12, paddingHorizontal: 14, marginVertical: 4 },
  checkTxt: { flex: 1, fontSize: 16, color: colors.text, fontWeight: '600' },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.white },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primary + '18' },
  chipTxt: { color: colors.text, fontWeight: '600' },
  chipTxtOn: { color: colors.primary, fontWeight: '800' },

  head: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8, backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.border, gap: 8 },
  stepOf: { color: colors.muted, fontWeight: '700' },
  stepCenter: { flex: 1, textAlign: 'center' },
  clearBtn: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1, borderColor: '#D6D2C8', backgroundColor: '#fff' },
  clearTxt: { color: colors.muted, fontSize: 12.5, fontWeight: '700' },
  clearOverlay: { flex: 1, backgroundColor: 'rgba(20,20,19,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  clearCard: { width: '100%', maxWidth: 340, backgroundColor: '#fff', borderRadius: 20, padding: 22, alignItems: 'center' },
  clearT: { fontSize: 18, fontWeight: '800', color: colors.text, textAlign: 'center' },
  clearM: { fontSize: 14, color: colors.muted, marginTop: 8, textAlign: 'center' },
  clearRow: { flexDirection: 'row', gap: 10, marginTop: 18, alignSelf: 'stretch' },
  clearB: { flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  clearCancel: { backgroundColor: '#eef4f0' },
  clearCancelT: { color: colors.primary, fontWeight: '800' },
  clearOk: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#B42318' },
  clearOkT: { color: '#B42318', fontWeight: '800' },
  stepMissing: { color: colors.muted },
  stepDone: { color: colors.primaryDark },
  restart: { color: colors.primary, fontSize: 13.5, fontWeight: '800' },
  restartRow: { justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 8 },
  restartInfo: { color: colors.muted, fontSize: 13 },
  restartBtn: { alignItems: 'center', gap: 5, borderWidth: 1, borderColor: colors.primary, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 12, backgroundColor: '#fff' },
  bar: { gap: 6 },
  barPart: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border },
  body: { padding: 16, paddingBottom: 40, gap: 10 },
  h1: { fontSize: 22, fontWeight: '800', color: colors.text },
  sub: { color: colors.muted, marginBottom: 4 },
  grid: { flexWrap: 'wrap', gap: 8 },
  // Pas de hauteur fixe : sur Android (texte souvent plus grand), la case s'agrandit au lieu de laisser la photo déborder
  cat: { width: '31%', minHeight: 104, borderWidth: 1, borderColor: colors.primary, borderRadius: radius.m, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'flex-start', paddingHorizontal: 6, paddingVertical: 8, gap: 5 },
  catTxt: { fontSize: 12, lineHeight: 16, textAlign: 'center', color: colors.text, fontWeight: '600' },
  subCat: { width: '22.5%', minHeight: 118, paddingHorizontal: 3 }, // 4 par rangée même sur les petits écrans
  allIcon: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#EEF5F0', alignItems: 'center', justifyContent: 'center' },
  backRow: { alignItems: 'center', gap: 6, paddingVertical: 4 },
  backTxt: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  subLine: { alignItems: 'center', paddingVertical: 10 },
  subLineTxt: { fontWeight: '700', fontSize: 15 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 8 },
  help: { fontSize: 13, color: colors.muted },
  err: { color: colors.danger, fontWeight: '600' },
  count: { color: colors.muted, marginTop: 8 },
  input: { borderWidth: 1, borderColor: colors.primary, borderRadius: radius.m, padding: 13, fontSize: 16, backgroundColor: colors.white, color: colors.text },
  chips: { flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.white },
  chipTxt: { fontSize: 14, fontWeight: '600', color: colors.text },
  photos: { flexWrap: 'wrap', gap: 8 },
  thumb: { width: '31.5%', aspectRatio: 1, borderRadius: radius.m, overflow: 'hidden', backgroundColor: colors.border },
  thumbImg: { width: '100%', height: '100%' },
  thumbOver: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  thumbErr: { color: '#fff', fontSize: 20, fontWeight: '800' },
  plateBtn: { position: 'absolute', top: 4, left: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(11,107,58,0.92)', alignItems: 'center', justifyContent: 'center' },
  plateOn: { backgroundColor: colors.primary },
  plateHint: { fontSize: 13, color: colors.primaryDark || colors.primary, marginTop: 6, fontWeight: '600' },
  mainTag: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(22,163,74,0.9)', color: '#fff', textAlign: 'center', fontSize: 11, fontWeight: '700', paddingVertical: 2 },
  del: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  delTxt: { color: '#fff', fontSize: 12, fontWeight: '800' },
  toggle: { alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 },
  moreBtn: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary, borderRadius: radius.m, padding: 14, alignItems: 'center', backgroundColor: '#EEF5F0', marginTop: 6 },
  moreTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 15 },
  mediaRow: { alignItems: 'center', justifyContent: 'space-between', gap: 12, backgroundColor: '#EEF5F0', borderRadius: radius.m, padding: 12 },
  mediaOk: { color: colors.primaryDark, fontWeight: '700', fontSize: 15 },
  linkDanger: { color: colors.danger, fontWeight: '700' },
  toggleTxt: { fontSize: 15, color: colors.text, flex: 1 },
  // Espace en bas : le bouton « + » de la barre d'onglets dépasse de 26 px et ne doit pas couvrir « Suivant »
  foot: { gap: 8, paddingTop: 12, paddingHorizontal: 12, paddingBottom: 40, // voir footPad (écrans à part)
    backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.border },
  btnMain: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 15, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  btnMainTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  okBtn: { width: '100%', height: 56, borderRadius: radius.m, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 10 },
  okBtnTxt: { fontSize: 17, fontWeight: '800' },
  okHalf: { flex: 1, width: undefined, marginTop: 0 },
  okOutline: { height: 48, borderWidth: 1.5, borderColor: colors.border, backgroundColor: 'transparent', marginBottom: 8 },
  pickBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.primary, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 14 },
  pickBtnOn: { borderColor: colors.primary },
  reqBad: { borderColor: '#B42318' },
  pickTxt: { fontSize: 16, color: colors.text, fontWeight: '600', flex: 1 },
  pickArrow: { fontSize: 16, color: colors.primary, marginLeft: 8 },
  sheetBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, maxHeight: '70%' },
  sheetTitle: { fontSize: 17, fontWeight: '800', color: colors.text, marginBottom: 10 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  sheetRowOn: { backgroundColor: colors.primary + '12' },
  sheetTxt: { fontSize: 16, color: colors.text, flex: 1 },
  sheetClose: { marginTop: 12, backgroundColor: '#EEF5F0', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  sheetCloseTxt: { color: colors.primaryDark, fontWeight: '700', fontSize: 16 },
  addBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnLight: { backgroundColor: '#EEF5F0', borderRadius: radius.m, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center' },
  btnLightTxt: { color: colors.primaryDark, fontSize: 16, fontWeight: '700' },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  centerTxt: { fontSize: 16, color: colors.muted, textAlign: 'center' },
  okT: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' },
});
