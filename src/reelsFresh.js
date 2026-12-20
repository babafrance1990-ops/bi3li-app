// Signal entre la publication et l'onglet Reels : la liste se recharge à l'ouverture de l'onglet
let stale = false;
export function markStale() { stale = true; }
export function takeStale() { const v = stale; stale = false; return v; }
