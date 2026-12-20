// Bulle de commentaire pleine, avec trois points (style TikTok)
import Svg, { Circle, Path } from 'react-native-svg';

export default function CommentIcon({ size = 30, color = '#fff' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M12 2.5C6.2 2.5 2 6.2 2 10.8c0 2.4 1.3 4.5 3.4 6L4.3 21l4.6-2.4c1 .2 2 .3 3.1.3 5.8 0 10-3.7 10-8.1S17.8 2.5 12 2.5z" />
      <Circle cx="7.5" cy="10.8" r="1.3" fill="#000" fillOpacity="0.75" />
      <Circle cx="12" cy="10.8" r="1.3" fill="#000" fillOpacity="0.75" />
      <Circle cx="16.5" cy="10.8" r="1.3" fill="#000" fillOpacity="0.75" />
    </Svg>
  );
}
