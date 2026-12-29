// Code reçu par SMS ou WhatsApp (ChinqIT) : envoi, saisie des 6 chiffres, vérification. Utilisé pour « Vérifier mon numéro »
// et pour « Code oublié ». SMS et WhatsApp sont proposés dès le départ ; une fois envoyé, l'autre moyen revient au bout d'une minute. onDone(réponse du serveur).
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ltr } from '../ltr';
import Check from 'lucide-react-native/icons/check';
import MessageSquareText from 'lucide-react-native/icons/message-square-text';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../api';
import { useLang } from '../i18n';
import { colors, radius } from '../theme';
import { IconText } from './Icon';

const T = {
  fr: { send: 'Recevoir un code par SMS', sending: 'Envoi…', sent: 'Entrez le code reçu par SMS au', ph: 'Code à 6 chiffres',
    ok: 'Valider', resend: 'Renvoyer le code', cancel: 'Annuler', alt: 'SMS pas reçu ? Recevoir le code sur WhatsApp',
    wait: 'Pas reçu ? Autre choix dans {s} s', sendWa: 'Recevoir le code sur WhatsApp', sentWa: 'Entrez le code reçu sur WhatsApp au', altWa: 'Pas reçu sur WhatsApp ? Recevoir le code par SMS', e_wa_send: 'Impossible d’envoyer le code sur WhatsApp pour l’instant. Essayez par SMS.',
    e_badcode: 'Code incorrect. Vérifiez et réessayez.', e_expired: 'Code expiré : demandez-en un nouveau.', e_too_many: 'Trop d’essais. Réessayez plus tard.',
    e_wait: 'Patientez une minute avant de redemander un code.', e_nouser: 'Aucun compte avec ce numéro.', e_sms_send: 'Impossible d’envoyer le SMS pour l’instant. Essayez avec WhatsApp.', e_net: 'Connexion impossible. Réessayez.' },
  ar: { send: 'أرسل لي رمزاً برسالة SMS', sending: 'جارٍ الإرسال…', sent: 'أدخل الرمز المرسل إلى', ph: 'الرمز (6 أرقام)',
    ok: 'تأكيد', resend: 'إعادة إرسال الرمز', cancel: 'إلغاء', alt: 'لم تصلك الرسالة؟ استلم الرمز على واتساب',
    wait: 'لم يصلك؟ خيار آخر بعد {s} ثانية', sendWa: 'أرسل لي الرمز على واتساب', sentWa: 'أدخل الرمز المرسل على واتساب إلى', altWa: 'لم يصلك على واتساب؟ استلم الرمز برسالة SMS', e_wa_send: 'تعذّر إرسال الرمز على واتساب حالياً. جرّب الرسالة القصيرة.',
    e_badcode: 'الرمز غير صحيح. تحقق وأعد المحاولة.', e_expired: 'انتهت صلاحية الرمز، اطلب رمزاً جديداً.', e_too_many: 'محاولات كثيرة. أعد المحاولة لاحقاً.',
    e_wait: 'انتظر دقيقة قبل طلب رمز جديد.', e_nouser: 'لا يوجد حساب بهذا الرقم.', e_sms_send: 'تعذّر إرسال الرسالة حالياً. جرّب واتساب.', e_net: 'تعذّر الاتصال. أعد المحاولة.' },
};

