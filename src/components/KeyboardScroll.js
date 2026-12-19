// ScrollView qui garde le champ en cours de saisie au-dessus du clavier, sur iPhone et Android.
// Utilise la bibliothèque react-native-keyboard-controller (ancien réglage manuel supprimé).
import { forwardRef } from 'react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

const KeyboardScroll = forwardRef(function KeyboardScroll({ onScroll, contentContainerStyle, children, ...props }, ref) {
  return (
    <KeyboardAwareScrollView ref={ref} keyboardShouldPersistTaps="handled" bottomOffset={100}
      onScroll={onScroll} contentContainerStyle={contentContainerStyle} {...props}>
      {children}
    </KeyboardAwareScrollView>
  );
});

export default KeyboardScroll;
