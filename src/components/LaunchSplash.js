// Animation d'ouverture : le logo Bi3li se construit morceau par morceau, puis l'écran s'efface.
// 1) le croissant jaune tourne et grandit ; 2) la feuille verte apparaît ; 3) croissant + étoile ;
// 4) le chariot arrive de côté ; 5) « BI3LI », « بيعلي » et le slogan montent ; 6) fondu vers l'appli.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, Mask, Path } from 'react-native-svg';

const BG = '#FAF8F2', GREEN = '#0B6B3A', GOLD = '#F2B632', RED = '#D21034';
const SIZE = 190;

function Layer({ children, style }) {
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width={SIZE} height={SIZE} viewBox="0 0 200 200">{children}</Svg>
    </Animated.View>
  );
}

export default function LaunchSplash({ onDone }) {
  const v = useRef([...Array(8)].map(() => new Animated.Value(0))).current;
  const [ring, leaf, star, cart, t1, t2, t3, out] = v;
  const pulse = useRef(new Animated.Value(0)).current;
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const sp = (a, delay) => Animated.sequence([Animated.delay(delay), Animated.spring(a, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true })]);
    const tm = (a, delay, d = 380) => Animated.sequence([Animated.delay(delay), Animated.timing(a, { toValue: 1, duration: d, easing: Easing.out(Easing.cubic), useNativeDriver: true })]);
    Animated.sequence([
      Animated.parallel([sp(ring, 0), sp(leaf, 220), sp(star, 520), tm(cart, 700, 450), tm(t1, 900), tm(t2, 1050), tm(t3, 1200)]),
      Animated.timing(pulse, { toValue: 1, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 260, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.delay(150),
      Animated.timing(out, { toValue: 1, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start(() => { setGone(true); onDone && onDone(); });
  }, []);

  if (gone) return null;
  const up = (a) => ({ opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] });

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.wrap, {
      opacity: out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
      transform: [{ scale: out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }],
    }]}>
      <Animated.View style={{ width: SIZE, height: SIZE, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) }] }}>
        {/* croissant jaune + liseré vert : tourne et grandit */}
        <Layer style={{ opacity: ring, transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: ring.interpolate({ inputRange: [0, 1], outputRange: ['-140deg', '0deg'] }) }] }}>
          <Defs>
            <Mask id="cy"><Circle cx="108" cy="98" r="76" fill="#fff" /><Circle cx="116" cy="90" r="71" fill="#000" /></Mask>
            <Mask id="cg"><Circle cx="104" cy="102" r="80" fill="#fff" /><Circle cx="108" cy="98" r="77.5" fill="#000" /></Mask>
          </Defs>
          <Circle cx="104" cy="102" r="80" fill={GREEN} mask="url(#cg)" />
          <Circle cx="108" cy="98" r="76" fill={GOLD} mask="url(#cy)" />
        </Layer>
        {/* feuille verte */}
        <Layer style={{ opacity: leaf, transform: [{ scale: leaf }] }}>
          <Path d="M174 12 C122 14 66 30 54 76 C44 116 68 156 110 156 C152 156 174 126 174 88 C174 60 170 36 174 12 Z" fill={GREEN} />
        </Layer>
        {/* croissant et étoile */}
        <Layer style={{ opacity: star, transform: [{ scale: star.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] }}>
          <Path d="M80 84 A30 30 0 0 0 140 84 A33 22 0 0 1 80 84 Z" fill={GOLD} />
          <Path d="M110 50 l3.5 10.8 h11.4 l-9.2 6.7 3.5 10.8 -9.2 -6.7 -9.2 6.7 3.5 -10.8 -9.2 -6.7 h11.4 Z" fill={GOLD} />
        </Layer>
        {/* chariot + loupe : arrive de la droite */}
        <Layer style={{ opacity: cart, transform: [{ translateX: cart.interpolate({ inputRange: [0, 1], outputRange: [70, 0] }) }] }}>
          <G strokeLinecap="round" strokeLinejoin="round" fill="none">
            <G stroke={BG} strokeWidth={16}>
              <Path d="M116 120 h10 l12 38 h36" /><Circle cx="163" cy="131" r="16" /><Path d="M175 143 l15 15" />
            </G>
            <Path d="M116 120 h10 l12 38 h36" stroke={GREEN} strokeWidth={6.5} />
            <Path d="M131 134 h16" stroke={GREEN} strokeWidth={6.5} />
            <Circle cx="163" cy="131" r="16" stroke={GREEN} strokeWidth={6.5} fill={BG} />
            <Path d="M154 126 a10 10 0 0 1 10 -6" stroke={RED} strokeWidth={4} />
            <Path d="M175 143 l15 15" stroke={GREEN} strokeWidth={8} />
          </G>
          <Circle cx="145" cy="172" r="5.5" fill={RED} stroke={BG} strokeWidth={3} />
          <Circle cx="167" cy="172" r="5.5" fill={RED} stroke={BG} strokeWidth={3} />
        </Layer>
      </Animated.View>
      <Animated.Text style={[s.lat, up(t1)]}>BI3LI</Animated.Text>
      <Animated.Text style={[s.ar, up(t2)]}>بيعلي</Animated.Text>
      <Animated.View style={[s.tag, up(t3)]}>
        <Text style={s.tf}>LE SITE D’ANNONCES EN MAURITANIE</Text>
        <Text style={s.ta}>موقع الإعلانات الموريتاني</Text>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { backgroundColor: BG, alignItems: 'center', justifyContent: 'center', zIndex: 1000, elevation: 1000 },
  lat: { fontSize: 50, fontWeight: '900', color: GREEN, letterSpacing: 2, marginTop: 10 },
  ar: { fontSize: 50, fontWeight: '900', color: GREEN, marginTop: -6, lineHeight: 76 },
  tag: { marginTop: 6, borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: RED, paddingVertical: 6, paddingHorizontal: 8, alignItems: 'center' },
  tf: { fontSize: 12, fontWeight: '800', color: GREEN, letterSpacing: 0.5 },
  ta: { fontSize: 16, fontWeight: '800', color: GREEN, marginTop: 2 },
});
