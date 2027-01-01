// Règles de l'application qui s'appuient sur les données enregistrées.
import { S, put, putTous, memo, uid, kv } from './store.js';
import EXOS from './data/exercices.js';
import PROGRAMMES from './data/programmes.js';
import { indexer, records, cle, reperes, CHRONO } from './calc.js';
import { auj, jourSem, lundi } from './dates.js';

const BASE = new Map(EXOS.map(e => [e.id, e]));
export const exo = id => S.exos.get(id) || BASE.get(id);
export const tousExos = memo(['exos'], () => [...EXOS, ...S.exos.values()]);
export const nomExo = id => exo(id)?.fr || 'Exercice supprimé';
export const equip = id => S.equipements.get(id);
export const nomEq = id => { const e = equip(id); return e ? `${e.marque} ${e.modele}`.trim() : ''; };
export const nomComplet = e => nomExo(e.ex) + (e.eq && equip(e.eq) ? ` (${nomEq(e.eq)})` : '');

export const index = memo(['seances'], () => indexer(S.seances.values()));
export const lesRecords = memo(['seances'], () => records(index()));
export const finies = memo(['seances'], () => [...S.seances.values()].filter(s => s.fin).sort((a, b) => b.debut - a.debut));
export const enCours = () => [...S.seances.values()].find(s => !s.fin);
export const poidsListe = memo(['mesures'], () => [...S.mesures.values()].filter(m => m.poids).sort((a, b) => a.date < b.date ? -1 : 1));
export const poidsActuel = () => poidsListe().at(-1)?.poids ?? null;
export const poidsAu = d => poidsListe().filter(m => m.date <= d).at(-1)?.poids ?? null;
export const objectifs = () => S.kv.objectifs || reperes(S.kv.profil || { poids: 70, taille: 170, age: 30 });
export const jour = d => S.jours.get(d) || {};
/** Valeur saisie à la main : elle prime ensuite sur les imports. */
export const noter = (d, v) => { const o = S.jours.get(d) || { id: d }; put('jours', { ...o, ...v, src: { ...o.src, ...Object.fromEntries(Object.keys(v).map(k => [k, 'manuel'])) } }); };

/* ---------- Reprise ---------- */
export const reprise = () => S.kv.reprise || { actif: false, zones: [], exos: [], consignes: '', plafond: 100 };
/** Motif d'exclusion d'un exercice, ou null. */
export function exclu(id) {
  const r = reprise(); if (!r.actif) return null;
  if (r.exos.includes(id)) return 'désactivé par toi';
  const z = exo(id)?.art.filter(a => r.zones.includes(a)) || [];
  return z.length && !(r.autorises || []).includes(id) ? 'sollicite : ' + z.map(a => ({ genou: 'genou', hanche: 'hanche', cheville: 'cheville', lombaires: 'bas du dos', epaule: 'épaule', coude: 'coude', poignet: 'poignet' })[a]).join(', ') : null;
}

/* ---------- Programmes ---------- */
export function installer(seedId, actif) {
  const p = PROGRAMMES.find(x => x.id === seedId), vus = new Map(), M = [], jours = {};
  for (const [j, s] of Object.entries(p.jours)) {
    if (!vus.has(s)) { const id = uid() + j; vus.set(s, id); M.push({ id, nom: s.nom, exos: s.exos.map(e => ({ uid: uid(), ...e, eq: null, uni: !!exo(e.ex).uni })) }); }
    jours[j] = vus.get(s);
  }
  putTous('modeles', M); const r = put('programmes', { nom: p.nom, type: p.type, desc: p.desc, seed: p.id, jours });
  if (actif) kv('programme', r.id); return r;
}
export const programme = () => S.programmes.get(S.kv.programme);
export const prevu = d => S.modeles.get(programme()?.jours[jourSem(d)]);
export const seancesSemaine = d => { const l = lundi(d); return finies().filter(s => lundi(s.date) === l); };

/* ---------- Séance ---------- */
export function eqDefaut(ex) {
  for (const s of finies().slice(0, 60)) for (const e of s.exos) if (e.ex === ex && e.eq && equip(e.eq)) return e.eq;
  const l = [...S.equipements.values()].filter(e => e.ex === ex); return l.length === 1 ? l[0].id : null;
}
export const dernier = (e, sauf) => (index().get(cle(e)) || []).filter(h => h.seance !== sauf).at(-1);
export const serieVide = (e, t = {}) => ({ uid: uid(), type: 'T', charge: null, reps: null, rir: null, fait: false, ...(e.uni ? { repsD: null } : {}), ...t });
/** Exercice prêt à faire : séries préremplies avec la dernière performance sur la même machine. */
export function creerExo(ex, o = {}) {
  const d = exo(ex), eq = o.eq && equip(o.eq) ? o.eq : eqDefaut(ex), mode = o.mode || (o.eq === undefined || eq ? equip(eq)?.mode : null) || d.mode;
  const e = { uid: uid(), ex, eq, mode, uni: o.uni ?? !!d.uni, corpsEntier: d.corpsEntier, ss: o.ss || null, repos: o.repos || S.kv.repos || 90, note: '', cible: o.min ? { min: o.min, max: o.max } : null, series: [] };
  const h = dernier(e), n = o.series || (h ? h.series.length : 3), k = reprise().actif ? (reprise().plafond || 100) / 100 : 1, sec = mode === 'duree', car = mode === 'cardio';
  const cap = c => c == null || k === 1 || mode === 'assist' ? c : Math.floor(c * k / .5) * .5;
  const copie = s => ({ uid: uid(), type: s.type, charge: cap(s.charge), reps: s.reps, rir: s.rir, fait: false, ...(s.duree != null ? { duree: s.duree } : {}), ...(s.dist != null ? { dist: s.dist } : {}), ...(e.uni ? { repsD: s.repsD ?? s.reps } : {}) });
  if (h) e.series.push(...h.toutes.filter(s => s.type === 'E').map(copie));
  for (let i = 0; i < n; i++) { const s = h && (h.series[i] || h.series.at(-1)); e.series.push(s ? copie(s) : serieVide(e, CHRONO(mode) ? { duree: o.min ? o.min * (car ? 60 : 1) : sec ? 30 : 600 } : { reps: o.min || null, ...(e.uni ? { repsD: o.min || null } : {}), ...(mode === 'pdc' ? { charge: 0 } : {}) })); }
  return e;
}
export function demarrer(modele) {
  const c = enCours(); if (c) { location.hash = '#/seance/' + c.id; return; }
  const garde = (modele?.exos || []).filter(x => exo(x.ex)), ecartes = garde.filter(x => exclu(x.ex)), ss = {};
  const exos = garde.filter(x => !exclu(x.ex)).map(x => creerExo(x.ex, { ...x, eq: x.eq || undefined, ss: x.ss ? (ss[x.ss] ||= uid()) : null }));
  const s = put('seances', { nom: modele?.nom || 'Séance libre', modeleId: modele?.id || null, date: auj(), debut: Date.now(), fin: null, poids: poidsActuel(), ecartes: ecartes.map(x => x.ex), exos });
  location.hash = '#/seance/' + s.id;
}
export const donneesAssistant = () => ({ seances: finies(), jours: S.jours, journal: [...S.journal.values()], objectifs: objectifs(), defExo: exo, nomExo: nomComplet, jour: auj(), reprise: reprise() });
