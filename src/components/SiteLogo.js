// Logo complet Bi3li (feuille, chariot, « BI3LI / بيعلي » et slogan), comme sur le site.
import { Image } from 'react-native';

export default function SiteLogo({ width = 170, style }) {
  return <Image source={require('../../assets/logo.png')} accessibilityLabel="بيعلي · Bi3li"
    style={[{ width, height: width * 734 / 600, alignSelf: 'center' }, style]} resizeMode="contain" />;
}
