// ScrollView qui garde TOUJOURS le champ en cours de saisie au-dessus du clavier, sur iPhone et Android.
// À utiliser à la place de ScrollView dans tout écran qui contient des champs : plus besoin de régler
// chaque champ un par un.
//  - Quand le clavier s'ouvre, ou quand on passe à un autre champ, on mesure la position du champ
//    à l'écran ; s'il est caché par le clavier (ou sous le haut de l'écran), la page défile juste assez.
//  - Android (affichage bord à bord) : l'écran ne se réduit pas avec le clavier ; on ajoute sa hauteur
//    en bas de la page, seulement pendant qu'il est ouvert, pour pouvoir faire remonter les derniers champs.
//  - iPhone : automaticallyAdjustKeyboardInsets donne la même place en bas.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Dimensions, Keyboard, Platform, ScrollView, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from 'expo-router';

const GAP = 100;  // espace entre le bas du champ et le haut du clavier : laisse voir le bouton juste en dessous
const TOP = 110;  // en dessous : le champ est caché par l'en-tête

const KeyboardScroll = forwardRef(function KeyboardScroll({ onScroll, contentContainerStyle, children, ...props }, ref) {
  const insets = useSafeAreaInsets();
  const sv = useRef(null);
  const off = useRef(0);
  const kbTop = useRef(0);        // haut du clavier à l'écran (0 = fermé)
  const lastInput = useRef(null);
  const [kbPad, setKbPad] = useState(0);
  useImperativeHandle(ref, () => sv.current);
  // seulement l'écran affiché (les écrans d'avant restent montés derrière)
  const focused = useIsFocused();
  const focusedRef = useRef(focused); focusedRef.current = focused;

  function reveal() {
    const input = TextInput.State?.currentlyFocusedInput?.();
    if (!focusedRef.current || !input || !input.measureInWindow || !kbTop.current) return;
    input.measureInWindow((x, y, w, h) => {
      if (!(h > 0) || !sv.current) return;
      let delta = 0;
      if (y + h + GAP > kbTop.current) delta = y + h + GAP - kbTop.current;   // caché par le clavier
      else if (y < TOP) delta = y - TOP;                                         // caché en haut
      if (Math.abs(delta) > 4) sv.current.scrollTo({ y: Math.max(0, off.current + delta), animated: true });
    });
  }

  useEffect(() => {
    const winH = () => Dimensions.get('window').height;
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      const h = e?.endCoordinates?.height || 0;
      if (Platform.OS === 'android') {
        // la hauteur donnée par Android ne compte pas la barre des boutons du téléphone
        kbTop.current = winH() - (h + insets.bottom);
        setKbPad(h + insets.bottom);
      } else {
        kbTop.current = e?.endCoordinates?.screenY || winH() - h;
      }
      lastInput.current = TextInput.State?.currentlyFocusedInput?.();
      [80, 300, 600].forEach((ms) => setTimeout(reveal, ms));
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => { kbTop.current = 0; setKbPad(0); lastInput.current = null; });
    // Passage d'un champ à un autre pendant que le clavier reste ouvert
    const timer = setInterval(() => {
      if (!kbTop.current) return;
      const cur = TextInput.State?.currentlyFocusedInput?.();
      if (cur && cur !== lastInput.current) { lastInput.current = cur; [60, 300].forEach((ms) => setTimeout(reveal, ms)); }
    }, 250);
    return () => { show.remove(); hide.remove(); clearInterval(timer); };
  }, [insets.bottom]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ScrollView ref={sv} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets {...props}
      scrollEventThrottle={16}
      onScroll={(e) => { off.current = e.nativeEvent.contentOffset.y; onScroll?.(e); }}
      contentContainerStyle={[contentContainerStyle, Platform.OS === 'android' && kbPad > 0 && { paddingBottom: kbPad }]}>
      {children}
    </ScrollView>
  );
});

export default KeyboardScroll;
