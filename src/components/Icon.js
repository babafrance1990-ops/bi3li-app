// Icônes de l'appli (Lucide, style contour) : un seul endroit pour la taille, l'épaisseur et la couleur.
// <Ic as={MapPin} />  ·  <IconText icon={MapPin} text="Nouakchott" style={...} />
import { Text, View } from 'react-native';
import { colors } from '../theme';

export function Ic({ as: Comp, size = 18, color = colors.primary, fill = 'none', sw = 1.9, style }) {
  if (!Comp) return null;
  return <Comp size={size} color={color} fill={fill} strokeWidth={sw} style={style} />;
}

// Icône + texte sur une ligne (l'ordre s'inverse en arabe)
// box : style du cadre (fond, bordure) quand l'icône doit être à l'intérieur d'une pastille
export function IconText({ icon, text, style, color, size, iconColor, rtl, gap = 6, numberOfLines, center, children, box }) {
  const c = iconColor || color || (style && [].concat(style).reduce((a, x) => (x && x.color) || a, null)) || colors.primary;
  return (
    <View style={[{ flexDirection: rtl ? 'row-reverse' : 'row', alignItems: 'center', gap, justifyContent: center ? 'center' : 'flex-start', flexShrink: 1 }, box]}>
      <Ic as={icon} size={size || 16} color={c} />
      <Text style={[style, color && { color }, { flexShrink: 1 }, box && { backgroundColor: 'transparent', padding: 0, paddingHorizontal: 0, paddingVertical: 0, borderWidth: 0 }]} numberOfLines={numberOfLines}>{text}{children}</Text>
    </View>
  );
}

// Grande icône dans un rond teinté (écrans vides, confirmation)
export function Badge({ as, color = colors.primary, size = 72, style }) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '1A', alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }, style]}>
      <Ic as={as} size={size * 0.5} color={color} sw={2} />
    </View>
  );
}
