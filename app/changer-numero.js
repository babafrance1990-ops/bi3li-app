// Changer le numéro du compte : code secret actuel + nouveau numéro, puis code reçu sur le nouveau numéro.
// Les annonces, messages, favoris et la boutique restent sur le compte (même fonction que sur le site).
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { api, cleanPhone } from '../src/api';
import { useAuth } from '../src/auth';
import KeyboardScroll from '../src/components/KeyboardScroll';
import PinField from '../src/components/PinField';
import SmsCode from '../src/components/SmsCode';
import { useLang } from '../src/i18n';
import { ltr } from '../src/ltr';
import { notify } from '../src/notify';
import { invalidateAds } from '../src/store';
import { colors, radius } from '../src/theme';
import { Badge } from '../src/components/Icon';
import Smartphone from 'lucide-react-native/icons/smartphone';

const T = {
  fr: {
    title: 'Changer de numéro', now: 'Numéro actuel', intro: 'Vos annonces, messages, favoris et votre boutique restent sur votre compte.',
    pin: 'Votre code secret actuel', newp: 'Nouveau numéro', ph: '8 chiffres', next: 'Recevoir le code sur le nouveau numéro',
    done: 'Votre numéro a été changé.', admin: 'Le numéro d’un compte administrateur ne peut pas être changé depuis l’application.',
    e_badpass: 'Code secret incorrect. Il reste {n} essai(s).', e_locked: 'Trop d’essais. Réessayez dans {n} min.', e_recent: 'Vous avez déjà changé de numéro récemment. Réessayez dans {n} jour(s).',
    e_pinfmt: 'Écrivez votre code secret à 4 chiffres.', e_phone: 'Écrivez un numéro mauritanien de 8 chiffres.', e_same: 'C’est déjà votre numéro.', e_taken: 'Ce numéro est déjà utilisé par un autre compte.', e_admin: 'Ce numéro ne peut pas être utilisé.',
    e_too_many: 'Trop de demandes. Réessayez dans une heure.', e_wait: 'Patientez une minute avant de redemander un code.', e_sms_send: 'Impossible d’envoyer le SMS pour l’instant. Réessayez plus tard.', e_net: 'Connexion impossible. Réessayez.',
  },
  ar: {
    title: 'تغيير رقم الهاتف', now: 'الرقم الحالي', intro: 'تبقى إعلاناتك ورسائلك ومفضلتك ومتجرك في حسابك.',
    pin: 'رمزك السري الحالي', newp: 'الرقم الجديد', ph: '8 أرقام', next: 'استلام الرمز على الرقم الجديد',
    done: 'تم تغيير رقمك.', admin: 'لا يمكن تغيير رقم حساب الإدارة من التطبيق.',
    e_badpass: 'الرمز السري غير صحيح. بقيت {n} محاولة.', e_locked: 'محاولات كثيرة. أعد المحاولة بعد {n} دقيقة.', e_recent: 'غيّرت رقمك مؤخراً. أعد المحاولة بعد {n} يوم.',
    e_pinfmt: 'اكتب رمزك السري من 4 أرقام.', e_phone: 'اكتب رقماً موريتانياً من 8 أرقام.', e_same: 'هذا رقمك الحالي.', e_taken: 'هذا الرقم مستعمل في حساب آخر.', e_admin: 'لا يمكن استعمال هذا الرقم.',
    e_too_many: 'طلبات كثيرة. أعد المحاولة بعد ساعة.', e_wait: 'انتظر دقيقة قبل طلب رمز جديد.', e_sms_send: 'تعذّر إرسال الرسالة حالياً. أعد المحاولة لاحقاً.', e_net: 'تعذّر الاتصال. أعد المحاولة.',
  },
};

