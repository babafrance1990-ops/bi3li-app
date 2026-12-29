// Discussion entre un acheteur et un vendeur à propos d'une annonce.
// - Nouvelle conversation (ouverte depuis une annonce) : le vendeur ne voit rien tant que le 1er message n'est pas envoyé.
// - Phrases rapides comme sur le site (acheteur : disponible ? dernier prix ? où ? / vendeur : réponses toutes prêtes).
// - Photo dans un message, « ✓✓ vu » quand l'autre a lu, rafraîchissement toutes les 4 secondes.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { adCache, api, mediaUrl, priceText } from '../../src/api';
import { addLocalMessage, markReadLocal, removeLocalMessage, refreshConvs, shortTime, useConvs } from '../../src/chat';
import { useLang } from '../../src/i18n';
import { notify } from '../../src/notify';
import { pickPhotos, preparePhoto } from '../../src/photos';
import { cityName } from '../../src/places';
import { getAllAds } from '../../src/store';
import { colors, radius } from '../../src/theme';
import BackButton from '../../src/components/BackButton';
import { useBottomPad } from '../../src/useKbPad';
import HomeButton from '../../src/components/HomeButton';
import Ban from 'lucide-react-native/icons/ban';
import Camera from 'lucide-react-native/icons/camera';
import Check from 'lucide-react-native/icons/check';
import CheckCheck from 'lucide-react-native/icons/check-check';
import Lock from 'lucide-react-native/icons/lock';
import MoreVertical from 'lucide-react-native/icons/more-vertical';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import TriangleAlert from 'lucide-react-native/icons/triangle-alert';
import HoldMic from '../../src/components/HoldMic';
import VoicePlayer from '../../src/components/VoicePlayer';
import { useVoiceUri } from '../../src/voiceHooks';
import { voiceDataUrl } from '../../src/media';
import { IconText } from '../../src/components/Icon';

const T = {
  fr: {
    ph: 'Écrire un message…', send: 'Envoyer', seen: 'Vu', sent: 'Envoyé', sending: 'Envoi…', failed: 'Non envoyé — toucher pour réessayer',
    q1: 'Bonjour, est-ce toujours disponible ?', q2: 'Quel est votre dernier prix ?', q3: 'Où peut-on se voir ?',
    r1: 'Oui, c’est toujours disponible. Vous pouvez passer le voir.', r2: 'Mon dernier prix est {p}. On peut en discuter sur place.',
    r3: 'On peut se voir près de : {l}. Appelez-moi avant de venir.',
    first: 'Le vendeur verra la conversation dès votre premier message.', safety: 'Ne payez jamais avant d’avoir vu l’article.',
    perm: 'Autorisez l’accès aux photos dans les réglages du téléphone.', photoFrom: 'Ajouter une photo', photoCam: 'Prendre une photo', photoGal: 'Galerie', photoCancel: 'Annuler', voiceRec: 'Maintenez pour enregistrer un message vocal', voiceSlide: '‹ Glissez pour annuler', voiceCancel: 'Relâchez pour annuler', voiceShort: 'Message trop court', delMsg: 'Supprimer ce message ?', delOk: 'Supprimer', delNo: 'Annuler', delFail: 'Suppression impossible. Réessayez.', voiceErr: 'Impossible d’enregistrer le message. Réessayez.', recDenied: 'Autorisez le micro dans les réglages du téléphone.', err: 'Message non envoyé. Vérifiez votre connexion.',
    menu: 'Options', block: 'Bloquer {n}', unblock: 'Débloquer {n}', report: 'Signaler {n}', cancel: 'Annuler',
    blockQ: 'Bloquer {n} ? Vous ne pourrez plus vous écrire. Vous pourrez le débloquer dans Mon compte.', blockYes: 'Bloquer',
    blocked: 'Vous avez bloqué cette personne.', cant: 'Vous ne pouvez pas écrire à cette personne.',
    reportQ: 'Signaler {n} à l’équipe Bi3li (arnaque, insultes, harcèlement…) ?', reportYes: 'Signaler', reported: 'Merci. L’équipe Bi3li va vérifier.',
    alsoBlock: 'Signaler et bloquer',
  },
  ar: {
    ph: 'اكتب رسالة…', send: 'إرسال', seen: 'تمت القراءة', sent: 'أُرسلت', sending: 'جارٍ الإرسال…', failed: 'لم تُرسل — اضغط لإعادة المحاولة',
    q1: 'السلام عليكم، هل ما زال متاحاً؟', q2: 'ما هو آخر سعر؟', q3: 'أين يمكن أن نلتقي؟',
    r1: 'نعم، ما زال متاحاً. يمكنك المرور لرؤيته.', r2: 'آخر سعر هو {p}. يمكننا التفاهم عند اللقاء.',
    r3: 'يمكن أن نلتقي قرب: {l}. اتصل بي قبل المجيء.',
    first: 'سيرى البائع المحادثة بعد رسالتك الأولى.', safety: 'لا تدفع أبداً قبل رؤية السلعة.',
    perm: 'اسمح بالوصول إلى الصور من إعدادات الهاتف.', photoFrom: 'إضافة صورة', photoCam: 'التقاط صورة', photoGal: 'المعرض', photoCancel: 'إلغاء', voiceRec: 'اضغط مطولاً لتسجيل رسالة صوتية', voiceSlide: 'اسحب للإلغاء ‹', voiceCancel: 'ارفع الإصبع للإلغاء', voiceShort: 'الرسالة قصيرة جداً', delMsg: 'حذف هذه الرسالة؟', delOk: 'حذف', delNo: 'إلغاء', delFail: 'تعذّر الحذف. أعد المحاولة.', voiceErr: 'تعذّر تسجيل الرسالة. أعد المحاولة.', recDenied: 'اسمح بالميكروفون من إعدادات الهاتف.', err: 'لم تُرسل الرسالة. تحقق من الاتصال.',
    menu: 'خيارات', block: 'حظر {n}', unblock: 'إلغاء حظر {n}', report: 'الإبلاغ عن {n}', cancel: 'إلغاء',
    blockQ: 'حظر {n}؟ لن تتمكنا من المراسلة. يمكنك إلغاء الحظر من «حسابي».', blockYes: 'حظر',
    blocked: 'لقد حظرت هذا الشخص.', cant: 'لا يمكنك مراسلة هذا الشخص.',
    reportQ: 'الإبلاغ عن {n} لفريق بيعلي (احتيال، سبّ، إزعاج…)؟', reportYes: 'إبلاغ', reported: 'شكراً. سيتحقق فريق بيعلي من الأمر.',
    alsoBlock: 'إبلاغ وحظر',
  },
};

