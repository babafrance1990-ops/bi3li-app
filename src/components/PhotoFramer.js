import { useEffect, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { Image } from 'expo-image';

// Cadre de recadrage sur place (façon Facebook) : l'image est dans le cadre, on la fait glisser
// et on la pince pour choisir la partie visible. Le cadre reste rectangulaire (couverture) ou rond (photo).
// onChange reçoit la zone choisie en pixels de l'image d'origine : { originX, originY, width, height }.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export default function PhotoFramer({ photo, frameW, frameH, round = false, onChange }) {
  const pw = photo.width || 1;
  const ph = photo.height || 1;
  // Échelle de base : l'image remplit le cadre
  const base = Math.max(frameW / pw, frameH / ph);

  const v = useRef(null); // { zoom, x, y } : zoom 1 = image qui remplit le cadre, x/y = décalage
  const [, force] = useState(0);
  if (!v.current) {
    const dw = pw * base, dh = ph * base;
    v.current = { zoom: 1, x: (frameW - dw) / 2, y: (frameH - dh) / 2 };
  }

  const dims = (zoom) => ({ dw: pw * base * zoom, dh: ph * base * zoom });
  const limits = (zoom) => {
    const { dw, dh } = dims(zoom);
    return { minX: frameW - dw, minY: frameH - dh };
  };

  // Zone choisie en pixels de l'image d'origine
  function boxFor(s) {
    const { dw } = dims(s.zoom);
    const k = dw / pw; // pixels de cadre par pixel d'image
    const originX = Math.max(0, Math.round(-s.x / k));
    const originY = Math.max(0, Math.round(-s.y / k));
    const width = Math.min(pw - originX, Math.round(frameW / k));
    const height = Math.min(ph - originY, Math.round(frameH / k));
    return { originX, originY, width, height };
  }

  function apply(next) {
    const l = limits(next.zoom);
    v.current = { zoom: next.zoom, x: clamp(next.x, l.minX, 0), y: clamp(next.y, l.minY, 0) };
    force((n) => n + 1);
    onChange && onChange(boxFor(v.current));
  }

  // Zoom autour du centre du cadre
  function zoomTo(nz) {
    const cur = v.current;
    const z = clamp(nz, 1, 4);
    const a = dims(cur.zoom), b = dims(z);
    const cx = frameW / 2, cy = frameH / 2;
    apply({
      zoom: z,
      x: cx - ((cx - cur.x) / a.dw) * b.dw,
      y: cy - ((cy - cur.y) / a.dh) * b.dh,
    });
  }

  const gesture = useRef({ start: null, pinch: null, wasPinch: false });

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onStartShouldSetPanResponderCapture: () => true,
    onMoveShouldSetPanResponderCapture: () => true,
    onPanResponderGrant: () => {
      gesture.current.start = { x: v.current.x, y: v.current.y };
      gesture.current.pinch = null;
    },
    onPanResponderMove: (e, g) => {
      const touches = e.nativeEvent.touches || [];
      if (touches.length >= 2) {
        const [a, b] = touches;
        const d = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
        if (!gesture.current.pinch) gesture.current.pinch = { d0: d || 1, z0: v.current.zoom };
        gesture.current.wasPinch = true;
        zoomTo(gesture.current.pinch.z0 * (d / gesture.current.pinch.d0));
        return;
      }
      if (gesture.current.wasPinch) {
        // Un doigt relâché après un pincement : on repart de la position actuelle, sans saut
        gesture.current.wasPinch = false;
        gesture.current.start = { x: v.current.x - g.dx, y: v.current.y - g.dy };
      }
      gesture.current.pinch = null;
      const st = gesture.current.start || { x: v.current.x, y: v.current.y };
      apply({ zoom: v.current.zoom, x: st.x + g.dx, y: st.y + g.dy });
    },
    onPanResponderTerminationRequest: () => false,
  })).current;

  // Envoie la zone initiale au parent
  useEffect(() => { onChange && onChange(boxFor(v.current)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const { dw, dh } = dims(v.current.zoom);
  return (
    <View {...pan.panHandlers} style={{ width: frameW, height: frameH, borderRadius: round ? frameW / 2 : 12, overflow: 'hidden', backgroundColor: '#000' }}>
      <Image source={{ uri: photo.uri }} style={{ position: 'absolute', left: v.current.x, top: v.current.y, width: dw, height: dh }} contentFit="cover" />
    </View>
  );
}
