// Calculs purs, sans stockage ni affichage : tout est testé dans tests/calc.test.js.
import { plus, lundi, iso } from './dates.js';

/* ---------- Énergie et nutrition ---------- */
export const mifflin = ({ sexe = 'h', poids, taille, age }) =>
  Math.round(10 * poids + 6.25 * taille - 5 * age + (sexe === 'f' ? -161 : 5));

export const MACROS = ['kcal', 'p', 'g', 'l', 'f'];
/** Apports d'une entrée du journal. Une valeur absente de la base reste null, jamais 0. */
export function apports(e) {
  const r = {};
  for (const k of MACROS) r[k] = e.p100[k] == null ? null : e.p100[k] * e.q / 100;
  return r;
}
export function somme(entrees) {
  const t = { kcal: 0, p: 0, g: 0, l: 0, f: 0, manque: {} };
  for (const e of entrees) {
    const a = apports(e);
    for (const k of MACROS) if (a[k] == null) t.manque[k] = (t.manque[k] || 0) + 1; else t[k] += a[k];
  }
  return t;
}
export const kcalMacros = ({ p = 0, g = 0, l = 0, f = 0 }) => 4 * (p || 0) + 4 * (g || 0) + 9 * (l || 0) + 2 * (f || 0);
/** Repères de départ, à l'entretien : aucune restriction n'est imposée. */
export function reperes(pr) {
  const bmr = mifflin(pr), kcal = Math.round(bmr * 1.6 / 50) * 50;
  const p = Math.round(pr.poids * 1.8), l = Math.round(pr.poids);
  return { kcal, p, l, g: Math.round((kcal - 4 * p - 9 * l) / 4), f: 30, eau: 2000, pas: pr.pas || 10000, sommeil: 480, seances: pr.seances || 5 };
}

/* ---------- Cru / cuit ---------- */
export function etatAliment(nom) {
  const k = ' ' + norm(nom) + ' ';
  // Les légumes secs se pèsent « secs » avant cuisson : CIQUAL écrit alors « sec » au lieu de « cru ».
  const cru = / (cru|crue|crus|crues) /.test(k) || /^ (lentille|pois|haricot|feve|flageolet|soja)s? .*(sec|seche|secs|seches) /.test(k);
  const cuit = / (cuit|cuite|cuits|cuites|bouilli|bouillie|roti|rotie|grille|grillee|poele|poelee|poche|dur|saute|sautee|braise|braisee|frit|frite|frits|frites|vapeur) /.test(k) && !/ ble dur .*cru/.test(k);
  return cru === cuit ? null : cru ? 'cru' : 'cuit';
}
export const racine = nom => norm(nom.split(',')[0]);
export const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------- Séries ---------- */
// mode : total | cote (disques par côté) | halteres (poids d'un haltère) | assist | pdc | duree | cardio
export const CHRONO = m => m === 'duree' || m === 'cardio';
/** Charge réellement déplacée par répétition (un seul membre si unilatéral). null si inconnue. */
export function chargeEffective(s, mode, uni, poids) {
  const c = s.charge;
  if (CHRONO(mode)) return null;
  if (mode === 'assist') return poids != null && c != null ? Math.max(0, poids - c) : null;
  if (mode === 'pdc') return poids != null ? poids + (c || 0) : c || null;
  if (c == null) return null;
  return (mode === 'cote' || mode === 'halteres') && !uni ? 2 * c : c;
}
export const repsTotales = (s, uni) => uni ? (s.reps || 0) + (s.repsD ?? s.reps ?? 0) : s.reps || 0;
/** Volume = charge × répétitions, sommé par série. Le poids du corps n'est compté que si l'exercice le déplace en entier (tractions, dips). */
export function volumeSerie(s, e, poids) {
  if (!s.fait || s.type === 'E' || CHRONO(e.mode)) return 0;
  const c = e.mode === 'pdc' && !e.corpsEntier ? (s.charge || 0) : chargeEffective(s, e.mode, e.uni, poids);
  return c ? c * repsTotales(s, e.uni) : 0;
}
export const volumeExo = (e, poids) => e.series.reduce((t, s) => t + volumeSerie(s, e, poids), 0);
export const volumeSeance = s => s.exos.reduce((t, e) => t + volumeExo(e, s.poids), 0);
export const seriesTravail = e => e.series.filter(s => s.fait && s.type !== 'E');

/** Estimation d'Epley, limitée aux séries de 12 répétitions ou moins (au-delà, trop imprécise). */
export function e1rm(charge, reps) {
  if (!(charge > 0) || !(reps > 0) || reps > 12) return null;
  return reps === 1 ? charge : charge * (1 + reps / 30);
}
/** Une même clé = même exercice, même machine, même façon de compter : seules ces performances se comparent. */
export const cle = e => [e.ex, e.eq || '', e.mode, e.uni ? 'u' : ''].join('|');

