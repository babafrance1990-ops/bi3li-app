// Recherche par photo lancée depuis l'accueil : le drapeau est lu quand l'onglet Recherche s'affiche
let pending = false;
export const requestImgSearch = () => { pending = true; };
export const takeImgSearch = () => { const v = pending; pending = false; return v; };