export default function ChangerNumero() {
  const { user, reloadUser } = useAuth();
  const { lang, rtl } = useLang();
  const t = (k, n) => String(T[lang][k] ?? k).replace('{n}', n ?? '');
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const [pin, setPin] = useState('');
  const [phone, setPhone] = useState('');
  const [sent, setSent] = useState(null); // { nonce, phone } après l'envoi du code
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!user) return null;

  const errMsg = (e) => {
    const d = e?.data || {};
    const n = d.left ?? d.min ?? d.days;
    return T[lang]['e_' + e?.code] ? t('e_' + e.code, n) : t('e_net');
  };
  async function start() {
    setErr('');
    if (!/^\d{4}$/.test(pin)) { setErr(t('e_pinfmt')); return; }
    if (!/^[234]\d{7}$/.test(cleanPhone(phone))) { setErr(t('e_phone')); return; }
    setBusy(true);
    try { setSent(await api.phoneStart(pin, phone, lang, 'sms')); }
    catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }
  async function finished() {
    await reloadUser(); invalidateAds();
    notify(t('done'));
    router.back();
  }

  return (
    <KeyboardScroll contentContainerStyle={s.wrap}>
      <Stack.Screen options={{ title: t('title') }} />
      <View style={s.head}>
        <Badge as={Smartphone} size={60} />
        <Text style={s.p}>{t('intro')}</Text>
      </View>
      {user.admin ? (
        <Text style={[s.p, { textAlign: 'center' }]}>{t('admin')}</Text>
      ) : sent ? (
        <SmsCode initial={sent} phone={cleanPhone(phone)} startFn={(l, ch) => api.phoneStart(pin, phone, l, ch)} checkFn={api.phoneCheck} onDone={finished} onCancel={() => setSent(null)} />
      ) : (
        <>
          <View style={[s.nowCard, row]}>
            <Text style={s.small}>{t('now')}</Text>
            <Text style={s.nowNum}>{ltr('+222 ' + user.phone)}</Text>
          </View>

          <Text style={[s.label, al]}>{t('pin')}</Text>
          <PinField value={pin} onChangeText={(v) => setPin(v.replace(/\D/g, '').slice(0, 4))} style={s.field} placeholder="••••" />

          <Text style={[s.label, al]}>{t('newp')}</Text>
          <View style={[s.phoneRow, { flexDirection: 'row' }]}>
            <View style={s.prefix}><Text style={s.prefixTxt}>+222</Text></View>
            <TextInput value={phone} onChangeText={(v) => setPhone(v.replace(/[^\d٠-٩]/g, '').slice(0, 8))} keyboardType="number-pad" placeholder={t('ph')} placeholderTextColor={colors.muted}
              style={s.phoneInput} maxLength={8} maxFontSizeMultiplier={1.3} />
          </View>

          {!!err && <Text style={[s.err, { textAlign: 'center' }]}>{err}</Text>}
          <Pressable style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={start}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{t('next')}</Text>}
          </Pressable>
        </>
      )}
    </KeyboardScroll>
  );
}

const FIELD_H = 56;
const s = StyleSheet.create({
  wrap: { padding: 20, gap: 12, paddingBottom: 40 },
  head: { alignItems: 'center', gap: 10, marginTop: 4, marginBottom: 4 },
  p: { fontSize: 15, color: colors.muted, lineHeight: 22, textAlign: 'center', paddingHorizontal: 8 },
  nowCard: { alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, paddingHorizontal: 16, paddingVertical: 14 },
  small: { fontSize: 14, color: colors.muted, fontWeight: '600' },
  nowNum: { fontSize: 16, color: colors.text, fontWeight: '800', letterSpacing: 0.5 },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 10, marginBottom: -2 },
  field: { height: FIELD_H, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.m, paddingHorizontal: 16, fontSize: 18, backgroundColor: colors.white, color: colors.text, textAlign: 'center', letterSpacing: 6 },
  phoneRow: { height: FIELD_H, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.m, backgroundColor: colors.white, overflow: 'hidden', alignItems: 'stretch' },
  prefix: { width: 84, justifyContent: 'center', alignItems: 'center', backgroundColor: '#EFEBDF', borderRightWidth: 1, borderRightColor: colors.border },
  prefixTxt: { fontSize: 16, fontWeight: '800', color: colors.text },
  phoneInput: { flex: 1, paddingHorizontal: 16, fontSize: 18, color: colors.text, textAlign: 'center', letterSpacing: 3 },
  err: { color: colors.danger, fontWeight: '600', marginTop: 4 },
  btn: { height: 54, backgroundColor: colors.primary, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
