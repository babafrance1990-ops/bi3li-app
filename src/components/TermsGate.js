// Fenêtre « J'accepte » pour les comptes sans acceptation enregistrée des conditions d'utilisation
// (comptes créés avant le 10/12/2026, ou créés par l'équipe Bi3li pour un vendeur). Une seule fois.
import { useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../auth';
import { useLang } from '../i18n';
import { colors } from '../theme';

const TX = {
  ar: { t: 'شروط الاستخدام', p: '«بيعلي» يربط بين البائع والمشتري: كل بائع مسؤول عن إعلانه، و«بيعلي» لا يستلم أي مبلغ. اقرأ الشروط ووافق عليها للمتابعة.', read: 'قراءة الشروط', ok: 'أوافق', err: 'تعذّر الاتصال. أعد المحاولة.' },
  fr: { t: 'Nos conditions d’utilisation', p: 'Bi3li met en relation vendeurs et acheteurs : chaque vendeur est responsable de son annonce, et Bi3li ne reçoit aucun paiement. Merci de lire et d’accepter nos conditions pour continuer.', read: 'Lire les conditions', ok: 'J’accepte', err: 'Connexion impossible. Réessayez.' },
};

export default function TermsGate() {
  const { user, acceptTerms } = useAuth();
  const { rtl } = useLang();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!user || user.terms !== false) return null; // ancienne version du serveur : pas de champ → rien
  const L = rtl ? TX.ar : TX.fr;
  const al = rtl ? { textAlign: 'right' } : null;
  async function ok() {
    setBusy(true); setErr('');
    try { await acceptTerms(); } catch { setErr(L.err); } finally { setBusy(false); }
  }
  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => {}}>
      <View style={s.back}>
        <View style={[s.sheet, { paddingBottom: 22 + insets.bottom }]}>
          <Text style={[s.title, al]}>{L.t}</Text>
          <Text style={[s.p, al]}>{L.p}</Text>
          <Pressable onPress={() => Linking.openURL('https://bi3li.net/conditions.html')} hitSlop={8}>
            <Text style={[s.link, al]}>{L.read}</Text>
          </Pressable>
          {!!err && <Text style={[s.err, al]}>{err}</Text>}
          <Pressable disabled={busy} style={[s.btn, busy && { opacity: 0.6 }]} onPress={ok}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnTxt}>{L.ok}</Text>}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 22, gap: 12 },
  title: { fontSize: 19, fontWeight: '800', color: colors.text },
  p: { fontSize: 15, lineHeight: 23, color: colors.text },
  link: { color: colors.primary, fontWeight: '800', fontSize: 15, textDecorationLine: 'underline' },
  err: { color: '#C0392B', fontSize: 14 },
  btn: { backgroundColor: colors.primary, borderRadius: 14, height: 50, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