// Durée de l'enregistrement : m:ss
const fmtSec = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');

// Message vocal : lecteur comme sur les annonces ; le fichier reçu est téléchargé puis gardé en cache
function MsgVoice({ src, uri, mine }) {
  const cached = useVoiceUri(null, uri ? null : (src || null));
  return <View style={{ minWidth: 200 }}><VoicePlayer uri={uri || cached} compact dark={!!mine} /></View>;
}

export default function Conversation() {
  const { id, adId: adIdParam } = useLocalSearchParams();
  const { lang, rtl } = useLang();
  const t = (k, v = {}) => Object.entries(v).reduce((x, [a, b]) => x.replace('{' + a + '}', b), T[lang][k] ?? k);
  const insets = useSafeAreaInsets();
  const { convs } = useConvs(4000);
  const conv = convs?.find((c) => c.id === id);
  const [ad, setAd] = useState(null);
  const [txt, setTxt] = useState('');
  const [pending, setPending] = useState([]); // messages en cours d'envoi ou échoués
  const [cant, setCant] = useState(false);     // l'autre personne nous a bloqués (le serveur refuse l'envoi)
  const list = useRef(null);
  const adId = conv?.adId || adIdParam;

  // Annonce liée (titre, photo, prix, lieu pour les phrases rapides)
  useEffect(() => {
    if (!adId) return;
    const a = adCache.get(adId);
    if (a) setAd(a);
    else getAllAds().then((all) => setAd(all.find((x) => x.id === adId) || null)).catch(() => {});
  }, [adId]);

  // Marquer comme lu à l'ouverture et à chaque nouveau message reçu
  const unread = conv?.unread || 0;
  useEffect(() => {
    if (!conv) return;
    api.readConv(id).catch(() => {});
    markReadLocal(id);
  }, [id, unread, !!conv]);

  const msgs = useMemo(() => [...(conv?.msgs || []), ...pending], [conv?.msgs, pending]);
  const isBuyer = conv ? conv.buyer : true; // nouvelle conversation = ouverte par l'acheteur
  const otherName = conv?.seller || ad?.shop?.name || ad?.seller || '';

  useEffect(() => { setTimeout(() => list.current?.scrollToEnd({ animated: true }), 80); }, [msgs.length]);

  // ---------- Envoi ----------
  async function send(text, photo) {
    const body = (text || '').trim();
    if (!body && !photo) return;
    const local = { key: 'l' + Date.now() + Math.random(), me: true, txt: body, t: Date.now(), localImg: photo?.uri, status: 'sending', photo };
    setPending((p) => [...p, local]);
    if (!photo) setTxt('');
    try {
      const img = photo ? await preparePhoto(photo) : undefined;
      const r = await api.sendMsg(id, body, img);
      setPending((p) => p.filter((m) => m.key !== local.key));
      if (conv) addLocalMessage(id, { id: r.id, me: true, txt: body, t: r.t, img: r.img || '' });
      refreshConvs().catch(() => {});
    } catch (e) {
      if (e.code === 'blocked_user') { setPending((p) => p.filter((m) => m.key !== local.key)); setCant(true); return; }
      setPending((p) => p.map((m) => (m.key === local.key ? { ...m, status: 'failed' } : m)));
    }
  }

  // ---------- Bloquer / signaler (exigé par l'App Store) ----------
  const iBlocked = !!conv?.iBlocked;
  async function setBlock(on) {
    try { await api.block(conv.otherId, on); await refreshConvs(); } catch { notify(t('err')); }
  }
  async function report(andBlock) {
    try { await api.reportConv(id, andBlock ? 'block' : ''); if (andBlock) await setBlock(true); notify(t('reported')); } catch { notify(t('err')); }
  }
  function menu() {
    if (!conv) return;
    const n = otherName;
    const b = iBlocked
      ? { text: t('unblock', { n }), onPress: () => setBlock(false) }
      : { text: t('block', { n }), style: 'destructive', onPress: () => notify(t('blockQ', { n }), [{ text: t('cancel'), style: 'cancel' }, { text: t('blockYes'), style: 'destructive', onPress: () => setBlock(true) }]) };
    const r = { text: t('report', { n }), onPress: () => notify(t('reportQ', { n }), [{ text: t('cancel'), style: 'cancel' }, { text: t('reportYes'), onPress: () => report(false) }, ...(iBlocked ? [] : [{ text: t('alsoBlock'), style: 'destructive', onPress: () => report(true) }])]) };
    if (Platform.OS === 'web') { notify(b.text + ' ?', [{ text: b.text, onPress: b.onPress }]); return; }
    notify(t('menu'), [r, b, { text: t('cancel'), style: 'cancel' }]);
  }
  const retry = (m) => { setPending((p) => p.filter((x) => x.key !== m.key)); if (m.voiceLocal) sendVoice(m.voiceLocal); else send(m.txt, m.photo); };

  // Message vocal : l'enregistrement part tout de suite dans la conversation
  const [rs, setRs] = useState({ rec: false, sec: 0, cancelling: false }); // état de l'enregistrement (bouton micro)
  async function sendVoice(uri) {
    const local = { key: 'l' + Date.now() + Math.random(), me: true, txt: '', t: Date.now(), voiceLocal: uri, status: 'sending' };
    setPending((p) => [...p, local]);
    try {
      const voice = await voiceDataUrl(uri);
      const r = await api.sendMsg(id, '', undefined, voice);
      setPending((p) => p.filter((m) => m.key !== local.key));
      if (conv) addLocalMessage(id, { id: r.id, me: true, txt: '', t: r.t, img: '', voice: r.voice || '' });
      refreshConvs().catch(() => {});
    } catch (e) {
      if (e.code === 'blocked_user') { setPending((p) => p.filter((m) => m.key !== local.key)); setCant(true); return; }
      setPending((p) => p.map((m) => (m.key === local.key ? { ...m, status: 'failed' } : m)));
    }
  }

  // Suppression d'un message déjà envoyé (texte, photo ou vocal) : il disparaît aussi chez l'autre personne
  function askDeleteMsg(m) {
    Alert.alert(t('delMsg'), undefined, [
      { text: t('delNo'), style: 'cancel' },
      { text: t('delOk'), style: 'destructive', onPress: async () => {
        try {
          await api.deleteMsg(id, m.id);
          removeLocalMessage(id, m.id);
          refreshConvs().catch(() => {});
        } catch {
          notify(t('delFail'));
        }
      } },
    ]);
  }

  async function addPhoto(source = 'library') {
    try {
      const [p] = await pickPhotos(source, 1);
      if (p) send(txt, p).then(() => setTxt(''));
    } catch (e) { if (e.message === 'permission') notify(t('perm')); }
  }
  // Icône appareil photo : choix entre prendre une photo tout de suite et la galerie
  function choosePhoto() {
    notify(t('photoFrom'), [
      { text: t('photoCam'), onPress: () => addPhoto('camera') },
      { text: t('photoGal'), onPress: () => addPhoto('library') },
      { text: t('photoCancel'), style: 'cancel' },
    ]);
  }

  // Phrases rapides
  const place = [ad?.near, ad?.hood, cityName(ad?.city, lang)].filter(Boolean).join('، ');
  const quick = isBuyer
    ? [t('q1'), t('q2'), t('q3')]
    : [t('r1'), ad?.price > 0 ? t('r2', { p: priceText(ad, lang) }) : null, place ? t('r3', { l: place }) : null].filter(Boolean);
  const showQuick = !txt && (msgs.length === 0 || (!isBuyer && msgs.length < 6) || (isBuyer && msgs.length < 2));

  const bottomPad = useBottomPad(); // Android : barre des boutons du téléphone, puis clavier
  const lastMine = [...(conv?.msgs || [])].reverse().find((m) => m.me);
  const al = rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#EEF5F0' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={insets.top + 44}>
      {/* Menu ⋮ à côté du bouton retour (arabe) ou accueil (français) : on garde toujours le retour visible */}
      <Stack.Screen options={{ title: otherName, headerRight: conv ? () => (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={menu} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('menu')} style={{ paddingHorizontal: 6 }}>
            <MoreVertical size={22} color={colors.text} strokeWidth={2} />
          </Pressable>
          {rtl ? <BackButton plain /> : <HomeButton />}
        </View>
      ) : () => (rtl ? <BackButton plain /> : <HomeButton />) }} />

      {/* Rappel de l'annonce (toucher = ouvrir l'annonce) */}
      {(ad || conv) && (
        <Pressable style={[s.adBar, row]} onPress={() => ad && router.push('/annonce/' + ad.id)}>
          {ad?.photos?.[0] ? <Image source={mediaUrl(ad.photos[0])} style={s.adImg} /> : <View style={[s.adImg, { backgroundColor: colors.border }]} />}
          <View style={{ flex: 1 }}>
            <Text style={[s.adTitle, al]} numberOfLines={1}>{ad?.title || conv?.title}</Text>
            {ad && <Text style={[s.adPrice, al]} numberOfLines={1}>{priceText(ad, lang)}</Text>}
          </View>
          <Text style={{ color: colors.muted, fontSize: 18 }}>{rtl ? '‹' : '›'}</Text>
        </Pressable>
      )}

      {!conv && !convs ? <ActivityIndicator color={colors.primary} style={{ marginTop: 30 }} /> : (
        <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
          ref={list}
          data={msgs}
          keyExtractor={(m, i) => m.key || String(m.t) + i}
          contentContainerStyle={{ padding: 12, gap: 6, flexGrow: 1 }}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListHeaderComponent={(
            <View style={{ alignItems: 'center', gap: 6, marginBottom: 6 }}>
              {!conv && <Text style={s.info}>{t('first')}</Text>}
              <View style={[s.info, { flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 5, alignSelf: 'center' }]}><Lock size={12} color={colors.muted} strokeWidth={2} /><Text style={{ fontSize: 12, color: colors.muted }}>{t('safety')}</Text></View>
            </View>
          )}
          renderItem={({ item: m }) => {
            const mine = m.me;
            const side = mine === !rtl ? 'flex-end' : 'flex-start';
            const img = m.localImg || (m.img ? mediaUrl(m.img) : null);
            const hasVoice = !!m.voiceLocal || !!m.voice;
            return (
              <Pressable onPress={() => m.status === 'failed' && retry(m)} onLongPress={() => mine && m.id && !m.status && askDeleteMsg(m)} delayLongPress={350} style={{ alignSelf: side, maxWidth: '80%' }}>
                <View style={[s.bubble, mine ? s.mine : s.theirs, m.status === 'failed' && { opacity: 0.6 }]}>
                  {img && <Image source={img} style={s.msgImg} contentFit="cover" />}
                  {hasVoice && <MsgVoice src={m.voice} uri={m.voiceLocal} mine={mine} />}
                  {!!m.txt && <Text style={[s.msgTxt, mine && { color: '#fff' }]}>{m.txt}</Text>}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end' }}>
                    <Text style={[s.msgTime, mine && { color: '#EEF5F0' }]}>{m.status === 'sending' ? t('sending') : shortTime(m.t, lang)}</Text>
                    {mine && !m.status && m === lastMine && (conv.otherRead >= m.t
                      ? <><CheckCheck size={14} color="#A7F3D0" strokeWidth={2.2} /><Text style={[s.msgTime, { color: '#EEF5F0' }]}>{t('seen')}</Text></>
                      : <><Check size={14} color="#EEF5F0" strokeWidth={2.2} /><Text style={[s.msgTime, { color: '#EEF5F0' }]}>{t('sent')}</Text></>)}
                  </View>
                </View>
                {m.status === 'failed' && <View style={{ alignSelf: side }}><IconText icon={TriangleAlert} rtl={rtl} size={13} gap={4} style={s.failed} text={t('failed')} /></View>}
              </Pressable>
            );
          }}
        />
      )}

      {/* Phrases rapides : elles remplissent la zone de texte (on peut les modifier avant d'envoyer) */}
      {showQuick && !iBlocked && !cant && (
        <FlatList windowSize={5} removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8}
          horizontal inverted={rtl} data={quick} keyExtractor={(q) => q} showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0, height: 62 }} contentContainerStyle={{ paddingHorizontal: 10, paddingTop: 8, paddingBottom: 8, gap: 8 }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable style={s.quick} onPress={() => setTxt(item)}><Text style={s.quickTxt} numberOfLines={1}>{item}</Text></Pressable>
          )}
        />
      )}

      {/* Zone d'écriture (remplacée par un message si la personne est bloquée) */}
      {(iBlocked || cant) ? (
        <View style={[s.blockBar, row, { paddingBottom: 12 + bottomPad }]}>
          <Ban size={18} color={colors.muted} strokeWidth={2} />
          <Text style={[s.blockTxt, al]}>{iBlocked ? t('blocked') : t('cant')}</Text>
          {iBlocked && <Pressable onPress={() => setBlock(false)} hitSlop={8}><Text style={s.unblock}>{t('unblock', { n: '' }).trim()}</Text></Pressable>}
        </View>
      ) : (
      <View style={[s.inputBar, { flexDirection: 'row', paddingBottom: 8 + bottomPad }]}>
        {rs.rec ? (
          <View style={[s.recBar, row]}>
            <View style={s.recDot} />
            <Text style={s.recTime}>{fmtSec(rs.sec)}</Text>
            <Text style={[s.recHint, al, rs.cancelling && { color: colors.danger }]} numberOfLines={1}>{rs.cancelling ? t('voiceCancel') : t('voiceSlide')}</Text>
          </View>
        ) : (
          <TextInput style={[s.input, al]} value={txt} onChangeText={setTxt} placeholder={t('ph')} placeholderTextColor={colors.muted}
            multiline maxLength={500} />
        )}
        {!txt.trim() && !rs.rec && (
          <Pressable onPress={choosePhoto} hitSlop={8} style={s.camBtn} accessibilityLabel={t('photoFrom')}><Camera size={24} color={colors.primaryDark} strokeWidth={1.9} /></Pressable>
        )}
        {txt.trim() && !rs.rec ? (
          <Pressable onPress={() => send(txt)} style={s.sendBtn}>
            <SendHorizontal size={20} color="#fff" strokeWidth={2.2} style={rtl ? { transform: [{ scaleX: -1 }] } : null} />
          </Pressable>
        ) : (
          <HoldMic t={t} rtl={rtl} onSend={sendVoice} onState={setRs} />
        )}
      </View>
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  recBar: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger },
  recTime: { fontSize: 15, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  recHint: { flex: 1, fontSize: 13, color: colors.muted },
  adBar: { alignItems: 'center', gap: 10, padding: 10, backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.border },
  adImg: { width: 44, height: 44, borderRadius: 8 },
  adTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  adPrice: { fontSize: 13, fontWeight: '800', color: colors.primaryDark },
  info: { fontSize: 12, color: colors.muted, backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, textAlign: 'center' },
  bubble: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, gap: 4 },
  mine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: colors.white, borderBottomLeftRadius: 4 },
  msgTxt: { fontSize: 15, color: colors.text, lineHeight: 21 },
  msgTime: { fontSize: 11, color: colors.muted, alignSelf: 'flex-end' },
  msgImg: { width: 220, height: 220, borderRadius: 10 },
  failed: { color: colors.danger, fontSize: 12, marginTop: 2 },
  quick: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.primary, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7, maxWidth: 280 },
  quickTxt: { color: colors.primaryDark, fontWeight: '600', fontSize: 13 },
  inputBar: { alignItems: 'flex-end', gap: 8, paddingHorizontal: 10, paddingTop: 8, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.border },
  iconBtn: { paddingBottom: 8 },
  camBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, maxHeight: 110, minHeight: 42, backgroundColor: colors.bg, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, fontSize: 16, color: colors.text },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  blockBar: { alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 12, backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.border },
  blockTxt: { flex: 1, color: colors.muted, fontSize: 14 },
  unblock: { color: colors.primaryDark, fontWeight: '800' },
  sendTxt: { color: '#fff', fontSize: 18 },
});
