// Recruter des vendeurs : même écran que sur le site.
// Capture d'écran (ou texte) → l'agent remplit l'annonce → on enregistre le vendeur,
// on lui écrit sur WhatsApp, puis on publie son annonce avec son accord.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../../src/components/KeyboardScroll';
import { router, useFocusEffect } from 'expo-router';
import { api, cleanPhone, mediaUrl } from '../../src/api';
import { ltr } from '../../src/ltr';
import { CATEGORIES } from '../../src/categories';
import { pickPhotos } from '../../src/photos';
import { cropPhotos, nameFromLines, prepareShot, thumbOfShot, topOfShot } from '../../src/shotCrops';
import { SUB_KEY, subsOf } from '../../src/subcategories';
import AdForm from '../../src/components/AdForm';
import AdminGate from '../../src/components/AdminGate';
import { useAuth } from '../../src/auth';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';
import { Camera, Check, Phone, X } from 'lucide-react-native';
import { IconText } from '../../src/components/Icon';

const SITE = 'https://bi3li.net';
const PLAY = 'https://play.google.com/store/apps/details?id=net.bi3li.twa';
const APPSTORE = 'https://apps.apple.com/app/id6841390327';
const RC_SRC = ['fb', 'wa', 'tt', 'ig', 'other'];
const RC_ST = ['new', 'relance', 'contacted', 'accepted', 'published', 'refused'];
const ORDER = { relance: 0, accepted: 1, new: 2, contacted: 3, published: 4, refused: 5 };
const ST_COL = { new: '#5A3B00', relance: '#B3261E', contacted: '#555', accepted: '#0B6B3A', published: colors.primary, refused: '#999' };

// Textes (fr / ar), repris du site
const RX = {
  fr: {
    title: 'Recruter des vendeurs',
    intro: 'Trouvez une annonce sur Facebook, WhatsApp ou TikTok, faites une capture d’écran : l’agent prépare tout. Vous envoyez le message vous-même, puis vous publiez avec l’accord du vendeur.',
    today: 'Messages envoyés aujourd’hui : {n} / 30',
    todayTip: 'Pour protéger votre numéro WhatsApp, n’envoyez pas plus de 30 messages par jour, et jamais deux fois le même jour à la même personne.',
    newSeller: 'Nouveau vendeur', cancel: 'Annuler', shotBtn: 'Choisir la capture', reading: 'L’agent lit la capture…',
    orText: '… ou collez le texte de l’annonce', readText: 'Lire le texte', found: 'Annonce trouvée', editHint: 'vous pouvez corriger',
    adTitle: 'Titre', price: 'Prix (MRU)', desc: 'Description', dup: 'Ce numéro est déjà dans la liste ({s}). Il est affiché plus bas.', dupOther: 'Ce vendeur est déjà suivi par un autre membre de l’équipe.', noPhoto: 'Aucune photo trouvée dans la capture : vous les ajouterez dans le formulaire.', photosFound: 'Photos trouvées (sans le texte) — touchez × pour en retirer une',
    phone: 'Numéro du vendeur (8 chiffres)', name: 'Nom du vendeur', srcLbl: 'Trouvé sur', note: 'Note (groupe, lien…)', save: 'Enregistrer le vendeur',
    saved: 'Vendeur enregistré', errPhone: 'Numéro invalide (8 chiffres, commence par 2, 3 ou 4).', errName: 'Indiquez le nom du vendeur.',
    readOk: 'Capture lue : vérifiez les informations, puis enregistrez le vendeur.', noText: 'Aucun texte trouvé dans la capture.',
    limit: 'Limite de lectures atteinte pour aujourd’hui.', err: 'Action impossible. Vérifiez la connexion.',
    closeAdd: 'Fermer', team: 'Équipe', me: 'Moi', gone: 'Compte supprimé', noName: 'Sans nom', teamRow: '{t} vendeurs · {d} messages aujourd’hui · {k} d’accord · {p} publiés', teamAds: '{a} annonces ajoutées ({j} aujourd’hui)',
    teamHelp: 'Pour ajouter un recruteur : Administration → Utilisateurs → « Nommer recruteur ».', by: 'Recruté par {n}',
    stats: '{a} à contacter · {c} en attente · {k} d’accord · {p} publiés', search: 'Chercher un nom ou un numéro',
    empty: 'Aucun vendeur pour l’instant. Commencez par une capture d’écran.', all: 'Tous', more: 'Voir plus de vendeurs',
    st: { new: 'À contacter', relance: 'À relancer', contacted: 'Contacté', accepted: 'D’accord', published: 'Publié', refused: 'Refusé' },
    src: { fb: 'Facebook', wa: 'WhatsApp', tt: 'TikTok', ig: 'Instagram', other: 'Autre' },
    msg1: 'Envoyer le 1er message', msg1b: 'Renvoyer le 1er message', msg2: 'Relancer', yes: 'Il est d’accord', no: 'Il refuse',
    prep: 'Préparer et publier l’annonce', see: 'Voir l’annonce', more: 'Publier une autre annonce pour lui', back: 'Remettre « à contacter »',
    verify: 'Valider son numéro', verifySure: 'Confirmer : je lui ai parlé sur ce numéro', verifiedTag: '✓ Numéro vérifié',
    noWa: 'Pas de WhatsApp', noWaTag: '⚠ Pas de WhatsApp : contacter par SMS ou appel', waBack: 'Il a WhatsApp', call: 'Appeler', lang: 'Langue du message',
    isUser: 'Déjà inscrit sur Bi3li', tries: '{n} message(s) · dernier {d}', maxTries: 'Déjà 3 messages sans réponse : n’insistez plus, marquez « Refusé ».',
    edit: 'Modifier', edSave: 'Enregistrer', del: 'Supprimer de la liste', delSure: 'Confirmer : supprimer', delAsk: 'Retirer ce vendeur de la liste ?',
    unit: { min: 'min', h: 'h', d: 'j', now: 'à l’instant' },
  },
  ar: {
    title: 'جلب البائعين',
    intro: 'ابحث عن إعلان على فيسبوك أو واتساب أو تيك توك، وخذ لقطة شاشة: الوكيل يجهز كل شيء. ترسل الرسالة بنفسك، ثم تنشر بموافقة البائع.',
    today: 'الرسائل المرسلة اليوم: {n} / 30',
    todayTip: 'لحماية رقم واتساب، لا ترسل أكثر من 30 رسالة في اليوم، ولا ترسل مرتين لنفس الشخص في نفس اليوم.',
    newSeller: 'بائع جديد', cancel: 'إغلاق', shotBtn: 'اختر اللقطة', reading: 'الوكيل يقرأ اللقطة…',
    orText: '… أو الصق نص الإعلان', readText: 'اقرأ النص', found: 'الإعلان الموجود', editHint: 'يمكنك التصحيح',
    adTitle: 'العنوان', price: 'السعر (أوقية جديدة)', desc: 'الوصف', dup: 'هذا الرقم موجود في القائمة ({s}). تجده في الأسفل.', dupOther: 'هذا البائع يتابعه عضو آخر في الفريق.', noPhoto: 'لم يتم العثور على صور في اللقطة: ستضيفها في الاستمارة.', photosFound: 'الصور الموجودة (بدون النص) — اضغط × لحذف صورة',
    phone: 'رقم البائع (8 أرقام)', name: 'اسم البائع', srcLbl: 'وجدته على', note: 'ملاحظة (المجموعة، الرابط…)', save: 'حفظ البائع',
    saved: 'تم حفظ البائع', errPhone: 'رقم غير صحيح (8 أرقام، يبدأ بـ 2 أو 3 أو 4).', errName: 'اكتب اسم البائع.',
    readOk: 'تمت قراءة اللقطة: تحقق من المعلومات ثم احفظ البائع.', noText: 'لم يُعثر على نص في اللقطة.',
    limit: 'تم بلوغ حد القراءة لليوم.', err: 'تعذّر تنفيذ الإجراء. تحقق من الاتصال.',
    closeAdd: 'إغلاق', team: 'الفريق', me: 'أنا', gone: 'حساب محذوف', noName: 'بدون اسم', teamRow: '{t} بائع · {d} رسالة اليوم · {k} موافق · {p} منشور', teamAds: '{a} إعلان مضاف ({j} اليوم)',
    teamHelp: 'لإضافة عضو: الإدارة ← المستخدمون ← «تعيين كجالب بائعين».', by: 'جلبه {n}',
    stats: '{a} للتواصل · {c} في الانتظار · {k} موافق · {p} منشور', search: 'ابحث عن اسم أو رقم',
    empty: 'لا يوجد بائعون بعد. ابدأ بلقطة شاشة.', all: 'الكل', more: 'عرض المزيد من البائعين',
    st: { new: 'للتواصل', relance: 'للتذكير', contacted: 'تم التواصل', accepted: 'موافق', published: 'تم النشر', refused: 'رفض' },
    src: { fb: 'فيسبوك', wa: 'واتساب', tt: 'تيك توك', ig: 'إنستغرام', other: 'آخر' },
    msg1: 'إرسال الرسالة الأولى', msg1b: 'إعادة إرسال الرسالة الأولى', msg2: 'تذكير', yes: 'وافق', no: 'رفض',
    prep: 'تجهيز الإعلان ونشره', see: 'عرض الإعلان', more: 'نشر إعلان آخر له', back: 'إرجاع إلى «للتواصل»',
    verify: 'توثيق رقمه', verifySure: 'تأكيد: تحدثت معه على هذا الرقم', verifiedTag: '✓ رقم موثّق',
    noWa: 'ليس عنده واتساب', noWaTag: '⚠ ليس عنده واتساب: تواصل عبر الرسائل القصيرة أو الاتصال', waBack: 'عنده واتساب', call: 'اتصال', lang: 'لغة الرسالة',
    isUser: 'مسجل في بيعلي', tries: '{n} رسالة · آخرها {d}', maxTries: '3 رسائل بدون رد: لا تلح، ضع «رفض».',
    edit: 'تعديل', edSave: 'حفظ', del: 'حذف من القائمة', delSure: 'تأكيد الحذف', delAsk: 'حذف هذا البائع من القائمة؟',
    unit: { min: 'دقيقة', h: 'ساعة', d: 'يوم', now: 'الآن' },
  },
};

