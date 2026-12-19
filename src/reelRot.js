// Rotation d'affichage d'un reel (0, 90, 180, 270) : la vidéo elle-même n'est pas retournée, seul l'affichage l'est.
export function rotStyle(rot, W, H) {
  const r = Number(rot) || 0;
  if (r === 90 || r === 270) {
    // on échange largeur et hauteur, puis on tourne autour du centre
    return { position: 'absolute', width: H, height: W, left: (W - H) / 2, top: (H - W) / 2, transform: [{ rotate: r === 90 ? '90deg' : '270deg' }] };
  }
  return { position: 'absolute', left: 0, top: 0, width: W, height: H, transform: r === 180 ? [{ rotate: '180deg' }] : [] };
}
