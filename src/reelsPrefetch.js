// Préchargement de la première page des reels : demandée une fois l'accueil affiché,
// gardée en mémoire et utilisée à l'ouverture de l'onglet Reels (une seule fois, pour l'onglet « Pour toi »).
import { useEffect } from 'react';
import { api } from './api';
import { useAuth } from './auth';

const MAX_AGE = 60 * 1000; // au-delà d'une minute, on refait la demande
let cache = null; // { userId, at, promise }

export function prefetchReels(userId) {
  if (!userId) return;
  if (cache && cache.userId === userId && Date.now() - cache.at < MAX_AGE) return;
  cache = {
    userId,
    at: Date.now(),
    promise: api.reels().then((d) => d.reels || []).catch(() => null),
  };
}

// Renvoie la liste préchargée (ou null) et la retire du cache : elle ne sert qu'une fois
export function takePrefetchedReels(userId) {
  if (!cache || cache.userId !== userId || Date.now() - cache.at >= MAX_AGE) { cache = null; return null; }
  const p = cache.promise;
  cache = null;
  return p;
}

// Composant sans affichage, monté dans la racine : lance le préchargement 1,5 s après l'arrivée sur l'accueil
export function ReelsWarmup() {
  const { user, ready } = useAuth();
  const userId = user && user.id;
  useEffect(() => {
    if (!ready || !userId) return undefined;
    const t = setTimeout(() => prefetchReels(userId), 1500);
    return () => clearTimeout(t);
  }, [ready, userId]);
  return null;
}
