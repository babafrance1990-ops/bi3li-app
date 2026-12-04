// Message à l'utilisateur.
// Sur téléphone : notre propre fenêtre (DialogHost), avec le texte centré. Depuis iOS 26, les
// alertes du système alignent le texte à gauche, ce qui est mal lisible en arabe.
// Sur le web : confirm / alert du navigateur.
import { Alert, Platform } from 'react-native';

let show = null; // fourni par <DialogHost /> (src/components/DialogHost.js)
export function setDialogHandler(fn) { show = fn; }

// buttons : [{ text, onPress, style: 'cancel' | 'destructive' }]
export function notify(message, buttons) {
  if (Platform.OS === 'web') {
    const action = (buttons || []).filter((b) => b.onPress).pop();
    if (action) { if (window.confirm(message + '\n\n→ ' + action.text)) action.onPress(); }
    else window.alert(message);
    return;
  }
  if (show) return show({ message, buttons });
  Alert.alert('', message, buttons);
}

// Comme Alert.alert(titre, texte, boutons), mais dans notre fenêtre centrée
export function ask(title, message, buttons) {
  return notify(message ? title + '\n\n' + message : title, buttons);
}