/** Score d'une série : ne sert qu'à comparer entre elles des séries de même clé. */
export function score(s, e, poids) {
  if (e.mode === 'duree') return (s.duree || 0) * (1 + (s.charge || 0) / 100);
  if (e.mode === 'cardio') return s.dist || (s.duree || 0) / 60;
  const r = e.uni ? Math.min(s.reps || 0, s.repsD ?? s.reps ?? 0) : s.reps || 0;
  if (!r) return 0;
  // Sans poids du corps connu, une assistance plus faible reste meilleure : échelle négative.
  if (e.mode === 'assist' && poids == null) return s.charge == null ? 0 : 1000 - s.charge + r / 30;
  const c = chargeEffective(s, e.mode, e.uni, poids);
  return c ? c * (1 + Math.min(r, 30) / 30) : r / 30;
}
export function meilleure(e, poids) {
  let b = null, m = -1;
  for (const s of seriesTravail(e)) { const x = score(s, e, poids); if (x > m) { m = x; b = s; } }
  return b && { serie: b, score: m };
}
/** Historique par clé, du plus ancien au plus récent. */
export function indexer(seances) {
  const ix = new Map();
  for (const s of [...seances].filter(s => s.fin).sort((a, b) => a.debut - b.debut)) for (const e of s.exos) {
    const b = meilleure(e, s.poids); if (!b) continue;
    const k = cle(e);
    if (!ix.has(k)) ix.set(k, []);
    const liste = ix.get(k), t = seriesTravail(e);
    const prec = liste[liste.length - 1];
    if (prec && prec.seance === s.id) { if (b.score > prec.score) Object.assign(prec, { best: b.serie, score: b.score }); prec.volume += volumeExo(e, s.poids); prec.series.push(...t); continue; }
    liste.push({ seance: s.id, date: s.date, debut: s.debut, best: b.serie, score: b.score, volume: volumeExo(e, s.poids), series: [...t], toutes: e.series.filter(x => x.fait), exo: e, poids: s.poids,
      chargeMax: Math.max(...t.map(x => x.charge ?? 0)), repsMax: Math.max(...t.map(x => x.reps || 0)) });
  }
  return ix;
}
/** Records : chaque entrée qui dépasse toutes les précédentes de la même clé (la première séance n'est pas un record). */
export function records(ix) {
  const r = [];
  for (const [k, l] of ix) { let m = -Infinity; l.forEach((h, i) => { if (h.score > m + 1e-6) { if (i) r.push({ ...h, cle: k, avant: l[i - 1] }); m = h.score; } }); }
  return r.sort((a, b) => b.debut - a.debut);
}
/** Stagnation : au moins 4 séances, et les 3 dernières ne dépassent pas le meilleur résultat antérieur. */
export function stagne(l) {
  if (l.length < 4) return false;
  const avant = Math.max(...l.slice(0, -3).map(h => h.score));
  return l.slice(-3).every(h => h.score <= avant * 1.001);
}

/* ---------- Muscles ---------- */
/** Séries par muscle : 1 pour un muscle principal, 0,5 pour un secondaire (convention de comptage affichée). */
export function parMuscle(seances, defExo) {
  const m = {};
  const ajout = (k, n, v, jour) => { const x = m[k] ||= { series: 0, volume: 0, jours: new Set() }; x.series += n; x.volume += v; if (n >= 1) x.jours.add(jour); };
  for (const s of seances) for (const e of s.exos) {
    const d = defExo(e.ex), t = seriesTravail(e); if (!d || !t.length || e.mode === 'cardio') continue;
    const v = volumeExo(e, s.poids);
    for (const k of d.mus) ajout(k, t.length, v / d.mus.length, s.date);
    for (const k of d.sec || []) ajout(k, t.length * .5, 0, s.date);
  }
  return m;
}

/* ---------- Séance en cours ---------- */
/** Série suivante à faire après validation : alterne dans un superset avant d'accorder le repos. */
export function apresSerie(seance, iExo) {
  const e = seance.exos[iExo];
  if (!e.ss) return { repos: true, exo: iExo };
  const groupe = seance.exos.map((x, i) => ({ x, i })).filter(o => o.x.ss === e.ss);
  const faits = o => o.x.series.filter(s => s.fait).length, n = faits({ x: e });
  const retard = groupe.find(o => faits(o) < n && o.x.series.some(s => !s.fait));
  if (retard) return { repos: false, exo: retard.i };
  const prochain = groupe.find(o => o.x.series.some(s => !s.fait));
  return { repos: true, exo: prochain ? prochain.i : iExo };
}
export const dureeSeance = s => Math.round(((s.fin || Date.now()) - s.debut) / 60000);

/* ---------- Agrégats ---------- */
export const moyenne = l => { l = l.filter(x => x != null && !Number.isNaN(x)); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; };
export function parSemaine(items, date, val) {
  const m = new Map();
  for (const i of items) { const k = lundi(date(i)); m.set(k, (m.get(k) || 0) + val(i)); }
  return m;
}
export function grille(debut, fin) { const r = []; for (let l = lundi(debut); l <= fin; l = plus(l, 7)) r.push(l); return r; }

/* ---------- CSV ---------- */
export function lireCsv(txt) {
  txt = txt.replace(/^\ufeff/, '');
  const tete = txt.split('\n', 1)[0], sep = (tete.match(/;/g) || []).length > (tete.match(/,/g) || []).length ? ';' : tete.includes('\t') ? '\t' : ',';
  const L = []; let c = '', l = [], q = false;
  for (let i = 0; i < txt.length; i++) {
    const x = txt[i];
    if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"') q = true;
    else if (x === sep) { l.push(c); c = ''; }
    else if (x === '\n') { l.push(c.replace(/\r$/, '')); if (l.some(v => v !== '')) L.push(l); l = []; c = ''; }
    else c += x;
  }
  l.push(c.replace(/\r$/, '')); if (l.some(v => v !== '')) L.push(l);
  const [h, ...r] = L;
  return h ? r.map(v => Object.fromEntries(h.map((k, i) => [k.trim(), v[i] ?? '']))) : [];
}
/** Séparateur ; et virgule décimale : s'ouvre directement dans Numbers et Excel en français. */
export function ecrireCsv(lignes, cols) {
  const f = v => { if (v == null) return ''; if (typeof v === 'number') return String(Math.round(v * 100) / 100).replace('.', ',');
    v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '\ufeff' + [cols.join(';'), ...lignes.map(l => cols.map(c => f(l[c])).join(';'))].join('\r\n');
}
export const nombre = v => { if (v == null || v === '') return null; const n = Number(String(v).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
export const jourDe = iso;
