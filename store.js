// Stockage local : IndexedDB, avec miroir localStorage de la séance en cours (survit à une fermeture brutale).
import { useState, useEffect } from './lib/preact-htm.js';

export const COLS = ['seances', 'programmes', 'modeles', 'exos', 'equipements', 'aliments', 'repas', 'journal', 'jours', 'mesures', 'externes'];
const AUTRES = ['kv', 'photos', 'tombes'];
export const S = { kv: {}, tombes: new Map(), pret: false, erreur: null };
for (const c of COLS) S[c] = new Map();

let db, tick = 0; const ecoute = new Set(), v = {};
const MIROIR = 'elan-seance';
const req = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const signale = col => { v[col] = (v[col] || 0) + 1; tick++; ecoute.forEach(f => f(tick)); };
export function useStore() { const [, f] = useState(0); useEffect(() => { ecoute.add(f); return () => ecoute.delete(f); }, []); return S; }

/** Résultat recalculé seulement quand une des collections citées change. */
export function memo(cols, fn) { let k, r; return () => { const n = cols.map(c => v[c] || 0).join() + (S.pret ? 1 : 0); if (n !== k) { k = n; r = fn(); } return r; }; }

function ecrire(col, fn) {
  return new Promise((ok, ko) => {
    const t = db.transaction(col, 'readwrite'); fn(t);
    t.oncomplete = ok; t.onerror = t.onabort = () => { S.erreur = 'Enregistrement impossible : ' + (t.error?.message || 'stockage plein'); signale('kv'); ko(t.error); };
  });
}

export async function ouvrir() {
  const r = indexedDB.open('elan', 1);
  r.onupgradeneeded = () => { for (const c of [...COLS, 'tombes']) r.result.createObjectStore(c, { keyPath: 'id' }); r.result.createObjectStore('kv'); r.result.createObjectStore('photos'); };
  db = await req(r);
  db.onversionchange = () => db.close();
  const t = db.transaction([...COLS, 'kv', 'tombes']);
  await Promise.all([
    ...COLS.map(async c => { S[c] = new Map((await req(t.objectStore(c).getAll())).map(o => [o.id, o])); }),
    (async () => { S.tombes = new Map((await req(t.objectStore('tombes').getAll())).map(o => [o.id, o])); })(),
    (async () => { const s = t.objectStore('kv'); const [k, x] = await Promise.all([req(s.getAllKeys()), req(s.getAll())]); k.forEach((n, i) => S.kv[n] = x[i]); })()
  ]);
  try { const m = JSON.parse(localStorage.getItem(MIROIR) || 'null'), b = m && S.seances.get(m.id);
    if (m && !S.tombes.has('seances/' + m.id) && (!b || (m.maj || 0) > (b.maj || 0))) { S.seances.set(m.id, m); await ecrire(['seances'], t => t.objectStore('seances').put(m)); } } catch { }
  S.pret = true; signale('kv');
  navigator.storage?.persist?.().catch(() => { });
}

export function put(col, o) {
  o = { ...o, id: o.id || uid(), maj: Date.now() };
  S[col].set(o.id, o);
  if (col === 'seances') try { o.fin ? (JSON.parse(localStorage.getItem(MIROIR) || '{}').id === o.id && localStorage.removeItem(MIROIR)) : localStorage.setItem(MIROIR, JSON.stringify(o)); } catch { }
  signale(col); ecrire([col], t => t.objectStore(col).put(o)).catch(() => { });
  return o;
}
export function putTous(col, l) {
  const maj = Date.now(); l = l.map(o => ({ ...o, id: o.id || uid(), maj }));
  l.forEach(o => S[col].set(o.id, o)); signale(col);
  return ecrire([col], t => l.forEach(o => t.objectStore(col).put(o)));
}
export function del(col, id) {
  const o = S[col].get(id); if (!o) return;
  S[col].delete(id); const tombe = { id: `${col}/${id}`, maj: Date.now() }; S.tombes.set(tombe.id, tombe);
  if (col === 'seances') try { if (JSON.parse(localStorage.getItem(MIROIR) || '{}').id === id) localStorage.removeItem(MIROIR); } catch { }
  signale(col); ecrire([col, 'tombes'], t => { t.objectStore(col).delete(id); t.objectStore('tombes').put(tombe); }).catch(() => { });
  return () => { S.tombes.delete(tombe.id); S[col].set(id, o); signale(col); ecrire([col, 'tombes'], t => { t.objectStore('tombes').delete(tombe.id); t.objectStore(col).put(o); }).catch(() => { }); };
}
export function kv(k, x) { S.kv[k] = x; signale('kv'); ecrire(['kv'], t => x === undefined ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(x, k)).catch(() => { }); }

