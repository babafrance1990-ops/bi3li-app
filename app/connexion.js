// Un seul écran « Se connecter / Créer un compte », comme sur le site :
// 1) numéro → le serveur dit si le compte existe ; 2a) code → connexion ; 2b) nom + code + confirmation → création
import SiteLogo from '../src/components/SiteLogo';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableWithoutFeedback, View } from 'react-native';
import { ltr } from '../src/ltr';
import { useKbHeight } from '../src/useKbPad';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '../src/components/Ion';
import { api, cleanPhone } from '../src/api';
import { useAuth } from '../src/auth';
import { useLang } from '../src/i18n';
import { useWaJob } from '../src/wa';
import { colors, radius } from '../src/theme';
import WaLabel from '../src/components/WaLabel';
import { ArrowLeft, ArrowRight, Hourglass, KeyRound } from 'lucide-react-native';
import { Badge, IconText } from '../src/components/Icon';
import SmsCode from '../src/components/SmsCode';
import PinField from '../src/components/PinField';

export default function Connexion() {
  const { t, rtl } = useLang();
  const insets = useSafeAreaInsets(); // page sans en-tête : on laisse la place de la barre d'état
  const confirmRef = useRef(null);    // passage automatique au champ « confirmer » après 4 chiffres
  const scrollRef = useRef(null);     // pour faire remonter le bouton et les messages au-dessus du clavier
  const toEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250);
  // Android : l'écran ne se réduit pas avec le clavier ; on ajoute sa hauteur en bas de la page
  // (place pour faire défiler) et on descend pour voir le 2e champ du code et le bouton.
  const kbA = useKbHeight();
  // Libellés au-dessus des champs (le texte d'exemple disparaît quand on tape)
  const L = rtl
    ? { name: 'اسمك', code: 'الرمز السري (4 أرقام)', code2: 'أعد كتابة الرمز', num: 'رقم هاتفك', change: 'تغيير الرقم' }
    : { name: 'Votre nom', code: 'Code secret (4 chiffres)', code2: 'Confirmez le code', num: 'Votre numéro', change: 'Changer de numéro' };
  const { login, register, signInWith } = useAuth();
  const [step, setStep] = useState('phone'); // phone | login | create
  useEffect(() => { if (kbA > 0) toEnd(); }, [kbA]);
  // iPhone aussi : à l'étape du code secret, le clavier ouvert → on descend en bas de la page
  // pour voir le bouton et « تغيير الرقم » au-dessus du clavier
  useEffect(() => {
    if (step === 'phone') return undefined;
    const sub = Keyboard.addListener('keyboardDidShow', toEnd);
    return () => sub.remove();
  }, [step]);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [code2, setCode2] = useState('');
  const [terms, setTerms] = useState(false); // case « J'accepte les conditions d'utilisation »
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [support, setSupport] = useState('');
  const [newPin, setNewPin] = useState(null);
  const [smsOn, setSmsOn] = useState(false); // SMS disponible (clé ChinqIT sur le serveur)
  const [smsF, setSmsF] = useState(false);   // « code oublié » par SMS en cours // { a, b } : choix d'un nouveau code après « code oublié »
  const { lang } = useLang();
  const F = lang === 'ar'
    ? { forgotWa: 'استرجاع حسابي عبر واتساب', wait: 'في انتظار رسالتك على واتساب…', from: 'أرسل الرسالة من واتساب الرقم', again: 'فتح واتساب مرة أخرى', cancel: 'إلغاء', expired: 'انتهت صلاحية الرمز. أعد المحاولة.', noWa: 'لا يوجد واتساب على هذا الرقم؟ راسل فريق بيعلي', npT: 'اختر رمزك السري الجديد', np1: 'الرمز الجديد', np2: 'أكّد الرمز', npSave: 'حفظ رمزي الجديد', npLater: 'لاحقاً', tooMany: 'طلبات كثيرة. أعد المحاولة بعد ساعة.' }
    : { forgotWa: 'Récupérer mon compte par WhatsApp', wait: 'En attente de votre message WhatsApp…', from: 'Envoyez le message depuis le WhatsApp du numéro', again: 'Ouvrir WhatsApp à nouveau', cancel: 'Annuler', expired: 'Le code a expiré. Recommencez.', noWa: 'Pas de WhatsApp sur ce numéro ? Écrivez à l’équipe Bi3li', npT: 'Choisissez votre nouveau code secret', np1: 'Nouveau code', np2: 'Confirmez le code', npSave: 'Enregistrer mon nouveau code', npLater: 'Plus tard', tooMany: 'Trop de demandes. Réessayez dans une heure.' };
  // « Code oublié » : message WhatsApp → connexion automatique → choix d'un nouveau code
  const wa = useWaJob(lang, async (r) => { if (r.token) { await signInWith(r); setNewPin({ a: '', b: '' }); } });

  useEffect(() => { api.config().then((c) => { setSupport(c.support); setSmsOn(!!c.sms); }).catch(() => {}); }, []);

  function explain(e) {
    const m = {
      phone: t('errPhone'), pin_format: t('errCode'), pin_weak: t('errWeak'), name: t('errName'), blocked: t('errBlocked'),
      badpass: t('errBad') + (e.data?.left ?? ''), locked: t('errLocked') + (e.data?.min ?? ''),
    }[e.code];
    return m || t('netErr');
  }

  async function run(fn) {
    setErr(''); setBusy(true);
    try { await fn(); } catch (e) { setErr(explain(e)); } finally { setBusy(false); }
  }

  const onPhone = () => run(async () => {
    if (cleanPhone(phone).length !== 8) throw { code: 'phone' };
    const r = await api.check(phone);
    if (r.blocked) throw { code: 'blocked' };
    setStep(r.exists ? 'login' : 'create');
  });

  const onLogin = () => run(async () => {
    if (!/^\d{4}$/.test(code)) throw { code: 'pin_format' };
    await login(phone, code);
    router.back();
  });

  const onCreate = () => run(async () => {
    if (!name.trim()) throw { code: 'name' };
    if (!/^\d{4}$/.test(code)) throw { code: 'pin_format' };
    if (!/^\d{4}$/.test(code2)) throw { code: 'pin_format' }; // confirmation incomplète : message clair
    if (code !== code2) { setErr(t('errSame')); return; }
    if (!terms) { setErr(rtl ? 'ضع علامة في الخانة للموافقة على شروط الاستخدام.' : 'Cochez la case pour accepter les conditions d’utilisation.'); return; }
    await register(phone, code, name.trim());
    router.replace('/verifier'); // comme le site : proposer tout de suite de vérifier le numéro
  });

  const input = [s.input, rtl && { textAlign: 'right' }];
  // Numéro : seulement 8 chiffres (les chiffres arabes ٠-٩ sont convertis) ; « التالي » reste grisé avant
  const onPhoneText = (v) => setPhone(v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\D/g, '').slice(0, 8));
  const phoneOk = /^[234]\d{7}$/.test(phone);
  const btnOff = busy || (step === 'phone' && !phoneOk);

  async function savePin() {
    if (!/^\d{4}$/.test(newPin.a)) { setErr(t('errCode')); return; }
    if (newPin.a !== newPin.b) { setErr(t('errSame')); return; }
    setBusy(true); setErr('');
    try { await api.setPin(newPin.a); router.back(); }
    catch (e) { setErr(e.code === 'pin_weak' ? t('errWeak') : t('netErr')); } finally { setBusy(false); }
  }
  if (newPin) {
    return (
      <View style={s.wrap}>
        <Badge as={KeyRound} size={64} />
        <Text style={s.title}>{F.npT}</Text>
        <PinField style={[input, s.pin]} value={newPin.a} onChangeText={(v) => setNewPin({ ...newPin, a: v })} placeholder={F.np1} autoFocus />
        <PinField style={[input, s.pin]} value={newPin.b} onChangeText={(v) => setNewPin({ ...newPin, b: v })} placeholder={F.np2} />
        {!!err && <Text style={s.err}>{err}</Text>}
        <Pressable style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={savePin}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{F.npSave}</Text>}
        </Pressable>
        <Pressable onPress={() => router.back()}><Text style={[s.link, { color: colors.muted }]}>{F.npLater}</Text></Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.white }}>
      {/* Défilement : quand le clavier est ouvert, on peut toujours atteindre le bouton et les messages */}
      <ScrollView ref={scrollRef} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: kbA }}>
      {/* Toucher une zone vide ferme le clavier ; les champs et boutons restent cliquables */}
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
      <View style={[s.wrap, { flex: 1, paddingTop: insets.top + (step === 'phone' ? 56 : 88), paddingBottom: insets.bottom + 40 }]}>
      {/* Retour : flèche à droite en arabe (vers la droite), à gauche en français */}
      <View style={[s.top, rtl && { flexDirection: 'row-reverse' }, { position: 'absolute', top: insets.top + 8, left: 24, right: 24, zIndex: 1 }]}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} hitSlop={12} style={s.back}>
          <Text style={s.backTxt}>{rtl ? '›' : '‹'}</Text>
        </Pressable>
      </View>
      {step === 'phone' && <SiteLogo width={130} style={{ marginBottom: 4 }} />}
      <Text style={s.title}>{t('login')}</Text>

      {/* Indicatif +222 fixe à gauche (toujours écrit de gauche à droite), puis les 8 chiffres */}
      <Text style={[s.label, rtl && s.labelRtl]}>{L.num}</Text>
      <View style={[s.phoneRow, step !== 'phone' && { opacity: 0.7 }]}>
        <Text style={s.prefix}>{'\u2066+222\u2069'}</Text>
        <TextInput style={s.phoneIn} value={phone} onChangeText={onPhoneText} placeholder="XXXXXXXX"
          placeholderTextColor="#B8B2A3" keyboardType="number-pad" maxLength={8} editable={step === 'phone'}
          autoComplete="tel" textContentType="telephoneNumber" returnKeyType="next"
          onSubmitEditing={() => phoneOk && onPhone()} />
      </View>

      {step === 'login' && (
        <>
          <Text style={s.hint}>{t('welcomeBack')}</Text>
          <PinField style={[input, s.pin]} value={code} onChangeText={setCode} placeholder={t('code')} autoFocus />
        </>
      )}

      {step === 'create' && (
        <>
          <Text style={s.hint}>{t('newAccount')}</Text>
          <Text style={[s.label, rtl && s.labelRtl]}>{L.name}</Text>
          <TextInput style={input} value={name} onChangeText={setName} maxLength={30} autoFocus
            returnKeyType="next" />
          <Text style={[s.label, rtl && s.labelRtl]}>{L.code}</Text>
          <PinField style={[input, s.pin]} value={code}
            onFocus={toEnd} onChangeText={(v) => { setCode(v); if (v.length === 4) confirmRef.current?.focus(); }} />
          <Text style={[s.label, rtl && s.labelRtl]}>{L.code2}</Text>
          <PinField inputRef={confirmRef} style={[input, s.pin]} value={code2}
            onFocus={toEnd} onChangeText={(v) => { setCode2(v); if (v.length === 4) toEnd(); }} />
          {code2.length === 4 && code !== code2 && <Text style={s.err}>{t('errSame')}</Text>}
          <View style={[s.termsRow, rtl && { flexDirection: 'row-reverse' }]}>
            <Pressable onPress={() => { setTerms(!terms); setErr(''); }} hitSlop={10} accessibilityRole="checkbox" accessibilityState={{ checked: terms }}
              style={[s.box, terms && s.boxOn]}>
              {terms && <Text style={s.boxTick}>✓</Text>}
            </Pressable>
            <Text style={[s.termsTxt, rtl && { textAlign: 'right' }]} onPress={() => { setTerms(!terms); setErr(''); }}>
              {rtl ? 'أوافق على ' : 'J’accepte les '}
              <Text style={s.termsLink} onPress={() => Linking.openURL('https://bi3li.net/conditions.html')}>{rtl ? 'شروط الاستخدام' : 'conditions d’utilisation'}</Text>
              {rtl ? ' الخاصة بـ«بيعلي»' : ' de Bi3li'}
            </Text>
          </View>
        </>
      )}

      {!!err && <Text style={s.err}>{err}</Text>}

      <Pressable disabled={btnOff} style={[s.btn, btnOff && (busy ? { opacity: 0.6 } : s.btnOff)]}
        onPress={step === 'phone' ? onPhone : step === 'login' ? onLogin : onCreate}>
        {busy ? <ActivityIndicator color="#fff" /> :
          <Text style={s.btnTxt}>{step === 'phone' ? t('next') : step === 'login' ? t('enter') : t('create')}</Text>}
      </Pressable>

      {step === 'login' && !wa.job && !smsF && (smsOn ? (
        <Pressable onPress={() => { setErr(''); router.push({ pathname: '/code-oublie', params: { phone: cleanPhone(phone) } }); }}>
          <Text style={s.link}>{t('forgot')}</Text>
        </Pressable>
      ) : (
        <Pressable onPress={() => wa.start('reset', phone)}>
          <WaLabel style={s.link} color={colors.whatsapp}>{t('forgot')} — {F.forgotWa}</WaLabel>
        </Pressable>
      ))}
      {step === 'login' && smsF && !wa.job && (
        <SmsCode purpose="reset" phone={cleanPhone(phone)}
          onDone={async (r) => { if (r.token) { await signInWith(r); setSmsF(false); setNewPin({ a: '', b: '' }); } }}
          onCancel={() => setSmsF(false)} />
      )}
      {!!wa.error && <Text style={s.err}>{wa.error === 'too_many' ? F.tooMany : t('netErr')}</Text>}
      {wa.job && (
        <View style={s.waBox}>
          {wa.job.expired ? <IconText icon={Hourglass} center style={s.hint} text={F.expired} /> : (
            <>
              <ActivityIndicator color="#1E7A45" />
              <Text style={s.hint}>{F.wait}</Text>
              <Text style={{ textAlign: 'center', color: colors.muted }}>{F.from} {ltr('+222 ' + cleanPhone(phone))}</Text>
            </>
          )}
          <Pressable onPress={wa.job.expired ? () => wa.start('reset', phone) : wa.reopen}><Text style={s.link}>{wa.job.expired ? F.forgotWa : F.again}</Text></Pressable>
          <Pressable onPress={wa.cancel}><Text style={[s.link, { color: colors.muted }]}>{F.cancel}</Text></Pressable>
          {!!support && (
            <Pressable onPress={() => Linking.openURL('https://wa.me/' + support + '?text=' + encodeURIComponent('نسيت الرقم السري — ' + cleanPhone(phone)))}>
              <Text style={[s.link, { color: colors.muted, fontSize: 13 }]}>{F.noWa}</Text>
            </Pressable>
          )}
        </View>
      )}
      {step !== 'phone' && (
        <Pressable onPress={() => { setStep('phone'); setCode(''); setCode2(''); setErr(''); }}>
          <IconText icon={rtl ? ArrowRight : ArrowLeft} rtl={rtl} center style={s.link} text={L.change} />
        </Pressable>
      )}
      </View>
      </TouchableWithoutFeedback>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 14 },
  box: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  boxOn: { backgroundColor: colors.primary },
  boxTick: { color: '#fff', fontSize: 16, fontWeight: '800' },
  termsTxt: { flex: 1, fontSize: 15, lineHeight: 22, color: colors.text },
  termsLink: { color: colors.primary, fontWeight: '800', textDecorationLine: 'underline' },
  wrap: { flex: 1, padding: 24, gap: 12, backgroundColor: colors.white },
  top: { flexDirection: 'row', alignItems: 'center' },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backTxt: { color: colors.text, fontSize: 30, lineHeight: 34, fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: 8 },
  hint: { textAlign: 'center', color: colors.primaryDark, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, padding: 14, fontSize: 18, backgroundColor: colors.bg },
  pin: { textAlign: 'center', fontSize: 20 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 4 },
  labelRtl: { textAlign: 'right' },
  err: { color: colors.danger, textAlign: 'center' },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, padding: 16, alignItems: 'center', marginTop: 4 },
  btnOff: { backgroundColor: '#B9C9BE' },
  phoneRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, backgroundColor: colors.bg, overflow: 'hidden' },
  prefix: { paddingHorizontal: 14, paddingVertical: 14, fontSize: 18, fontWeight: '700', color: colors.text, borderRightWidth: 1, borderRightColor: colors.border, writingDirection: 'ltr' },
  phoneIn: { flex: 1, minWidth: 0, padding: 14, fontSize: 20, letterSpacing: 2, color: colors.text, textAlign: 'left', writingDirection: 'ltr' },
  btnTxt: { color: '#fff', fontSize: 18, fontWeight: '800' },
  waBox: { gap: 10, padding: 14, borderRadius: radius.m, backgroundColor: '#EEF5F0', borderWidth: 1, borderColor: '#1E7A45', alignItems: 'center' },
  link: { color: colors.primaryDark, textAlign: 'center', padding: 8, fontWeight: '600' },
  eye: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
});
