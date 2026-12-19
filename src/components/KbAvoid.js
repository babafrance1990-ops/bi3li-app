// Fond d'une fenêtre (Modal) qui contient un champ : son contenu remonte au-dessus du clavier,
// sur iPhone et Android (bibliothèque react-native-keyboard-controller).
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

export default function KbAvoid({ style, children }) {
  return (
    <KeyboardAvoidingView behavior="padding" style={style}>
      {children}
    </KeyboardAvoidingView>
  );
}