// Messages WhatsApp (repris du site)
const MSG = {
  fr: {
    m1: '🟢 Bi3li | بيعلي\n👋 Bonjour{n},\n✨ J’ai vu votre annonce « {t} » sur {s}.\n💡 Nous sommes Bi3li, une application mauritanienne de petites annonces, gratuite.\n📥 Téléchargez l’application :\n▶️ Télécharger sur Google Play :\n' + PLAY + '\n🍎 Télécharger sur l’App Store :\n' + APPSTORE + '\n📢 Nous pouvons publier votre annonce gratuitement, vous n’avez rien à faire.\n🤝 Vous êtes d’accord ?',
    m2: 'Bonjour{n}, je reviens vers vous pour votre annonce « {t} ».\nL’offre tient toujours : nous la publions gratuitement pour vous sur Bi3li.\nSi cela ne vous intéresse pas, pas de problème : dites-le-moi simplement et je ne vous dérangerai plus.',
    m3: 'Bonjour{n},\nVotre annonce « {t} » est en ligne sur Bi3li : {l}\nPour entrer dans votre compte :\nNuméro : {p}\nCode secret : {w}\nAvec ce code, vous pouvez modifier ou supprimer votre annonce quand vous voulez sur ' + SITE + '\nMerci !',
    m3b: 'Bonjour{n},\nVotre annonce « {t} » est en ligne sur Bi3li : {l}\nElle est dans votre compte :\nNuméro : {p}\nCode secret : votre code habituel\nVous pouvez la modifier ou la supprimer quand vous voulez sur ' + SITE + '\nMerci !',
    anAd: 'votre article',
  },
  ar: {
    m1: '🟢 Bi3li | بيعلي\n👋 السلام عليكم{n}،\n✨ شفت إعلانك «{t}» على {s}.\n💡 نحن بيعلي، تطبيق موريتاني جديد ومجاني للإعلانات.\n📥 حمّل التطبيق الآن:\n▶️ حمّل من Google Play:\n' + PLAY + '\n🍎 حمّل من App Store:\n' + APPSTORE + '\n📢 نقدر ننشر إعلانك مجاناً، وما تحتاج تدير شي.\n🤝 توافق؟',
    m2: 'السلام عليكم{n}، أعود إليك بخصوص إعلانك «{t}».\nما زال العرض قائماً: ننشره لك مجاناً في بيعلي.\nإذا لم تكن مهتماً، لا مشكلة، أخبرني فقط ولن أزعجك مرة أخرى.',
    m3: 'السلام عليكم{n}،\nإعلانك «{t}» منشور الآن في بيعلي: {l}\nلدخول حسابك:\nالرقم: {p}\nالرقم السري: {w}\nبهذا الرقم السري يمكنك تعديل إعلانك أو حذفه متى شئت على ' + SITE + '\nشكراً!',
    m3b: 'السلام عليكم{n}،\nإعلانك «{t}» منشور الآن في بيعلي: {l}\nهو في حسابك:\nالرقم: {p}\nالرقم السري: رقمك السري المعتاد\nيمكنك تعديله أو حذفه متى شئت على ' + SITE + '\nشكراً!',
    anAd: 'منتجك',
  },
};

