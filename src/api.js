// Client du serveur Bi3li : l'application utilise exactement la même API que le site bi3li.net
// (routes lues dans src/api.js du dépôt Souki).
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const WEB = Platform.OS === 'web';
// Sur le web (bi3li.net/app) : même adresse que la page, donc API_URL vide (bi3li.net ou www.bi3li.net)
// EXPO_PUBLIC_API_URL : serveur de test (profil test-ios), sinon le serveur de production
export const API_URL = WEB ? '' : process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiUrl || 'https://bi3li.net';
const TOKEN_KEY = 'bi3li_token';

// Téléphone : coffre-fort sécurisé ; navigateur : localStorage (le coffre-fort n'existe pas sur le web)
export async function getToken() {
  try { return WEB ? window.localStorage.getItem(TOKEN_KEY) : await SecureStore.getItemAsync(TOKEN_KEY); } catch { return null; }
}
export async function setToken(t) {
  try {
    if (WEB) { if (t) window.localStorage.setItem(TOKEN_KEY, t); else window.localStorage.removeItem(TOKEN_KEY); return; }
    if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {}
}

async function request(path, { method = 'GET', body } = {}) {
  const token = await getToken();
  const res = await fetch(API_URL + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  if (!res.ok) {
    const err = new Error(data?.error || 'http_' + res.status);
    err.code = data?.error;   // ex. nouser, badpass, locked, pin_weak, exists…
    err.data = data;          // ex. { left: 3 } ou { min: 15 }
    err.status = res.status;
    throw err;
  }
  return data;
}

// Ne garde que les 8 chiffres du numéro mauritanien
export const cleanPhone = (p) => String(p || '').replace(/\D/g, '').slice(-8);

export const api = {
  health: () => request('/api/health'),
  config: () => request('/api/config'),

  // Comptes : téléphone (8 chiffres) + code à 4 chiffres (champ « password » côté serveur)
  check: (phone) => request('/api/auth/check', { method: 'POST', body: { phone: cleanPhone(phone) } }),
  login: (phone, code) => request('/api/auth/login', { method: 'POST', body: { phone: cleanPhone(phone), password: code } }),
  register: (phone, code, name, terms) => request('/api/auth/register', { method: 'POST', body: { phone: cleanPhone(phone), password: code, name, terms: !!terms } }),
  // acceptation des conditions d'utilisation (comptes créés avant, ou par l'équipe)
  acceptTerms: () => request('/api/me/terms', { method: 'POST', body: {} }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Reels : liste, publication, signalement, suppression
  reels: (only, seller, text, before) => { const q = [only ? 'only=' + only : '', seller ? 'seller=' + encodeURIComponent(seller) : '', text ? 'q=' + encodeURIComponent(text) : '', before ? 'before=' + before : ''].filter(Boolean).join('&'); return request('/api/reels' + (q ? '?' + q : '')); },
  reelLike: (id, on) => request('/api/reels/' + id + '/like', { method: 'POST', body: { on } }),
  reelPoster: (id, poster) => request('/api/reels/' + id + '/poster', { method: 'POST', body: { poster } }),
  searchUsers: (q) => request('/api/users/search?q=' + encodeURIComponent(q)), // → { users: [{ id, name, city, avatar, verified, shop }] }
  reelComments: (id) => request('/api/reels/' + id + '/comments'),
  reelComment: (id, text) => request('/api/reels/' + id + '/comments', { method: 'POST', body: { text } }),
  reelCommentDelete: (id, cid) => request('/api/reels/' + id + '/comments/' + cid, { method: 'DELETE' }),
  reelSave: (id, on) => request('/api/reels/' + id + '/save', { method: 'POST', body: { on } }),
  reelAdd: (body) => request('/api/reels', { method: 'POST', body }),
  musicList: () => request('/api/music'),
  musicAdd: (body) => request('/api/music', { method: 'POST', body }),
  musicDelete: (id) => request('/api/music/' + id, { method: 'DELETE' }),
  reelReport: (id, reason) => request('/api/reels/' + id + '/report', { method: 'POST', body: { reason } }),
  reelDelete: (id) => request('/api/reels/' + id, { method: 'DELETE' }),
  reelUpdate: (id, body) => request('/api/reels/' + id, { method: 'PUT', body }),

  // WhatsApp : l'utilisateur envoie lui-même un code au numéro de Bi3li, le serveur le reçoit et confirme
  // purpose : verify (vérifier mon numéro, connecté) | reset (code oublié, avec phone) | login
  waStart: (purpose, phone) => request('/api/wa/start', { method: 'POST', body: { purpose, phone: phone ? cleanPhone(phone) : undefined } }), // → { code, nonce, wa } ; erreurs wa_off, too_many, nouser, blocked
  // Code par SMS (ChinqIT) : le serveur l'envoie, puis on renvoie le code tapé → { done, user, token? }
  smsStart: (purpose, phone, lang, ch = 'sms') => request('/api/wa/otp', { method: 'POST', body: { purpose, phone: phone ? cleanPhone(phone) : undefined, lang, ch } }), // ch : 'sms' ou 'whatsapp' // → { nonce, phone, ch }
  // Changer de numéro : code secret actuel + nouveau numéro → code envoyé au nouveau numéro
  phoneStart: (pin, phone, lang, ch = 'sms') => request('/api/me/phone', { method: 'POST', body: { pin, phone: cleanPhone(phone), lang, ch } }),
  phoneCheck: (nonce, code) => request('/api/me/phone/check', { method: 'POST', body: { nonce, code } }),
  smsCheck: (nonce, code) => request('/api/wa/otp/check', { method: 'POST', body: { nonce, code } }),
  waStatus: (code, nonce) => request('/api/wa/status', { method: 'POST', body: { code, nonce } }), // → { done, expired } ou { done: true, user, token? }
  setPin: (pin) => request('/api/me/pin', { method: 'POST', body: { pin } }), // nouveau code secret ; erreurs pin_format, pin_weak
  me: () => request('/api/me'), // → { user } (avec user.searches = recherches enregistrées / alertes)
  // Notifications : enregistrer / oublier ce téléphone (jeton Expo)
  pushRegister: (token, platform, lang) => request('/api/push', { method: 'POST', body: { token, platform, lang } }),
  pushUnregister: (token) => request('/api/push', { method: 'DELETE', body: { token } }),
  updateMe: (body) => request('/api/me', { method: 'PUT', body }), // ex. { searches: [...] }

  // Annonces : liste paginée → { ads, more } ; « before » = date de la dernière annonce reçue
  ads: ({ limit = 40, before } = {}) => request('/api/ads?limit=' + limit + (before ? '&before=' + before : '')),
  ad: (id) => request('/api/ads/' + encodeURIComponent(id)), // → { ad }, une seule annonce
  view: (id) => request('/api/ads/' + id + '/view', { method: 'POST' }),
  reelView: (id) => request('/api/reels/' + id + '/view', { method: 'POST' }), // compte une vue (une par personne et par jour)
  // Recherche faite par le serveur : une page de résultats (paramètres déjà nettoyés)
  searchAds: (params) => request('/api/ads/search?' + Object.entries(params).filter(([, v]) => v !== '' && v != null && v !== 0 && v !== false).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')),
  contact: (id, kind) => request('/api/ads/' + id + '/contact', { method: 'POST', body: { kind } }), // wa | call | msg

  // Dépôt : photo envoyée dès l'ajout → { url: '/api/media/ID' } ; puis annonce → { ad }
  // Erreurs possibles : limit (300 photos/jour), bad_image, too_big, invalid, too_many (60 annonces/jour), verify_needed (+limit)
  uploadMedia: (img) => request('/api/media', { method: 'POST', body: { img } }),
  publish: (ad) => request('/api/ads', { method: 'POST', body: { ad } }),
  // Vidéo d'annonce (comme le site) : on annonce la taille → { id, n, chunk }, puis on envoie les morceaux un par un
  videoStart: (mime, size) => request('/api/videos', { method: 'POST', body: { mime, size } }),
  videoChunk: async (id, i, bytes) => {
    const token = await getToken();
    const res = await fetch(API_URL + '/api/videos/' + id + '/' + i, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: bytes,
    });
    if (!res.ok) { const e = new Error('netErr'); e.code = 'netErr'; throw e; }
  },

  // Mes annonces : modifier → { ad } ; vendu ; remonter (1 fois tous les 7 jours, erreur too_soon + next) ; supprimer ; statistiques
  updateAd: (id, ad) => request('/api/ads/' + id, { method: 'PUT', body: { ad } }),
  soldAd: (id) => request('/api/ads/' + id + '/sold', { method: 'POST' }),
  bumpAd: (id) => request('/api/ads/' + id + '/bump', { method: 'POST' }),
  deleteAd: (id) => request('/api/ads/' + id, { method: 'DELETE' }),
  adStats: (id) => request('/api/ads/' + id + '/stats'), // → { views, contacts, people: [{ kind, t, id, name, avatar }] }

  user: (id) => request('/api/users/' + id), // → { user: { name, city, since, lastSeen, avatar, shop, followers, rating {n, avg}, reactive, verified, following, canReview, myReview } }
  userReviews: (id) => request('/api/users/' + id + '/reviews'), // → { reviews: [{ stars, txt, t, name }] }
  follow: (id, on) => request('/api/users/' + id + '/follow', { method: 'POST', body: { on } }),
  shopVerify: (id, on) => request('/api/users/' + id + '/shop-verify', { method: 'POST', body: { on } }), // admin : coche de la boutique
  teamRename: (id, name) => request('/api/users/' + id + '/team-name', { method: 'POST', body: { name } }), // admin ou recruteur : corriger le nom du vendeur
  notifyFollow: (id, on) => request('/api/users/' + id + '/notify', { method: 'POST', body: { on } }), // cloche : alertes des nouvelles annonces
  review: (id, stars, txt) => request('/api/users/' + id + '/reviews', { method: 'POST', body: { stars, txt } }), // erreur no_contact si jamais échangé
  reportAd: (id, reason) => request('/api/ads/' + id + '/report', { method: 'POST', body: { reason } }),
  // Messagerie : liste (seulement les conversations avec au moins un message), ouverture, envoi, lu
  convs: () => request('/api/convs'), // → { convs: [{ id, adId, title, seller (= l'autre personne), otherId, otherAvatar, otherRead, buyer, updated, msgs: [{ me, txt, t, img }], unread }] }
  openConv: (adId) => request('/api/convs', { method: 'POST', body: { adId } }), // → { id } ; erreur own_ad
  sendMsg: (id, txt, img, voice) => request('/api/convs/' + id + '/messages', { method: 'POST', body: { txt, img, voice } }), // → { ok, t, img, voice }
  deleteMsg: (convId, msgId) => request('/api/convs/' + convId + '/messages/' + msgId, { method: 'DELETE' }),
  reportConv: (id, reason) => request('/api/convs/' + id + '/report', { method: 'POST', body: { reason } }),
  blocks: () => request('/api/blocks'), // → { blocks: [{ id, name, avatar, t }] }
  block: (id, blocked = true) => request('/api/blocks', { method: 'POST', body: { id, blocked } }),
  deleteAccount: (password) => request('/api/me', { method: 'DELETE', body: { password } }), // erreur badpass
  readConv: (id) => request('/api/convs/' + id + '/read', { method: 'POST' }),

  // Administration (compte administrateur) : mêmes routes que le site
  adminStats: () => request('/api/admin/stats'), // → { totals, days: [{ t, ads, users, msgs }], contacts: { call, wa, msg }, cats, cities }
  adminOverview: () => request('/api/admin/overview'), // → { counts, reports: [{ adId, title, n, last, reasons, ownerName, ownerPhone }] }
  adminUsers: (q = '', o = {}) => request('/api/admin/users?q=' + encodeURIComponent(q) + (o.sort ? '&sort=' + o.sort : '') + (o.f ? '&f=' + o.f : '') + (o.offset ? '&offset=' + o.offset : '') + (o.days ? '&days=' + o.days : '')), // → { users: [{ id, name, phone, ads, since, blocked, verified, role }], more }
  adminShops: () => request('/api/admin/shops'), // → { shops: [{ id, name, phone, ads, shop: { name, verified } }] }
  adminDismissReport: (adId) => request('/api/admin/reports/' + adId, { method: 'DELETE' }),
  adminVerify: (id, verified) => request('/api/admin/users/' + id + '/verify', { method: 'POST', body: { verified } }),
  adminShopVerify: (id, verified) => request('/api/admin/users/' + id + '/shopverify', { method: 'POST', body: { verified } }),
  adminRole: (id, role) => request('/api/admin/users/' + id + '/role', { method: 'POST', body: { role } }), // '' ou 'recruiter'
  // l'administrateur supprime un compte (nettoyage du site)
  adminDeleteUser: (id) => request('/api/admin/users/' + id, { method: 'DELETE' }),
  adminBlock: (id, blocked) => request('/api/admin/users/' + id + '/block', { method: 'POST', body: { blocked } }),
  adminPassword: (id, password) => request('/api/admin/users/' + id + '/password', { method: 'POST', body: { password } }), // 4 chiffres
  // boutique d'un commerçant créée par l'équipe (compte créé si besoin) ; suppression : administrateur seulement
  adminShop: ({ phone, name, shop, avatar }) => request('/api/admin/shop', { method: 'POST', body: { phone: cleanPhone(phone), name, shop, ...(avatar ? { avatar } : {}) } }),
  adminDeleteShop: (id) => request('/api/admin/users/' + id + '/shop', { method: 'DELETE' }),
  adminLookup: (phone) => request('/api/admin/lookup?phone=' + cleanPhone(phone)), // → { user } ou { user: null }
  adminPublish: ({ phone, name, verify, ad }) => request('/api/admin/publish', { method: 'POST', body: { phone: cleanPhone(phone), name, verify: !!verify, ad } }), // → { ad, pass?, phone, name, verified }
  adminProspects: () => request('/api/admin/prospects'), // → { prospects, posted }
  adminAddProspect: (body) => request('/api/admin/prospects', { method: 'POST', body }), // { phone, name, src, note, item, txt, thumb, photos }
  imgSearch: (img) => request('/api/imgsearch', { method: 'POST', body: { img } }), // data:image/jpeg → { hit: { fr, ar, cat, score } | null, labels }
  aiWho: (body) => request('/api/ai/who', { method: 'POST', body }), // { img } → { lines } (haut d'une capture : nom du vendeur)
  aiRead: (body) => request('/api/ai/read', { method: 'POST', body }), // { img, lang, schema } → { text, items, limit }
  aiPhoto: (img) => request('/api/ai/photo', { method: 'POST', body: { img } }), // photo principale → { cat, type, brand, model, conf }
  aiCat: (text) => request('/api/ai/cat', { method: 'POST', body: { text } }), // titre/description → { cat, sub | deal, kind }
  aiParse: (body) => request('/api/ai/parse', { method: 'POST', body }), // { text, multi, schema } → { items, left, limit }
  adminUpdateProspect: (id, body) => request('/api/admin/prospects/' + id, { method: 'PUT', body }), // { status } ou { contacted: true } ou { nowa } ou { name, phone, item }
  adminDeleteProspect: (id) => request('/api/admin/prospects/' + id, { method: 'DELETE' }),
  adminVerifyProspect: (id) => request('/api/admin/prospects/' + id + '/verify', { method: 'POST' }),
  adminProspectPublish: (id, ad) => request('/api/admin/prospects/' + id + '/publish', { method: 'POST', body: { ad } }), // → { ad, prospect }
  // Agent marketing (brouillons, jamais publiés automatiquement)
  adminMarketing: () => request('/api/admin/marketing'), // → { stats, drafts, ads }
  adminMarketingGenerate: (ads, note) => request('/api/admin/marketing/generate', { method: 'POST', body: { ads, note } }), // → { drafts }
  adminMarketingUpdate: (id, body) => request('/api/admin/marketing/' + id, { method: 'PUT', body }), // { body?, status? } → { draft }
  adminMarketingDelete: (id) => request('/api/admin/marketing/' + id, { method: 'DELETE' }),
};

// Adresse complète d'une photo (/api/media/ID → https://bi3li.net/api/media/ID)
export function mediaUrl(u) {
  if (!u) return null;
  return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : API_URL + (u.startsWith('/') ? u : '/' + u); // http(s), file:, content:, data: tels quels
}

// Anciennes ouguiyas en milliers, plus facile à lire : 60 000 → « 60 mil » (ألف)
// Montant en anciennes ouguiyas, en mots : 2 300 000 → « 2 millions et 300 mille » (ar : « مليونان و300 ألف »)
export function oldAmount(x, lang) {
  // Seuls les chiffres sont isolés (sens de lecture), pas le texte arabe : sinon « 13 ملايين » s'affiche à l'envers
  const num = (v) => '⁦' + v + '⁩';
  if (!(x >= 1000)) return num(Math.round(x));
  const ar = lang === 'ar';
  const T = Math.round(x / 1000); // en milliers
  const m = Math.floor(T / 1000); // millions
  const k = T % 1000; // milliers restants
  const mil = ar
    ? (m === 1 ? 'مليون' : m === 2 ? 'مليونان' : num(m) + ' ملايين')
    : (m === 1 ? '1 million' : num(m) + ' millions');
  const th = ar ? num(k) + ' ألف' : num(k) + ' mille';
  if (!m) return th;
  if (!k) return mil;
  return mil + (ar ? ' و' : ' et ') + th;
}

// Prix comme sur le site : nouvelles ouguiyas (MRU) ou anciennes ouguiyas
export function priceText(a, lang) {
  // Prix masqué ou non renseigné : on invite à contacter le vendeur
  if (a.hidep || !(a.price > 0)) return lang === 'ar' ? 'راسل البائع لمعرفة السعر' : 'Contactez le vendeur pour le prix';
  // \u2066…\u2069 : le nombre garde son ordre dans une phrase arabe (sinon « 150 000 » devient « 000 150 »)
  const n = (x) => '\u2066' + Math.round(x).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + '\u2069';
  if (a.punit === 'old') return oldAmount(a.priceOld || a.price * 10, lang) + (lang === 'ar' ? ' أوقية قديمة' : ' anciennes UM');
  return n(a.price) + (lang === 'ar' ? ' أوقية جديدة' : ' MRU');
}

// Petit cache : la liste contient déjà toutes les informations de chaque annonce
// (le serveur n'a pas de route « une seule annonce »).
export const adCache = new Map();
