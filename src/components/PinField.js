// Champ de code secret à 4 chiffres.
// Le texte d'aide (« الرمز السري (4 أرقام) ») est affiché par-dessus le champ, en petit :
// sur iPhone, le texte d'aide d'un champ caché (secureTextEntry) prend la grande taille du champ
// et des lettres très espacées. On n'utilise donc pas le placeholder natif.
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from './Ion';
import { colors } from '../theme';

export default function PinField({ inputRef, style, placeholder, value, eye = true, ...props }) {
  const [show, setShow] = useState(false);
  // Le cadre (marges, bordure, fond, hauteur) est porté par le conteneur. Le champ le remplit entièrement,
  // comme le texte d'aide et l'œil : ainsi tout reste dans la même boîte (sinon le texte d'aide et l'œil
  // se décalent sous le champ).
  const flat = StyleSheet.flatten(style) || {};
  const outer = {}; const inner = {};
  Object.keys(flat).forEach((k) => { (/^(margin|border|background|height|width|elevation|shadow)/.test(k) ? outer : inner)[k] = flat[k]; });
  return (
    <View style={outer}>
      <TextInput ref={inputRef} style={[inner, s.fill, eye && { paddingEnd: 52 }]} secureTextEntry={!show}
        keyboardType="number-pad" maxLength={4} autoCorrect={false} value={value}
        accessibilityLabel={placeholder} {...props} />
      {!value && !!placeholder && (
        <View pointerEvents="none" style={s.phBox}>
          <Text style={s.ph} numberOfLines={1}>{placeholder}</Text>
        </View>
      )}
      {eye && (
        <Pressable onPress={() => setShow((v) => !v)} hitSlop={12} style={s.eye}
          accessibilityRole="button" accessibilityLabel={show ? 'Cacher le code' : 'Afficher le code'}>
          <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, width: '100%', height: '100%' },
  phBox: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 52 },
  ph: { fontSize: 15, color: '#A8A293', letterSpacing: 0 },
  eye: { position: 'absolute', top: 0, bottom: 0, right: 14, justifyContent: 'center' },
});
