// Android (affichage bord à bord, obligatoire depuis Android 15 / Expo 54+) :
// l'écran ne se réduit plus quand le clavier s'ouvre, et la barre des boutons du téléphone
// (◀ ● ■) passe par-dessus le bas de l'appli.
// Ce hook donne la marge à laisser en bas : la hauteur du clavier quand il est ouvert,
// sinon la hauteur de la barre des boutons. Sur iPhone : la zone sûre du bas (le clavier
// y est géré par KeyboardAvoidingView).
import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Sur Android bord à bord, la hauteur donnée par le système ne compte pas la barre des boutons
// du téléphone (◀ ● ■) : on l'ajoute, sinon le clavier cache encore le bas du champ.
export function useKbHeight() {
  const insets = useSafeAreaInsets();
  const [kb, setKb] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const a = Keyboard.addListener('keyboardDidShow', (e) => setKb(e?.endCoordinates?.height || 0));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  return kb > 0 ? kb + insets.bottom : 0;
}

// marge du bas pour une barre collée en bas de l'écran (zone d'écriture, boutons d'action)
export function useBottomPad() {
  const insets = useSafeAreaInsets();
  const kb = useKbHeight(); // déjà avec la barre des boutons
  if (Platform.OS === 'android') return kb > 0 ? kb : insets.bottom;
  return insets.bottom;
}