/* Photos : hors mémoire vive, lues à la demande. */
export const photo = { lire: id => req(db.transaction('photos').objectStore('photos').get(id)), ecrire: (id, d) => ecrire(['photos'], t => t.objectStore('photos').put(d, id)), suppr: id => ecrire(['photos'], t => t.objectStore('photos').delete(id)) };

/* Sauvegarde complète. La clé d'API n'en fait jamais partie. */
export async function sauvegarde() {
  const t = db.transaction('photos').objectStore('photos'), [k, x] = await Promise.all([req(t.getAllKeys()), req(t.getAll())]);
  const { cleIA, ...reste } = S.kv;
  return { app: 'elan', version: 1, date: new Date().toISOString(), kv: reste, tombes: [...S.tombes.values()], photos: Object.fromEntries(k.map((n, i) => [n, x[i]])), ...Object.fromEntries(COLS.map(c => [c, [...S[c].values()]])) };
}
export function verifier(d) {
  if (!d || d.app !== 'elan' || typeof d.kv !== 'object') throw Error("Ce fichier n'est pas une sauvegarde Élan.");
  if (d.version > 1) throw Error("Cette sauvegarde vient d'une version plus récente d'Élan.");
  for (const c of COLS) if (d[c] && (!Array.isArray(d[c]) || d[c].some(o => !o || typeof o.id !== 'string'))) throw Error(`Sauvegarde abîmée (${c}).`);
}
/** fusion : pour chaque élément, la version la plus récente l'emporte, suppressions comprises. */
export async function restaurer(d, fusion) {
  verifier(d);
  const cleIA = S.kv.cleIA, tombes = fusion ? new Map(S.tombes) : new Map();
  for (const t of d.tombes || []) if (!tombes.has(t.id) || tombes.get(t.id).maj < t.maj) tombes.set(t.id, t);
  const neuf = {};
  for (const c of COLS) {
    const m = fusion ? new Map(S[c]) : new Map();
    for (const o of d[c] || []) if (!m.has(o.id) || (m.get(o.id).maj || 0) < (o.maj || 0)) m.set(o.id, o);
    for (const o of [...m.values()]) { const t = tombes.get(`${c}/${o.id}`); if (t) { if (t.maj >= (o.maj || 0)) m.delete(o.id); else tombes.delete(t.id); } }
    neuf[c] = m;
  }
  const nkv = fusion ? { ...d.kv, ...S.kv } : { ...d.kv, ...(cleIA ? { cleIA } : {}) };
  await ecrire([...COLS, ...AUTRES], t => {
    for (const c of COLS) { const s = t.objectStore(c); s.clear(); neuf[c].forEach(o => s.put(o)); }
    t.objectStore('tombes').clear(); tombes.forEach(o => t.objectStore('tombes').put(o));
    t.objectStore('kv').clear(); for (const k in nkv) t.objectStore('kv').put(nkv[k], k);
    if (!fusion) t.objectStore('photos').clear(); for (const k in d.photos || {}) t.objectStore('photos').put(d.photos[k], k);
  });
  localStorage.removeItem(MIROIR);
  for (const c of COLS) { S[c] = neuf[c]; v[c] = (v[c] || 0) + 1; } S.tombes = tombes; S.kv = nkv; signale('kv');
}
export async function toutEffacer() {
  await ecrire([...COLS, ...AUTRES], t => [...COLS, ...AUTRES].forEach(c => t.objectStore(c).clear()));
  localStorage.clear(); for (const c of COLS) S[c] = new Map(); S.tombes = new Map(); S.kv = {};
}