const SCHEMA = CATEGORIES.filter((c) => c.id !== 'covoit').map((c) => c.id + ' (' + c.fr + ') : ' + (subsOf(c.id).map((x) => x.id).join(', ') || '—')).join('\n') + '\nimmo : préciser deal = sale (vente) ou rent (location)';
const isAr = (x) => /[؀-ۿ]/.test(x || '');
// Le premier message part en arabe ; le bouton « ع / FR » permet de passer en français pour un vendeur donné.
const fmt = (str, v) => Object.entries(v).reduce((x, [a, b]) => x.split('{' + a + '}').join(b), str);
const phoneFrom = (txt) => {
  const m = String(txt || '').replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).match(/(?:\+?222[\s.-]*)?([234]\d)[\s.-]?(\d{2})[\s.-]?(\d{2})[\s.-]?(\d{2})\b/);
  return m ? m[1] + m[2] + m[3] + m[4] : '';
};
const rawOf = (tx) => {
  const clean = String(tx || '').replace(/(\+?222)?[\s.]*[234]\d([\s.-]?\d{2}){3}/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const first = (clean.split(/\n/).map((x) => x.trim()).filter((x) => x.replace(/[^\w؀-ۿ]/g, '').length > 2)[0] || '');
  return { title: first.length > 70 ? first.slice(0, 70).replace(/\s+\S*$/, '') : first, desc: clean.slice(0, 1000) };
};
// Annonce à partir de la réponse de l'agent (catégorie et type seulement s'ils sont reconnus)
function toItem(it, desc) {
  const cat = it && CATEGORIES.some((c) => c.id === it.cat && c.id !== 'covoit') ? it.cat : '';
  const sub = cat && subsOf(cat).some((x) => x.id === it.type) ? it.type : '';
  return { cat, title: it?.title || '', desc: desc || it?.desc || '', price: it?.price || 0, city: it?.city || '', hood: it?.hood || '', ...(sub && SUB_KEY[cat] ? { [SUB_KEY[cat]]: sub } : {}) };
}
// Le statut « à relancer » : contacté il y a plus de 2 jours, moins de 3 messages
const stateOf = (p) => (p.status === 'contacted' && (p.tries || 0) < 3 && Date.now() - p.contacted > 2 * 86400000 ? 'relance' : (p.status || 'new'));
const startOfToday = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.getTime(); };
function ago(ts, u, ar) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return u.now;
  if (m < 60) return ar ? 'منذ ' + m + ' ' + u.min : 'il y a ' + m + ' ' + u.min;
  const h = Math.floor(m / 60);
  if (h < 24) return ar ? 'منذ ' + h + ' ' + u.h : 'il y a ' + h + ' ' + u.h;
  const d = Math.floor(h / 24);
  const dw = d === 1 ? 'يوم' : d === 2 ? 'يومين' : d <= 10 ? 'أيام' : 'يوماً';
  return ar ? 'منذ ' + d + ' ' + dw : 'il y a ' + d + ' ' + u.d;
}

