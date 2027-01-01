// Export CSV et import d'historique sportif (format Élan, Hevy ou Strong).
import { S, uid, putTous } from './store.js';
import { lireCsv, ecrireCsv, norm, nombre, chargeEffective, volumeSerie, apports } from './calc.js';
import { iso } from './dates.js';

export const SEANCES = ['date', 'debut', 'fin', 'seance', 'exercice', 'machine', 'mode', 'unilateral', 'superset', 'serie', 'type', 'charge_kg', 'repetitions', 'repetitions_droite', 'rir', 'duree_s', 'distance_km', 'volume_kg', 'note'];
export function csvSeances(nomExo, nomEq) {
  const L = [], h = t => t ? new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  for (const s of [...S.seances.values()].filter(s => s.fin).sort((a, b) => a.debut - b.debut)) for (const e of s.exos) e.series.forEach((x, i) => x.fait && L.push({
    date: s.date, debut: h(s.debut), fin: h(s.fin), seance: s.nom, exercice: nomExo(e.ex), machine: nomEq(e.eq), mode: e.mode, unilateral: e.uni ? 'oui' : '', superset: e.ss || '', serie: i + 1, type: x.type === 'E' ? 'echauffement' : 'travail',
    charge_kg: x.charge, repetitions: x.reps, repetitions_droite: e.uni ? x.repsD ?? x.reps : null, rir: x.rir, duree_s: x.duree, distance_km: x.dist, volume_kg: volumeSerie(x, e, s.poids) || null, note: e.note || '' }));
  return ecrireCsv(L, SEANCES);
}
export const csvNutrition = () => ecrireCsv([...S.journal.values()].sort((a, b) => a.date < b.date ? -1 : 1).map(e => { const a = apports(e); return { date: e.date, repas: { pdj: 'petit-déjeuner', dej: 'déjeuner', din: 'dîner', col: 'collations' }[e.repas], aliment: e.nom, quantite_g: e.q, etat_pesee: e.etat || '', kcal: a.kcal, proteines_g: a.p, glucides_g: a.g, lipides_g: a.l, fibres_g: a.f, source: e.src, estimation: e.estim ? 'oui' : '' }; }), ['date', 'repas', 'aliment', 'quantite_g', 'etat_pesee', 'kcal', 'proteines_g', 'glucides_g', 'lipides_g', 'fibres_g', 'source', 'estimation']);
export function csvJours() {
  const p = new Map([...S.mesures.values()].map(m => [m.date, m.poids])), d = [...new Set([...S.jours.keys(), ...p.keys()])].sort();
  return ecrireCsv(d.map(j => { const o = S.jours.get(j) || {}; return { date: j, poids_kg: p.get(j), pas: o.pas, sommeil_min: o.sommeil, qualite_sommeil: o.qualite, fatigue: o.fatigue, energie: o.energie10, courbatures: o.courbatures, stress: o.stress, recuperation: o.recup, douleurs: (o.douleurs || []).map(x => x.nom).join(', '), repos: o.repos ? 'oui' : '', eau_ml: o.eau, fc_repos: o.fc, energie_active_kcal_estimee: o.energie }; }),
    ['date', 'poids_kg', 'pas', 'sommeil_min', 'qualite_sommeil', 'fatigue', 'energie', 'courbatures', 'stress', 'recuperation', 'douleurs', 'repos', 'eau_ml', 'fc_repos', 'energie_active_kcal_estimee']);
}

