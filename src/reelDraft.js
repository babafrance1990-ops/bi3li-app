// Brouillon d'un reel entre l'éditeur et la publication : gros fichiers (musique) gardés ici, pas dans l'adresse
let draft = { music: null };
export const getDraft = () => draft;
export const setMusic = (m) => { draft = { ...draft, music: m }; };
export const clearDraft = () => { draft = { music: null }; };
