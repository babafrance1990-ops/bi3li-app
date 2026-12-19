import Svg, { Path } from 'react-native-svg';

// Flèche de partage « courbe pleine », comme sur TikTok. Utilisée partout dans l'appli.
export default function ShareArrow({ size = 24, color = '#fff' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M14 3 L22 9.5 L14 16 V12.5 C8 12.5 4.5 14.5 2.5 20 C3.5 13.5 7 9 14 8.5 Z" fill={color} />
    </Svg>
  );
}
