// Numéro de téléphone (ou nombre) dans une phrase arabe : toujours affiché de gauche à droite.
// Isolat LTR (⁦…⁩) + marques LRM + espaces insécables : certains Android ne gèrent pas bien
// l'isolat seul et affichaient « 40 25 45 36 222+ ».
export const ltr = (s) => '\u2066\u200E' + String(s).replace(/ /g, '\u00A0') + '\u200E\u2069';
