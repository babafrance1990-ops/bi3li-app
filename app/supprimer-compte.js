// Suppression définitive du compte depuis l'application (exigé par l'App Store et Google Play).
// On explique ce qui sera effacé, puis on confirme avec le code secret.
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useKbHeight } from '../src/useKbPad';
import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { api } from '../src/api';
import { useAuth } from '../src/auth';
import { useLang } from '../src/i18n';
import { notify } from '../src/notify';
import { colors, radius } from '../src/theme';
import { Badge } from '../src/components/Icon';

const T = {
  ar: {
    title: 'حذف حسابي', intro: 'سيتم حذف حسابك نهائياً، ولا يمكن التراجع عن ذلك. سيُحذف:',
    l: ['كل إعلاناتك وصورها وفيديوهاتها', 'رسائلك ومحادثاتك', 'متجرك والمفضلة والتنبيهات', 'رقم هاتفك واسمك من بيعلي'],
    pin: 'اكتب رمزك السري للتأكيد', btn: 'حذف حسابي نهائياً', cancel: 'إلغاء', forgot: 'نسيت الرمز السري؟',
    sure: 'هل أنت متأكد؟ سيُحذف حسابك وكل إعلاناتك نهائياً.', yes: 'نعم، احذف', bad: 'الرمز السري غير صحيح.',
    err: 'تعذّر الحذف. تحقق من الاتصال وأعد المحاولة.', done: 'تم حذف حسابك. شكراً لاستعمالك بيعلي.',
  },
  fr: {
    title: 'Supprimer mon compte', intro: 'Votre compte sera supprimé définitivement. Impossible de revenir en arrière. Seront effacés :',
    l: ['toutes vos annonces, avec leurs photos et vidéos', 'vos messages et conversations', 'votre boutique, vos favoris et vos alertes', 'votre numéro et votre nom sur Bi3li'],
    pin: 'Tapez votre code secret pour confirmer', btn: 'Supprimer définitivement mon compte', cancel: 'Annuler', forgot: 'Code secret oublié ?',
    sure: 'Êtes-vous sûr ? Votre compte et toutes vos annonces seront supprimés définitivement.', yes: 'Oui, supprimer', bad: 'Code secret incorrect.',
    err: 'Suppression impossible. Vérifiez la connexion et réessayez.', done: 'Votre compte est supprimé. Merci d’avoir utilisé Bi3li.',
  },
};

export default function SupprimerCompte() {
  const kbA = useKbHeight(); // Android : hauteur du clavier (l'écran ne se réduit plus tout seul)
  const { lang, rtl } = useLang();
  const t = T[lang] || T.ar;
  const { user, logout } = useAuth();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const al = rtl ? { textAlign: 'right', writingDirection: 'rtl' } : null;

  async function doDelete() {
    setBusy(true); setErr('');
    try {
      await api.deleteAccount(pin);
      await logout(); // efface le jeton et l'utilisateur sur ce téléphone
      router.replace('/(tabs)');
      setTimeout(() => notify(t.done), 300);
    } catch (e) {
      setErr(e.code === 'badpass' ? t.bad : t.err); setPin('');
    } finally { setBusy(false); }
  }
  const ask = () => notify(t.sure, [{ text: t.cancel, style: 'cancel' }, { text: t.yes, style: 'destructive', onPress: doDelete }]);
  const ok = /^\d{4}$/.test(pin) && !busy;

  return (
    <KeyboardAvoidingView style={{ flex: 1, paddingBottom: kbA, backgroundColor: colors.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Badge as={Trash2} size={64} color={colors.danger} />
        <Text style={s.title}>{t.title}</Text>
        <Text style={[s.txt, al]}>{t.intro}</Text>
        <View style={{ gap: 6 }}>
          {t.l.map((x) => <Text key={x} style={[s.txt, al]}>{'•  ' + x}</Text>)}
        </View>
        {!!user && <Text style={[s.label, al]}>{t.pin}</Text>}
        <TextInput style={s.pin} value={pin} onChangeText={(v) => { setErr(''); setPin(v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/\D/g, '').slice(0, 4)); }}
          keyboardType="number-pad" maxLength={4} secureTextEntry placeholder="••••" placeholderTextColor="#B8B2A3" />
        {!!err && <Text style={s.err}>{err}</Text>}
        <Pressable style={[s.btn, !ok && { opacity: 0.45 }]} disabled={!ok} onPress={ask}>
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{t.btn}</Text>}
        </Pressable>
        <Pressable onPress={() => router.push({ pathname: '/code-oublie', params: { phone: String(user?.phone || '').replace(/\D/g, '').slice(-8) } })}>
          <Text style={s.link}>{t.forgot}</Text>
        </Pressable>
        <Pressable onPress={() => router.back()}><Text style={[s.link, { color: colors.muted }]}>{t.cancel}</Text></Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 24, gap: 14, alignItems: 'stretch' },
  title: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' },
  txt: { fontSize: 15, color: colors.text, lineHeight: 22 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 6 },
  pin: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, padding: 14, fontSize: 22, textAlign: 'center', letterSpacing: 8, backgroundColor: colors.bg },
  err: { color: colors.danger, textAlign: 'center' },
  btn: { backgroundColor: colors.danger, borderRadius: radius.m, padding: 16, alignItems: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
  link: { color: colors.primaryDark, textAlign: 'center', padding: 8, fontWeight: '600' },
});
