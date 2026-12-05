// Fond d'une fenêtre (Modal) qui contient un champ : son contenu remonte au-dessus du clavier,
// sur iPhone (KeyboardAvoidingView) et sur Android (l'écran ne se réduit pas : on ajoute la hauteur du clavier).
import { KeyboardAvoidingView, Platform } from 'react-native';
import { useKbHeight } from '../useKbPad';

export default function KbAvoid({ style, children }) {
  const kbA = useKbHeight();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[style, Platform.OS === 'android' && kbA > 0 && { paddingBottom: kbA + 12, justifyContent: 'flex-end' }]}>
      {children}
    </KeyboardAvoidingView>
  );
}