// startFn / checkFn / initial : pour un autre envoi de code (ex. changement de numéro) que la vérification habituelle
export default function SmsCode({ purpose, phone, onDone, onCancel, autoStart, onSent, startFn, checkFn, initial }) {
  const { lang, rtl } = useLang();
  const t = (k) => T[lang][k] ?? T.fr[k];
  const [nonce, setNonce] = useState(initial?.nonce || '');
  const [ch, setCh] = useState('sms'); // canal du dernier envoi
  const [left, setLeft] = useState(0); // secondes avant de proposer l'autre moyen (et le renvoi)
  const [shown, setShown] = useState(initial?.phone || phone || '');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const input = useRef(null);
  const msg = (e) => (T[lang]['e_' + (e && e.code)] ? t('e_' + e.code) : t('e_net'));

  async function send(c = ch) {
    setBusy(true); setErr(''); setCh(c);
    try { const r = startFn ? await startFn(lang, c) : await api.smsStart(purpose, purpose === 'verify' ? undefined : phone, lang, c); setNonce(r.nonce); onSent?.(); setLeft(60); setShown(r.phone || phone || ''); setCode(''); setTimeout(() => input.current?.focus(), 300); }
    catch (e) { setErr(msg(e)); } finally { setBusy(false); }
  }
  async function check(v) {
    const c = String(v ?? code).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\D/g, '');
    if (c.length !== 6) { setErr(t('e_badcode')); return; }
    setBusy(true); setErr('');
    try { const r = checkFn ? await checkFn(nonce, c) : await api.smsCheck(nonce, c); onDone(r); }
    catch (e) { setCode(''); setErr(msg(e)); } finally { setBusy(false); }
  }
  useEffect(() => { if (autoStart) send('sms'); if (initial?.nonce) setLeft(60); }, []);
  useEffect(() => { if (left <= 0) return undefined; const id = setTimeout(() => setLeft((n) => n - 1), 1000); return () => clearTimeout(id); }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!nonce) {
    return (
      <View style={{ gap: 10 }}>
        <Pressable style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={() => send('sms')}>
          {busy && ch === 'sms' ? <ActivityIndicator color="#fff" /> : <IconText icon={MessageSquareText} rtl={rtl} center size={20} style={s.btnTxt} text={t('send')} />}
        </Pressable>
        <Pressable style={[s.waFull, busy && { opacity: 0.6 }]} disabled={busy} onPress={() => send('whatsapp')}>
          {busy && ch === 'whatsapp' ? <ActivityIndicator color="#1E7A45" /> : (
            <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, justifyContent: 'center' }}><Ionicons name="logo-whatsapp" size={20} color="#1E7A45" /><Text style={s.waTxt}>{t('sendWa')}</Text></View>
          )}
        </Pressable>
        {!!onCancel && <Pressable onPress={onCancel}><Text style={[s.link, { color: colors.muted, textAlign: 'center' }]}>{t('cancel')}</Text></Pressable>}
        {!!err && <Text style={s.err}>{err}</Text>}
      </View>
    );
  }
  return (
    <View style={s.box}>
      {/* Une seule ligne : « Entrez le code reçu au +222 … » */}
      <Text style={[s.p, { textAlign: 'center' }]}>{t(ch === 'whatsapp' ? 'sentWa' : 'sent')} <Text style={s.num}>{ltr('+222 ' + String(shown).replace(/(\d{2})(?=\d)/g, '$1 '))}</Text></Text>
      <TextInput ref={input} value={code} onChangeText={(v) => { const c = v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\D/g, '').slice(0, 6); setCode(c); if (c.length === 6) check(c); }}
        keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" maxLength={6} placeholder={t('ph')} placeholderTextColor={colors.muted} style={[s.code, !code && s.codeEmpty]} />
      {!!err && <Text style={s.err}>{err}</Text>}
      <Pressable style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={() => check()}>
        {busy ? <ActivityIndicator color="#fff" /> : <IconText icon={Check} rtl={rtl} center size={20} style={s.btnTxt} text={t('ok')} />}
      </Pressable>
      <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', justifyContent: 'space-between' }}>
        {left > 0 ? <Text style={[s.link, { color: colors.muted, textDecorationLine: 'none' }]}>{t('wait').replace('{s}', left)}</Text>
          : <Pressable onPress={() => send()} disabled={busy}><Text style={s.link}>{t('resend')}</Text></Pressable>}
        {!!onCancel && <Pressable onPress={onCancel}><Text style={[s.link, { color: colors.muted }]}>{t('cancel')}</Text></Pressable>}
      </View>
      {left <= 0 && (
        <Pressable style={ch === 'sms' ? s.waBtn : null} onPress={() => send(ch === 'sms' ? 'whatsapp' : 'sms')} disabled={busy}>
          {ch === 'sms' ? (
            <View style={{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, justifyContent: 'center' }}><Ionicons name="logo-whatsapp" size={20} color="#1E7A45" /><Text style={[s.waTxt, { textAlign: 'center' }]}>{t('alt')}</Text></View>
          ) : <Text style={[s.link, { textAlign: 'center' }]}>{t('altWa')}</Text>}
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: colors.white, borderRadius: radius.l, padding: 16, gap: 12, borderWidth: 1, borderColor: colors.border },
  num: { fontWeight: '800', color: colors.text },
  p: { fontSize: 15, color: colors.text, lineHeight: 23, fontWeight: '700' },
  waBtn: { borderWidth: 1.5, borderColor: '#25D366', backgroundColor: '#EAF7EE', borderRadius: radius.m, paddingVertical: 12, paddingHorizontal: 10 },
  waFull: { borderWidth: 1.5, borderColor: '#25D366', backgroundColor: '#EAF7EE', borderRadius: radius.m, paddingVertical: 14, alignItems: 'center' },
  waTxt: { color: '#1E7A45', fontWeight: '800', fontSize: 15, flexShrink: 1 },
  codeEmpty: { letterSpacing: 0, fontSize: 18 },
  code: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.m, paddingVertical: 12, fontSize: 26, letterSpacing: 10, textAlign: 'center', color: colors.text, backgroundColor: colors.white },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 16, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  link: { color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' },
  err: { color: colors.danger, fontWeight: '600', textAlign: 'center' },
});