export default function Recruit() {
  const bottomInset = useSafeAreaInsets().bottom; // fin de liste au-dessus des boutons du téléphone
  const { user } = useAuth();
  const { lang, rtl } = useLang();
  const R = RX[lang];
  const t = (k, v) => (v ? fmt(R[k], v) : R[k]);
  const al = rtl ? { textAlign: 'right', writingDirection: rtl ? 'rtl' : 'ltr' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };

  const [list, setList] = useState(null);
  const [posted, setPosted] = useState({});
  const [form, setForm] = useState({ phone: '', name: '', src: 'fb', note: '', txt: '', item: null, thumb: '', photos: [] });
  const [showForm, setShowForm] = useState(false);
  const [reading, setReading] = useState(false);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [target, setTarget] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [langOf, setLangOf] = useState({}); // langue choisie par vendeur (id → fr | ar)
  const [verAsk, setVerAsk] = useState(null);
  const [delAsk, setDelAsk] = useState(null);
  const [ed, setEd] = useState(null); // vendeur en cours de modification
  const [pane, setPane] = useState(null); // 'add' : nouveau vendeur · 'team' : l'équipe (sinon : seulement la liste)
  const [res, setRes] = useState(null); // annonce publiée pour un vendeur : accès à lui envoyer (comme sur le site)

  const load = useCallback(async () => {
    const r = await api.adminProspects();
    setList(r.prospects || []);
    setPosted(r.posted || {});
  }, []);

  useFocusEffect(useCallback(() => {
    // administrateur ou جالب بائعين (recruteur désigné dans Admin > Utilisateurs)
    if (!user?.admin && !user?.recruiter) return;
    load().catch(() => setMsg(t('err')));
  }, [user?.admin, user?.recruiter, load]));

  async function act(fn) {
    setBusy(true); setMsg('');
    try { await fn(); await load(); }
    catch { setMsg(t('err')); }
    finally { setBusy(false); }
  }

  const rows = list || [];
  const cnt = { new: 0, relance: 0, contacted: 0, accepted: 0, published: 0, refused: 0 };
  rows.forEach((p) => { cnt[stateOf(p)]++; });
  const today = rows.filter((p) => p.contacted >= startOfToday() && (!p.ownerId || p.ownerId === user?.id)).length;
  const query = q.trim();
  // Affichage par lots de 30 cartes (les compteurs et la recherche portent toujours sur toute la liste)
  const [showN, setShowN] = useState(30);
  const shown = rows
    .filter((p) => (filter === 'all' || stateOf(p) === filter)
      && (!query || (p.name || '').includes(query) || String(p.phone).includes(query.replace(/\D/g, ''))))
    .sort((a, b) => ORDER[stateOf(a)] - ORDER[stateOf(b)] || (b.updated || 0) - (a.updated || 0));

  useEffect(() => { setShowN(30); }, [filter, query]);

  // Équipe (admin seulement) : une ligne par recruteur
  const team = {};
  if (user?.admin) {
    rows.forEach((p) => {
      const k = p.ownerId || user.id;
      // compte du recruteur supprimé : on l'écrit clairement au lieu de « ? »
      const nm = p.ownerId && p.ownerId !== user.id ? (p.ownerGone ? t('gone') : (p.ownerName || p.ownerPhone || t('noName'))) : t('me');
      const o = team[k] || (team[k] = { n: nm, tot: 0, today: 0, ok: 0, pub: 0 });
      o.tot++;
      if (p.contacted >= startOfToday()) o.today++;
      if (p.status === 'accepted') o.ok++;
      if (p.status === 'published') o.pub++;
    });
  }
  const teamKeys = Object.keys(team);
  const showTeam = teamKeys.length > 1 || teamKeys.some((k) => k !== user?.id);

  function resetForm() {
    setForm({ phone: '', name: '', src: 'fb', note: '', txt: '', item: null, thumb: '', photos: [] });
  }

  function save() {
    if (!/^[234]\d{7}$/.test(cleanPhone(form.phone))) { setMsg(t('errPhone')); return; }
    if (!form.name.trim()) { setMsg(t('errName')); return; }
    // numéro déjà dans la liste : message clair (comme sur le site) et on affiche ce vendeur
    (async () => {
      setBusy(true); setMsg('');
      try {
        await api.adminAddProspect({ phone: cleanPhone(form.phone), name: form.name.trim(), src: form.src, note: form.note.trim(), txt: form.txt, item: form.item, thumb: form.thumb || '', photos: form.photos || [] });
        resetForm();
        setShowForm(false);
        setPane(null);
        setFilter('all');
        setMsg(t('saved'));
        await load();
      } catch (e) {
        if (e.code === 'dup') {
          if (e.data?.other) { setMsg(t('dupOther')); return; }
          setMsg(t('dup').replace('{s}', RX[lang === 'ar' ? 'ar' : 'fr'].st[e.data?.status || 'new'] || ''));
          setFilter('all'); setQ(cleanPhone(form.phone));
        } else setMsg(t('err'));
      } finally { setBusy(false); }
    })();
  }

  // Agent : capture d'écran d'annonce → formulaire rempli, comme sur le site :
  // photos du produit découpées de la capture, nom du vendeur lu en haut de la publication,
  // titre et description gardés tels que le vendeur les a écrits (hassaniya)
  async function readShot() {
    let p;
    try { [p] = await pickPhotos('library', 1); } catch { setMsg(t('err')); return; }
    if (!p) return;
    setReading(true); setMsg('');
    try {
      const shot = await prepareShot(p);
      const thumb = await thumbOfShot(shot).catch(() => '');
      setForm((f) => ({ ...f, thumb, photos: [], item: null, txt: '', _autoName: false, _autoNote: false }));
      // lecture du texte par l'IA (réseau) pendant qu'on découpe les photos
      const read = api.aiRead({ img: shot.img, lang: lang === 'ar' ? 'ar' : 'fr', schema: SCHEMA });
      const who = topOfShot(shot).then((img) => api.aiWho({ img })).then((d) => nameFromLines(d.lines)).catch(() => ({}));
      let photos = [];
      try { photos = await cropPhotos(shot); } catch { photos = []; }
      setForm((f) => ({ ...f, photos }));
      const r = await read;
      if (r.limit) { setMsg(t('limit')); return; }
      const it = (r.items || [])[0];
      const tx = String(r.text || '').trim();
      if (!it && !tx) { setMsg(t('noText')); return; }
      const raw = rawOf(tx);
      const item = toItem(it, raw.desc || tx);
      if (raw.title) item.title = raw.title;
      let ph = String(it?.phone || '').replace(/\D/g, '').slice(-8);
      if (!/^[234]\d{7}$/.test(ph)) ph = phoneFrom(tx);
      let sl = String(it?.seller || '').replace(/\s+/g, ' ').trim().slice(0, 30);
      const gr = String(it?.group || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (sl && gr && sl === gr) sl = '';
      const grp = (g) => (lang === 'ar' ? 'المجموعة: ' : 'Groupe : ') + g;
      setForm((f) => ({
        ...f, src: 'fb', txt: tx, item,
        phone: f.phone || ph || '',
        name: f.name.trim() ? f.name : sl, _autoName: !f.name.trim() && !!sl,
        note: f.note.trim() ? f.note : (gr ? grp(gr) : ''), _autoNote: !f.note.trim() && !!gr,
      }));
      setShowForm(true);
      setMsg(t('readOk'));
      // nom lu en haut de la capture : plus fiable que celui de l'IA générale
      who.then((w) => {
        if (!w || (!w.seller && !w.group)) return;
        setForm((f) => ({
          ...f,
          ...(w.seller && (!f.name.trim() || f._autoName) ? { name: w.seller, _autoName: true } : {}),
          ...(w.group && (!f.note.trim() || f._autoNote) ? { note: grp(w.group), _autoNote: true } : {}),
        }));
      });
    } catch { setMsg(t('err')); }
    finally { setReading(false); }
  }

  // Texte collé à la main (sans capture)
  async function readText() {
    if (!form.txt.trim()) return;
    setReading(true); setMsg('');
    try {
      const r = await api.aiParse({ text: form.txt, multi: false, schema: SCHEMA });
      const raw = rawOf(form.txt);
      const item = toItem((r.items || [])[0], raw.desc);
      if (raw.title) item.title = raw.title;
      const ph = phoneFrom(form.txt);
      setForm((f) => ({ ...f, item, phone: f.phone || ph }));
    } catch { setMsg(t('err')); }
    finally { setReading(false); }
  }

  // Message WhatsApp (ou SMS si le vendeur n'a pas WhatsApp)
  function contact(p, kind, markContacted) {
    const L = langOf[p.id] || 'ar';
    const body = fmt(MSG[L][kind], {
      n: p.name ? ' ' + p.name : '',
      t: (p.item && p.item.title) || MSG[L].anAd,
      s: RX[L].src[p.src || 'fb'] || RX[L].src.fb,
    });
    const url = p.nowa
      ? 'sms:+222' + cleanPhone(p.phone) + '?&body=' + encodeURIComponent(body)
      : 'https://wa.me/222' + cleanPhone(p.phone) + '?text=' + encodeURIComponent(body);
    Linking.openURL(url).catch(() => setMsg(t('err')));
    if (markContacted) act(() => api.adminUpdateProspect(p.id, { contacted: true }));
  }

  function saveEdit(p) {
    const E = ed;
    if (!/^[234]\d{7}$/.test(E.phone)) { setMsg(t('errPhone')); return; }
    if (!E.name.trim()) { setMsg(t('errName')); return; }
    setEd(null);
    act(() => api.adminUpdateProspect(p.id, {
      name: E.name.trim(), phone: E.phone,
      item: { ...(p.item || {}), title: E.title, desc: E.desc, price: +E.price.replace(/\D/g, '') || 0 },
    }));
  }

  // Publication : on ouvre le formulaire d'annonce pour ce vendeur
  function prep(p) {
    setTarget({
      kind: 'prospect', id: p.id, phone: p.phone, name: p.name,
      // annonce pré-remplie (comme sur le site) ; « une autre annonce » repart de zéro
      item: p.item || null, photos: p.item ? (p.photos || []).slice(0, 8) : [],
      onDone: (r) => { setTarget(null); setRes({ ...r, p }); setMsg(''); load(); },
    });
  }

  if (target) {
    return (
      <AdminGate allowRecruiter title={t('title')}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={[s.topBar, row]}>
            <Text style={[s.b, { flex: 1 }, al]} numberOfLines={1}>{target.name} · {ltr('+222 ' + String(target.phone).replace(/(\d{2})(?=\d)/g, '$1 '))}</Text>
            <Pressable onPress={() => setTarget(null)}><Text style={s.link}>{t('cancel')}</Text></Pressable>
          </View>
          <AdForm adminTarget={target} />
        </View>
      </AdminGate>
    );
  }

  // Boutons d'un vendeur, selon son statut (comme sur le site)
  function buttonsFor(p, st) {
    const b = [];
    const lg = langOf[p.id] || 'ar';
    const langBtn = { label: lg === 'ar' ? 'FR' : 'ع', title: t('lang'), onPress: () => setLangOf({ ...langOf, [p.id]: lg === 'ar' ? 'fr' : 'ar' }) };
    const noWaBtn = (st === 'new' || st === 'contacted' || st === 'relance')
      ? (p.nowa
        ? [{ label: t('call'), icon: Phone, onPress: () => Linking.openURL('tel:+222' + cleanPhone(p.phone)).catch(() => {}) },
          { label: t('waBack'), onPress: () => act(() => api.adminUpdateProspect(p.id, { nowa: false })) }]
        : [{ label: t('noWa'), onPress: () => act(() => api.adminUpdateProspect(p.id, { nowa: true })) }])
      : [];
    if (st === 'new') b.push({ label: t('msg1'), primary: true, onPress: () => contact(p, 'm1', true) }, langBtn, ...noWaBtn);
    if (st === 'contacted' || st === 'relance') {
      b.push({ label: t('msg1b'), onPress: () => contact(p, 'm1', false) });
      if ((p.tries || 0) < 3) b.push({ label: t('msg2'), primary: st === 'relance', onPress: () => contact(p, 'm2', true) });
      b.push(langBtn, ...noWaBtn);
      b.push({ label: t('yes'), primary: true, onPress: () => act(() => api.adminUpdateProspect(p.id, { status: 'accepted' })) });
      b.push({ label: t('no'), onPress: () => act(() => api.adminUpdateProspect(p.id, { status: 'refused' })) });
    }
    if (st === 'accepted') {
      b.push({ label: t('prep'), primary: true, onPress: () => prep(p) });
      b.push({ label: t('no'), onPress: () => act(() => api.adminUpdateProspect(p.id, { status: 'refused' })) });
    }
    if (st === 'published') {
      if (p.adId) b.push({ label: t('see'), onPress: () => Linking.openURL(SITE + '/?annonce=' + p.adId).catch(() => {}) });
      b.push({ label: t('more'), primary: true, onPress: () => prep({ ...p, item: null }) });
    }
    if (!p.verified && st !== 'refused') {
      if (verAsk === p.id) b.push({ label: t('verifySure'), primary: true, onPress: () => { setVerAsk(null); act(() => api.adminVerifyProspect(p.id)); } });
      else b.push({ label: t('verify'), onPress: () => setVerAsk(p.id) });
    }
    if (st === 'refused') b.push({ label: t('back'), onPress: () => act(() => api.adminUpdateProspect(p.id, { status: 'new' })) });
    if (st !== 'published') {
      b.push({ label: t('edit'), onPress: () => setEd({ id: p.id, name: p.name || '', phone: p.phone, title: p.item?.title || '', desc: p.item?.desc || '', price: p.item?.price ? String(p.item.price) : '' }) });
      if (delAsk === p.id) b.push({ label: t('delSure'), danger: true, onPress: () => { setDelAsk(null); act(() => api.adminDeleteProspect(p.id)); } });
      else b.push({ label: '', icon: X, onPress: () => setDelAsk(p.id) });
    }
    return b;
  }

  function card(p) {
    const st = stateOf(p);
    const lg = langOf[p.id] || 'ar';
    const pic = (p.photos && p.photos[0]) || p.thumb;
    const it = p.item || {};
    const editing = ed && ed.id === p.id;
    return (
      <View key={p.id} style={s.card}>
        <View style={[s.head, row]}>
          {/* photo du serveur : adresse /api/media/… à compléter (sinon la case reste vide) */}
          {!!pic && <Image source={{ uri: /^(data:|https?:)/.test(pic) ? pic : mediaUrl(pic) }} style={s.thumb} />}
          <View style={{ flex: 1, gap: 3 }}>
            <View style={[s.between, row]}>
              <Text style={[s.b, { flexShrink: 1 }, al]}>{p.name}</Text>
              <Text style={[s.badge, { color: ST_COL[st], borderColor: ST_COL[st] }]}>{RX[lang].st[st] || st}</Text>
            </View>
            <Text style={[s.muted, al]}>{ltr('+222 ' + String(p.phone).replace(/(\d{2})(?=\d)/g, '$1 '))} · {RX[lang].src[p.src] || RX[lang].src.other}{p.registered ? ' · ✓ ' + t('isUser') : ''}</Text>
            {!!p.verified && <Text style={[s.tag, al]}>{t('verifiedTag')}</Text>}
            {!!p.nowa && <Text style={[s.warn, al]}>{t('noWaTag')}</Text>}
            {!!user?.admin && !!p.ownerId && p.ownerId !== user.id && <Text style={[s.owner, al]}>{t('by', { n: p.ownerGone ? t('gone') : (p.ownerName || p.ownerPhone || t('noName')) })}</Text>}
            {!!it.title && <Text style={[s.itemT, al]}>{it.title}{it.price ? ' · ' + Number(it.price).toLocaleString('fr-FR') + ' MRU' : ''}</Text>}
            {!!p.note && <Text style={[s.muted, al]}>{p.note}</Text>}
            {!!p.tries && <Text style={[s.muted, al]}>{t('tries', { n: p.tries, d: ago(p.contacted, R.unit, lang === 'ar') })}</Text>}
            {(st === 'contacted' || st === 'relance') && (p.tries || 0) >= 3 && <Text style={[s.warn, al]}>{t('maxTries')}</Text>}
          </View>
        </View>

        {editing ? (
          <View style={{ gap: 6 }}>
            <Text style={[s.label, al]}>{t('name')}</Text>
            <TextInput value={ed.name} onChangeText={(v) => setEd({ ...ed, name: v })} maxLength={30} style={[s.input, al]} />
            <Text style={[s.label, al]}>{t('phone')}</Text>
            <TextInput value={ed.phone} onChangeText={(v) => setEd({ ...ed, phone: v.replace(/\D/g, '').slice(0, 8) })} keyboardType="number-pad" maxLength={8} style={[s.input, { textAlign: 'left' }]} />
            <Text style={[s.label, al]}>{t('adTitle')}</Text>
            <TextInput value={ed.title} onChangeText={(v) => setEd({ ...ed, title: v })} maxLength={70} style={[s.input, al]} />
            <Text style={[s.label, al]}>{t('price')}</Text>
            <TextInput value={ed.price} onChangeText={(v) => setEd({ ...ed, price: v.replace(/\D/g, '') })} keyboardType="number-pad" style={[s.input, { textAlign: 'left' }]} />
            <Text style={[s.label, al]}>{t('desc')}</Text>
            <TextInput value={ed.desc} onChangeText={(v) => setEd({ ...ed, desc: v })} multiline maxLength={1000} style={[s.input, s.area, al]} />
            <View style={[s.btns, row]}>
              <Pressable disabled={busy} style={[s.btn, s.on]} onPress={() => saveEdit(p)}><Text style={s.onTxt}>{t('edSave')}</Text></Pressable>
              <Pressable style={s.btn} onPress={() => setEd(null)}><Text style={s.btnTxt}>{t('cancel')}</Text></Pressable>
            </View>
          </View>
        ) : (
          <View style={[s.btns, row]}>
            {buttonsFor(p, st).map((x, i) => (
              <Pressable key={i} disabled={busy} onPress={x.onPress}
                style={[s.btn, x.primary && s.on, x.danger && s.danger]}>
                <IconText icon={x.icon} rtl={rtl} center size={16} gap={5} style={[x.primary ? s.onTxt : s.btnTxt, x.danger && { color: colors.danger }]} text={x.label} />
              </Pressable>
            ))}
          </View>
        )}
      </View>
    );
  }

  return (
    <AdminGate allowRecruiter title={t('title')}>
      <KeyboardScroll style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + bottomInset }} keyboardShouldPersistTaps="handled">
        <Text style={[s.intro, al]}>{t('intro')}</Text>

        {/* Annonce publiée pour un vendeur : on lui envoie le lien et ses accès (comme sur le site) */}
        {!!res && (() => {
          const L = langOf[res.p.id] || 'ar';
          const pp = String(res.phone || res.p.phone).replace(/\D/g, '').slice(-8);
          const body = fmt(MSG[L][res.existed || !res.pass ? 'm3b' : 'm3'], {
            n: res.p.name ? ' ' + res.p.name : '', t: res.ad?.title || MSG[L].anAd,
            l: SITE + '/?annonce=' + (res.ad?.id || ''), p: pp, w: res.pass || '',
          });
          const nowa = !!res.p.nowa;
          const wa = () => Linking.openURL('https://wa.me/222' + pp + '?text=' + encodeURIComponent(body)).catch(() => {});
          const sms = () => Linking.openURL('sms:+222' + pp + '?&body=' + encodeURIComponent(body)).catch(() => {});
          const ar = lang === 'ar';
          return (
            <View style={s.resBox}>
              <Text style={[s.resT, al]}>✓ {(ar ? 'تم نشر الإعلان لـ {n}!' : 'Annonce publiée pour {n} !').replace('{n}', res.name || res.p.name || '')}</Text>
              <Text style={[s.b, al]}>{res.existed || !res.pass
                ? (ar ? 'أضيف إلى حسابه الموجود' : 'Ajoutée à son compte existant') + ' (' + ltr('+222 ' + pp.replace(/(\d{2})(?=\d)/g, '$1 ')) + ')'
                : (ar ? 'تم إنشاء الحساب: ' : 'Compte créé : ') + ltr(pp.replace(/(\d{2})(?=\d)/g, '$1 ')) + (ar ? ' · الرقم السري ' : ' · code ') + res.pass}</Text>
              <Pressable style={[s.resBtn, { backgroundColor: nowa ? colors.primary : '#25D366' }]} onPress={nowa ? sms : wa}>
                <Text style={s.resBtnTxt}>{nowa ? (ar ? 'أرسل له بيانات الدخول برسالة قصيرة' : 'Envoyer ses accès par SMS') : (ar ? 'أرسل له بيانات الدخول على واتساب' : 'Envoyer ses accès sur WhatsApp')}</Text>
              </Pressable>
              <Pressable style={[s.resBtn, s.resLight]} onPress={nowa ? wa : sms}>
                <Text style={[s.resBtnTxt, { color: colors.primaryDark }]}>{nowa ? (ar ? 'على واتساب' : 'Sur WhatsApp') : (ar ? 'برسالة قصيرة SMS' : 'Par SMS')}</Text>
              </Pressable>
              <View style={[row, { gap: 8 }]}>
                {!!res.ad?.id && <Pressable style={[s.resBtn, s.resLight, { flex: 1 }]} onPress={() => router.push('/annonce/' + res.ad.id)}><Text style={[s.resBtnTxt, { color: colors.primaryDark }]}>{ar ? 'عرض الإعلان' : 'Voir l’annonce'}</Text></Pressable>}
                <Pressable style={[s.resBtn, s.resLight, { flex: 1 }]} onPress={() => setRes(null)}><Text style={[s.resBtnTxt, { color: colors.primaryDark }]}>{ar ? 'تم' : 'C’est fait'}</Text></Pressable>
              </View>
            </View>
          );
        })()}

        <View style={[s.tipBox, { backgroundColor: today >= 30 ? '#FDE7E7' : '#EEF5F0' }]}>
          <Text style={[s.b, al, today >= 30 && { color: '#8A1C1C' }]}>{t('today', { n: today })}</Text>
          <Text style={[s.muted, al, today >= 30 && { color: '#8A1C1C' }]}>{t('todayTip')}</Text>
        </View>

        {/* Deux boutons en haut : l'ajout et l'équipe s'ouvrent seulement quand on en a besoin (page plus légère) */}
        <View style={[row, { gap: 8 }]}>
          <Pressable style={[s.paneBtn, pane === 'add' && s.paneOn]} onPress={() => setPane(pane === 'add' ? null : 'add')}>
            <IconText icon={pane === 'add' ? X : Camera} rtl={rtl} center size={18} style={[s.paneTxt, pane === 'add' && { color: '#fff' }]} text={pane === 'add' ? t('closeAdd') : t('newSeller')} />
          </Pressable>
          {showTeam && (
            <Pressable style={[s.paneBtn, pane === 'team' && s.paneOn]} onPress={() => setPane(pane === 'team' ? null : 'team')}>
              <Text style={[s.paneTxt, pane === 'team' && { color: '#fff' }]}>{t('team')} ({Object.keys(team).length})</Text>
            </Pressable>
          )}
        </View>

        {pane === 'add' && (
        <View style={s.card}>
          <Pressable disabled={reading || busy} style={[s.bigBtn, (reading || busy) && { opacity: 0.5 }]} onPress={readShot}>
            <IconText icon={Camera} rtl={rtl} center size={18} style={s.onTxt} text={t('shotBtn')} />
          </Pressable>
          {reading && <View style={[s.btns, row, { alignItems: 'center' }]}><ActivityIndicator color={colors.primary} /><Text style={[s.b, al]}>{t('reading')}</Text></View>}
          <Text style={[s.label, al]}>{t('orText')}</Text>
          <TextInput value={form.txt} onChangeText={(v) => setForm({ ...form, txt: v })} multiline style={[s.input, s.area, al]} />
          <Pressable disabled={reading || !form.txt.trim()} style={[s.btn, { alignSelf: rtl ? 'flex-end' : 'flex-start' }, !form.txt.trim() && { opacity: 0.5 }]} onPress={readText}>
            <Text style={s.btnTxt}>{t('readText')}</Text>
          </Pressable>

          {!!form.item && (
            <View style={[s.found, { gap: 6 }]}>
              <View style={[s.between, row]}>
                {!!form.thumb && <Image source={{ uri: form.thumb }} style={s.thumb} />}
                <Text style={[s.b, { flex: 1 }, al]}>{t('found')}</Text>
                <Text style={[s.muted, al]}>{t('editHint')}</Text>
              </View>
              <Text style={[s.label, al]}>{t('adTitle')}</Text>
              <TextInput value={form.item.title || ''} onChangeText={(v) => setForm({ ...form, item: { ...form.item, title: v } })} maxLength={70} style={[s.input, al]} />
              <Text style={[s.label, al]}>{t('price')}</Text>
              <TextInput value={form.item.price ? String(form.item.price) : ''} onChangeText={(v) => setForm({ ...form, item: { ...form.item, price: +v.replace(/\D/g, '') || 0 } })} keyboardType="number-pad" style={[s.input, { textAlign: 'left' }]} />
              <Text style={[s.label, al]}>{t('desc')}</Text>
              <TextInput value={form.item.desc || ''} onChangeText={(v) => setForm({ ...form, item: { ...form.item, desc: v } })} multiline maxLength={1000} style={[s.input, s.area, al]} />
            </View>
          )}
          {!!form.thumb && !reading && (
            <View style={{ gap: 6 }}>
              <Text style={[s.label, al]}>{(form.photos || []).length ? t('photosFound') : t('noPhoto')}</Text>
              {!!(form.photos || []).length && (
                <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, rtl && { flexDirection: 'row-reverse' }]}>
                  {form.photos.map((u, i) => (
                    <View key={i}>
                      <Image source={{ uri: u }} style={s.crop} />
                      <Pressable hitSlop={8} onPress={() => setForm((f) => ({ ...f, photos: f.photos.filter((_, k) => k !== i) }))} style={s.cropX} accessibilityLabel={rtl ? 'حذف الصورة' : 'Retirer la photo'}>
                        <X size={14} color={colors.text} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          <Text style={[s.label, al]}>{t('phone')}</Text>
          <TextInput value={form.phone} onChangeText={(v) => setForm({ ...form, phone: v.replace(/\D/g, '').slice(0, 8) })} keyboardType="number-pad" maxLength={8} placeholder="XX XX XX XX" placeholderTextColor={colors.muted} style={[s.input, { textAlign: 'left' }]} />
          <Text style={[s.label, al]}>{t('name')}</Text>
          <TextInput value={form.name} onChangeText={(v) => setForm({ ...form, name: v, _autoName: false })} maxLength={30} style={[s.input, al]} />
          <View style={[s.between, row, { alignItems: 'flex-start' }]}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[s.label, al]}>{t('srcLbl')}</Text>
              <View style={[s.btns, row, { marginTop: 0 }]}>
                {RC_SRC.map((k) => (
                  <Pressable key={k} style={[s.btn, form.src === k && s.on]} onPress={() => setForm({ ...form, src: k })}>
                    <Text style={[s.btnTxt, form.src === k && s.onTxt]}>{RX[lang].src[k]}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
          <Text style={[s.label, al]}>{t('note')}</Text>
          <TextInput value={form.note} onChangeText={(v) => setForm({ ...form, note: v, _autoNote: false })} maxLength={300} style={[s.input, al]} />
          <Pressable disabled={busy} style={[s.bigBtn, busy && { opacity: 0.5 }]} onPress={save}>
            <IconText icon={Check} rtl={rtl} center size={18} style={s.onTxt} text={t('save')} />
          </Pressable>
        </View>
        )}

        {!!msg && <Text style={[s.msg, al]}>{msg}</Text>}

        {showTeam && pane === 'team' && (
          <>
            <View style={s.card}>
              {Object.keys(team).map((k) => {
                const o = team[k];
                return (
                  <View key={k} style={[s.between, row]}>
                    <Text style={[s.b, al]}>{o.n}</Text>
                    <Text style={[s.muted, al, { flexShrink: 1 }]}>
                      {t('teamRow', { t: o.tot, d: o.today, k: o.ok, p: o.pub })}
                      {posted[k] ? ' · ' + t('teamAds', { a: posted[k].n, j: posted[k].today }) : ''}
                    </Text>
                  </View>
                );
              })}
              <Text style={[s.muted, al]}>{t('teamHelp')}</Text>
            </View>
          </>
        )}

        <Text style={[s.h2, al]}>{t('stats', { a: cnt.new, c: cnt.contacted + cnt.relance, k: cnt.accepted, p: cnt.published })}</Text>
        {/* Filtres en grille (4 par rangée) : tous visibles sans faire défiler ; nom en haut, nombre en dessous */}
        <View style={[s.fGrid, row]}>
          {['all', ...RC_ST].map((k) => {
            const n = k === 'all' ? rows.length : cnt[k];
            return (
              <Pressable key={k} style={[s.fCell, filter === k && s.on]} onPress={() => setFilter(k)}>
                <Text style={[s.fTxt, filter === k && s.onTxt]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{k === 'all' ? t('all') : RX[lang].st[k]}</Text>
                <Text style={[s.fNum, filter === k && s.onTxt]} maxFontSizeMultiplier={1.2}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
        {rows.length > 5 && (
          <TextInput value={q} onChangeText={setQ} placeholder={t('search')} placeholderTextColor={colors.muted} style={[s.input, al]} />
        )}

        {!list && <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />}
        {list && shown.length === 0 && <Text style={[s.muted, al]}>{t('empty')}</Text>}
        {shown.slice(0, showN).map(card)}
        {shown.length > showN && (
          <Pressable onPress={() => setShowN((n) => n + 30)} style={[s.moreBtn]}>
            <Text style={s.link}>{t('more')} ({shown.length - showN})</Text>
          </Pressable>
        )}
        {busy && <ActivityIndicator color={colors.primary} />}
      </KeyboardScroll>
    </AdminGate>
  );
}

const s = StyleSheet.create({
  moreBtn: { alignItems: 'center', paddingVertical: 14 },
  crop: { width: 96, height: 96, borderRadius: 10, backgroundColor: '#eee' },
  cropX: { position: 'absolute', top: -8, right: -8, width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line || '#ddd', alignItems: 'center', justifyContent: 'center' },
  muted: { color: colors.muted, fontSize: 14 },
  msg: { color: colors.primaryDark, fontWeight: '700', fontSize: 14 },
  intro: { color: colors.text, fontSize: 15, lineHeight: 22 },
  h2: { fontSize: 17, fontWeight: '800', color: colors.text, marginTop: 6 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  b: { fontSize: 15, fontWeight: '700', color: colors.text },
  tag: { fontSize: 13, fontWeight: '700', color: colors.primaryDark },
  warn: { fontSize: 13, fontWeight: '700', color: '#B3261E' },
  owner: { fontSize: 13, fontWeight: '700', color: colors.primary },
  itemT: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 2 },
  link: { color: colors.primary, fontWeight: '700' },
  badge: { fontSize: 12, fontWeight: '800', borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  topBar: { alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.border },
  tipBox: { borderRadius: radius.m, padding: 12, gap: 4 },
  card: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 10 },
  found: { backgroundColor: colors.bg, borderRadius: radius.m, padding: 10 },
  head: { gap: 10, alignItems: 'flex-start' },
  thumb: { width: 56, height: 56, borderRadius: 10, backgroundColor: colors.bg },
  between: { justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  bigBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  btns: { flexWrap: 'wrap', gap: 8, marginTop: 4 },
  resBox: { backgroundColor: '#EEF5F0', borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: colors.primary },
  resT: { fontSize: 17, fontWeight: '800', color: colors.primaryDark },
  resBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  resLight: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  resBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 15 },
  paneBtn: { flex: 1, borderRadius: 14, paddingVertical: 13, alignItems: 'center', backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.primary },
  paneOn: { backgroundColor: colors.primary },
  paneTxt: { color: colors.primaryDark, fontWeight: '800', fontSize: 15 },
  fGrid: { flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  fCell: { width: '23.5%', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 2, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  fTxt: { fontSize: 12.5, fontWeight: '700', color: colors.text },
  fNum: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 1 },
  btn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  btnTxt: { fontSize: 13, fontWeight: '700', color: colors.text },
  on: { backgroundColor: colors.primary, borderColor: colors.primary },
  onTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },
  danger: { borderColor: colors.danger },
  input: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: colors.text },
  area: { minHeight: 90, textAlignVertical: 'top' },
});