const ALIAS = { date: ['date', 'start_time'], fin: ['end_time'], seance: ['seance', 'title', 'workout name'], ex: ['exercice', 'exercise_title', 'exercise name'], charge: ['charge_kg', 'weight_kg', 'weight', 'charge'], livres: ['weight_lbs'], reps: ['repetitions', 'reps'], repsD: ['repetitions_droite'], rir: ['rir'], rpe: ['rpe'], type: ['type', 'set_type'], duree: ['duree_s', 'duration_seconds', 'seconds'], dist: ['distance_km'], uni: ['unilateral'], mode: ['mode'], ordre: ['set order'], note: ['note', 'exercise_notes', 'notes'], heure: ['debut'], heureFin: ['fin'], machine: ['machine'], ss: ['superset'] };
const MOIS = { janv: 0, jan: 0, fevr: 1, fev: 1, feb: 1, mars: 2, mar: 2, avr: 3, apr: 3, mai: 4, may: 4, juin: 5, jun: 5, juil: 6, jul: 6, aout: 7, aug: 7, sept: 8, sep: 8, oct: 9, nov: 10, dec: 11 };
function lireDate(t, h) {
  t = String(t).trim(); let m = t.match(/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d))?/), d;
  if (m) d = new Date(+m[1], m[2] - 1, +m[3], +(m[4] ?? 12), +(m[5] ?? 0));
  else if ((m = t.match(/^(\d\d?)\/(\d\d?)\/(\d{4})(?:\D+(\d\d?):(\d\d))?/))) d = new Date(+m[3], m[2] - 1, +m[1], +(m[4] ?? 12), +(m[5] ?? 0));
  else if ((m = t.match(/^(\d\d?) (\S+?)\.? (\d{4}),? (\d\d?):(\d\d)/))) { const k = norm(m[2]); d = new Date(+m[3], MOIS[k] ?? MOIS[k.slice(0, 3)] ?? NaN, +m[1], +m[4], +m[5]); }
  if (d && h && /^\d\d?:\d\d/.test(h)) { const [a, b] = h.split(':'); d.setHours(+a, +b); }
  return d && !isNaN(d) ? d : null;
}
/** Une séance déjà présente : même jour, début à la minute près (le CSV n'a pas les secondes), même nom. */
const signature = s => [s.date, Math.floor(s.debut / 6e4), norm(s.nom)].join('|');
/** Prépare l'import sans rien enregistrer : l'utilisateur voit le résumé avant de confirmer. */
export function preparerImport(txt, exos, equipements = []) {
  const L = lireCsv(txt); if (!L.length) throw Error('Fichier vide.');
  const col = {}, K = Object.keys(L[0]); for (const k in ALIAS) col[k] = K.find(c => ALIAS[k].includes(c.toLowerCase()));
  if (!col.date || !col.ex) throw Error("Colonnes « date » et « exercice » introuvables. Formats lus : Élan, Hevy, Strong.");
  const par = new Map(exos.flatMap(e => [[norm(e.fr), e], [norm(e.en), e]])), cherche = n => par.get(norm(n)) || par.get(norm(n.replace(/\(.*?\)/g, '')));
  const eqs = new Map(equipements.map(e => [norm(e.marque + ' ' + e.modele), e.id])), neufs = new Map(), G = new Map(); let ignorees = 0;
  for (const l of L) {
    const g = k => col[k] ? String(l[col[k]] ?? '').trim() : '', d = lireDate(g('date'), g('heure')), nom = g('ex');
    if (!d || !nom || /rest timer/i.test(g('ordre'))) { ignorees++; continue; }
    const id = 'imp-' + iso(d) + '-' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '-' + norm(g('seance')).replace(/ /g, '-');
    if (!G.has(id)) { const f = lireDate(g('fin')) || (g('heureFin') ? lireDate(g('date'), g('heureFin')) : null); G.set(id, { id, debut: +d, fin: f && f > d ? +f : +d + 36e5, dureeInconnue: !(f && f > d), date: iso(d), nom: g('seance') || 'Séance importée', importee: true, exos: [] }); }
    const s = G.get(id); let ex = cherche(nom);
    const charge = nombre(g('charge')) ?? (nombre(g('livres')) != null ? Math.round(nombre(g('livres')) * .45359237 * 10) / 10 : null), reps = nombre(g('reps')), duree = nombre(g('duree')), dist = nombre(g('dist'));
    const modeCsv = ['total', 'cote', 'halteres', 'assist', 'pdc', 'duree', 'cardio'].includes(g('mode')) ? g('mode') : null;
    if (!ex) { const k = norm(nom); if (!neufs.has(k)) neufs.set(k, { id: 'perso-' + k.replace(/ /g, '-'), fr: nom, en: '', groupe: 'Importés', mus: [], sec: [], res: '', mode: modeCsv || (reps ? (charge != null ? 'total' : 'pdc') : dist ? 'cardio' : 'duree'), art: [], tech: [], pas: 2.5, perso: true }); ex = neufs.get(k); }
    const uni = /oui|true/i.test(g('uni')), eq = eqs.get(norm(g('machine'))) || null, mode = modeCsv || ex.mode;
    let e = s.exos.at(-1); if (!e || e.ex !== ex.id || e.eq !== eq || !!e.uni !== uni) s.exos.push(e = { uid: uid(), ex: ex.id, eq, mode, uni, corpsEntier: ex.corpsEntier, ss: g('ss') || null, repos: 90, note: g('note'), series: [] });
    const rpe = nombre(g('rpe'));
    e.series.push({ uid: uid(), type: /warm|echauf/i.test(g('type') + g('ordre')) || g('ordre') === 'W' ? 'E' : 'T', charge, reps, ...(uni ? { repsD: nombre(g('repsD')) ?? reps } : {}), rir: nombre(g('rir')) ?? (rpe ? Math.max(0, 10 - rpe) : null), duree, dist, fait: true });
  }
  if (!G.size) throw Error('Aucune série lisible dans ce fichier.');
  const la = new Set([...S.seances.values()].filter(s => s.fin).map(signature)), N = [...G.values()].filter(s => !la.has(signature(s))), deja = G.size - N.length;
  if (!N.length) throw Error(deja > 1 ? `Ces ${deja} séances sont déjà dans Élan.` : 'Cette séance est déjà dans Élan.');
  const utiles = new Set(N.flatMap(s => s.exos.map(e => e.ex)));
  return { seances: N, deja, exos: [...neufs.values()].filter(e => utiles.has(e.id)), ignorees, series: N.reduce((t, s) => t + s.exos.reduce((a, e) => a + e.series.length, 0), 0) };
}
export async function importer(p) { await putTous('exos', p.exos); await putTous('seances', p.seances); }

/** Partage iOS (Fichiers, iCloud Drive, AirDrop) ou téléchargement. */
export async function remettre(nom, contenu, type) {
  const f = new File([contenu], nom, { type });
  if (/iP(hone|ad|od)/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return 'partage'; } catch (e) { if (e.name === 'AbortError') return 'annule'; } }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: nom }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); return 'telecharge';
}
