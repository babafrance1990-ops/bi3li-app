// Mesures d'attente entre le choix de la vidéo et l'éditeur (test). SHOW_TIMING = false pour masquer.
export const SHOW_TIMING = false;
let t0 = 0;
let marks = [];
export function startTiming() { t0 = Date.now(); marks = []; }
export function mark(name) { if (t0) marks.push([name, (Date.now() - t0) / 1000]); }
export function getMarks() { return marks.map(([n, t]) => n + ' ' + t.toFixed(1) + ' s').join(' · '); }
