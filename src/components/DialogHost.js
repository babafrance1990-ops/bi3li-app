// Fenêtre de message centrée (remplace Alert.alert sur téléphone) : texte au milieu,
// boutons en pleine largeur, rouge pour les actions dangereuses.
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { setDialogHandler } from '../notify';
import { useLang } from '../i18n';
import { colors, radius } from '../theme';

export default function DialogHost() {
  const { rtl } = useLang();
  const [queue, setQueue] = useState([]);
  useEffect(() => {
    setDialogHandler((d) => setQueue((q) => [...q, d]));
    return () => setDialogHandler(null);
  }, []);

  const cur = queue[0];
  const buttons = cur?.buttons?.length ? cur.buttons : [{ text: rtl ? 'حسناً' : 'OK' }];
  // le bouton « Annuler » toujours en dernier
  const ordered = [...buttons.filter((b) => b.style !== 'cancel'), ...buttons.filter((b) => b.style === 'cancel')];

  function press(b) {
    setQueue((q) => q.slice(1));
    // laisser la fenêtre se fermer avant l'action (qui peut ouvrir une autre fenêtre)
    if (b?.onPress) setTimeout(() => b.onPress(), 60);
  }
  const back = () => press(buttons.find((b) => b.style === 'cancel') || (buttons.length === 1 ? buttons[0] : null));

  return (
    <Modal visible={!!cur} transparent animationType="fade" onRequestClose={back} statusBarTranslucent>
      <View style={s.shade}>
        <View style={s.card} accessibilityViewIsModal>
          <Text style={s.msg}>{cur?.message}</Text>
          <View style={s.btns}>
            {ordered.map((b, i) => (
              <Pressable key={i} onPress={() => press(b)} accessibilityRole="button"
                style={({ pressed }) => [s.btn, b.style === 'cancel' ? s.btnCancel : b.style === 'destructive' ? s.btnDanger : s.btnMain, pressed && { opacity: 0.75 }]}>
                <Text style={[s.btnTxt, b.style === 'cancel' && { color: colors.text }]}>{b.text}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  card: { width: '100%', maxWidth: 380, backgroundColor: colors.white, borderRadius: 22, paddingTop: 26, paddingHorizontal: 20, paddingBottom: 18, gap: 20 },
  msg: { fontSize: 17, lineHeight: 26, color: colors.text, textAlign: 'center', fontWeight: '600' },
  btns: { gap: 10 },
  btn: { borderRadius: radius.m, paddingVertical: 14, alignItems: 'center' },
  btnMain: { backgroundColor: colors.primary },
  btnDanger: { backgroundColor: colors.danger },
  btnCancel: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
