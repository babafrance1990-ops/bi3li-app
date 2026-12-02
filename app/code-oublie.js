// « Code oublié » sur une page à part (moins de confusion sur l'écran de connexion) :
// 1) choisir SMS ou WhatsApp → 2) taper le code reçu → 3) choisir un nouveau code secret.
// La page remonte quand le clavier s'ouvre, pour que les champs restent visibles.
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { KeyRound } from 'lucide-react-native';
import { api, cleanPhone } from '../src/api';
import { useAuth } from '../src/auth';
import { Badge } from '../src/components/Icon';
import SmsCode from '../src/components/SmsCode';
import { useLang } from '../src/i18n';
import { colors, radius } from '../src/theme';

const T = {
  fr: { title: 'Code oublié', intro: 'Recevez un code pour vous reconnecter, puis choisissez un nouveau code secret.', s1: 'Numéro', s2: 'Code reçu', s3: 'Nouveau code',
    npT: 'Choisissez votre nouveau code secret', np1: 'Nouveau code (4 chiffres)', np2: 'Confirmez le code', npSave: 'Enregistrer mon nouveau code', npLater: 'Plus tard',
    errCode: 'Le code doit contenir 4 chiffres.', errSame: 'Les deux codes ne sont pas identiques.', errWeak: 'Code trop simple, choisissez-en un autre.', net: 'Connexion impossible. Réessayez.' },
  ar: { title: 'نسيت الرقم السري', intro: 'استلم رمزاً لتدخل إلى حسابك، ثم اختر رقماً سرياً جديداً.', s1: 'الرقم', s2: 'الرمز', s3: 'رمز جديد',
    npT: 'اختر رقمك السري الجديد', np1: 'الرقم السري الجديد (4 أرقام)', np2: 'أكّد الرقم السري', npSave: 'حفظ رقمي السري الجديد', npLater: 'لاحقاً',
    errCode: 'يجب أن يتكون الرقم السري من 4 أرقام.', errSame: 'الرقمان غير متطابقين.', errWeak: 'الرقم سهل جداً، اختر رقماً آخر.', net: 'تعذّر الاتصال. أعد المحاولة.' },
};

export default function CodeOublie() {
  const { phone = '' } = useLocalSearchParams();
  const { signInWith } = useAuth();
  const { lang, rtl } = useLang();
  const t = (k) => T[lang][k];
  const [step, setStep] = useState(2); // 2 : recevoir et taper le code ; 3 : nouveau code
  const [pin, setPin] = useState({ a: '', b: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const num = cleanPhone(String(phone));

  async function save() {
    if (!/^\d{4}$/.test(pin.a)) { setErr(t('errCode')); return; }
    if (pin.a !== pin.b) { setErr(t('errSame')); return; }
    setBusy(true); setErr('');
    try { await api.setPin(pin.a); if (router.canDismiss?.()) router.dismissAll(); router.navigate('/compte'); }
    catch (e) { setErr(e.code === 'pin_weak' ? t('errWeak') : t('net')); } finally { setBusy(false); }
  }

  const Steps = () => (
    <View style={[s.steps, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {['s1', 's2', 's3'].map((k, i) => (
        <View key={k} style={{ flex: 1, gap: 4 }}>
          <View style={[s.bar, i + 1 <= step && { backgroundColor: colors.primary }]} />
          <Text style={[s.stepTxt, i + 1 === step && { color: colors.text, fontWeight: '800' }]}>{i + 1}. {t(k)}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <Stack.Screen options={{ title: t('title') }} />
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Steps />
        {step === 2 ? (
          <>
            <Badge as={KeyRound} size={64} />
            <Text style={s.intro}>{t('intro')}</Text>
            <SmsCode purpose="reset" phone={num}
              onDone={async (r) => { if (r.token) { await signInWith(r); setStep(3); } }} />
          </>
        ) : (
          <>
            <Text style={s.h}>{t('npT')}</Text>
            <TextInput style={s.pin} value={pin.a} onChangeText={(v) => setPin({ ...pin, a: v.replace(/\D/g, '') })} placeholder={t('np1')} placeholderTextColor={colors.muted} keyboardType="number-pad" maxLength={4} secureTextEntry autoFocus />
            <TextInput style={s.pin} value={pin.b} onChangeText={(v) => setPin({ ...pin, b: v.replace(/\D/g, '') })} placeholder={t('np2')} placeholderTextColor={colors.muted} keyboardType="number-pad" maxLength={4} secureTextEntry />
            {!!err && <Text style={s.err}>{err}</Text>}
            <Pressable style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={save}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{t('npSave')}</Text>}
            </Pressable>
            <Pressable onPress={() => { if (router.canDismiss?.()) router.dismissAll(); router.navigate('/compte'); }}><Text style={s.later}>{t('npLater')}</Text></Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, gap: 16, paddingBottom: 60 },
  steps: { gap: 8 },
  bar: { height: 5, borderRadius: 3, backgroundColor: colors.border },
  stepTxt: { fontSize: 12, color: colors.muted, textAlign: 'center' },
  intro: { fontSize: 16, color: colors.text, textAlign: 'center', lineHeight: 24 },
  h: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center', marginTop: 8 },
  pin: { borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.m, backgroundColor: colors.white, paddingVertical: 14, fontSize: 20, textAlign: 'center', color: colors.text },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 16, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  later: { color: colors.muted, textAlign: 'center', textDecorationLine: 'underline' },
  err: { color: colors.danger, fontWeight: '600', textAlign: 'center' },
});
