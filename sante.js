// Import Apple Santé : fichier « export.zip » / « export.xml », ou texte produit par un raccourci iOS.
// Une appli web ne peut pas lire HealthKit directement. Un futur module natif n'aura qu'à fournir la même
// structure que Agregat.resultat() pour être branché sur fusionner().
import { iso } from './dates.js';
import { S, putTous } from './store.js';

const TYPES = { HKQuantityTypeIdentifierStepCount: 'pas', HKQuantityTypeIdentifierActiveEnergyBurned: 'energie', HKQuantityTypeIdentifierBodyMass: 'poids', HKQuantityTypeIdentifierRestingHeartRate: 'fc', HKCategoryTypeIdentifierSleepAnalysis: 'sommeil' };
const UTILE = new RegExp('<(?:Record [^>]*type="(?:' + Object.keys(TYPES).join('|') + ')"|Workout )[^>]*>', 'g');
const SPORTS = { TraditionalStrengthTraining: 'Musculation', FunctionalStrengthTraining: 'Renforcement', Running: 'Course', Walking: 'Marche', Cycling: 'Vélo', Swimming: 'Natation', Rowing: 'Rameur', Elliptical: 'Elliptique', StairClimbing: 'Escaliers', HighIntensityIntervalTraining: 'HIIT', CoreTraining: 'Gainage', Yoga: 'Yoga', Hiking: 'Randonnée' };
const entites = s => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attr = t => { const o = {}; for (const m of t.matchAll(/([A-Za-z]+)="([^"]*)"/g)) o[m[1]] = entites(m[2]); return o; };
const quand = s => new Date(s.replace(/^(\S+) (\S+) ([+-]\d\d)(\d\d)$/, '$1T$2$3:$4'));

export class Agregat {
  constructor() { this.heures = { pas: new Map(), energie: new Map() }; this.poids = new Map(); this.fc = new Map(); this.nuits = new Map(); this.sports = []; this.reste = ''; this.lus = 0; }
  texte(t) {
    t = this.reste + t; let fin = 0;
    for (const m of t.matchAll(UTILE)) { fin = m.index + m[0].length; this.balise(m[0]); }
    const c = t.lastIndexOf('<'); this.reste = t.slice(Math.max(fin, c)).slice(-20000);
  }
  balise(b) {
    const a = attr(b), d = quand(a.startDate || ''), f = quand(a.endDate || ''); if (isNaN(d) || isNaN(f)) return; this.lus++;
    if (b.startsWith('<Workout')) { const k = (a.workoutActivityType || '').replace('HKWorkoutActivityType', ''); this.sports.push({ debut: +d, fin: +f, nom: SPORTS[k] || 'Entraînement', source: a.sourceName, kcal: a.totalEnergyBurned ? +a.totalEnergyBurned * (a.totalEnergyBurnedUnit === 'kJ' ? .239006 : 1) : null }); return; }
    const t = TYPES[a.type], v = +a.value;
    if (t === 'sommeil') { if (!/Asleep/.test(a.value)) return; const j = iso(f); (this.nuits.get(j) || this.nuits.set(j, []).get(j)).push([+d, +f]); return; }
    if (!Number.isFinite(v)) return;
    if (t === 'pas' || t === 'energie') {
      const k = iso(d) + ' ' + d.getHours(), h = this.heures[t]; if (!h.has(k)) h.set(k, {});
      const o = h.get(k); o[a.sourceName] = (o[a.sourceName] || 0) + (t === 'energie' && a.unit === 'kJ' ? v * .239006 : v);
    } else if (t === 'poids') this.poids.set(iso(d), { t: +d, v: a.unit === 'lb' ? v * .45359237 : v });
    else { const j = iso(d); (this.fc.get(j) || this.fc.set(j, []).get(j)).push(v); }
  }
  resultat() {
    const jours = {}, J = j => jours[j] ||= {};
    // iPhone et montre comptent les mêmes pas : pour chaque heure, on garde la source la plus complète, sans additionner.
    for (const t of ['pas', 'energie']) for (const [k, o] of this.heures[t]) { const j = J(k.slice(0, 10)); j[t] = (j[t] || 0) + Math.max(...Object.values(o)); }
    // Sommeil : union des intervalles, pour que deux appareils ne doublent pas la nuit.
    for (const [j, l] of this.nuits) { l.sort((a, b) => a[0] - b[0]); let s = 0, [d, f] = l[0]; for (const [x, y] of l.slice(1)) if (x <= f) f = Math.max(f, y); else { s += f - d; d = x; f = y; } J(j).sommeil = Math.round((s + f - d) / 60000); }
    for (const [j, l] of this.fc) J(j).fc = Math.round(l.reduce((a, b) => a + b) / l.length);
    for (const j in jours) for (const t of ['pas', 'energie']) if (jours[j][t] != null) jours[j][t] = Math.round(jours[j][t]);
    return { jours, poids: [...this.poids].map(([date, o]) => ({ date, poids: Math.round(o.v * 10) / 10 })), sports: sansDoublon(this.sports), lus: this.lus };
  }
}
/** Deux entraînements qui se recouvrent à plus de moitié sont le même, vu par deux appareils. */
export function sansDoublon(l) {
  const r = [];
  for (const s of [...l].sort((a, b) => (b.fin - b.debut) - (a.fin - a.debut))) {
    const dbl = r.some(x => Math.min(x.fin, s.fin) - Math.max(x.debut, s.debut) > .5 * (s.fin - s.debut));
    if (!dbl) r.push(s);
  }
  return r.sort((a, b) => a.debut - b.debut);
}

async function entreeZip(f) {
  const queue = new DataView(await f.slice(Math.max(0, f.size - 65557)).arrayBuffer()); let p = queue.byteLength - 22;
  while (p >= 0 && queue.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw Error('Archive illisible.');
  const n = queue.getUint16(p + 10, true), taille = queue.getUint32(p + 12, true), pos = queue.getUint32(p + 16, true);
  if (pos === 0xffffffff) throw Error('Archive trop volumineuse : décompresse-la et choisis export.xml.');
  const d = new DataView(await f.slice(pos, pos + taille).arrayBuffer()), td = new TextDecoder(); let o = 0;
  for (let i = 0; i < n; i++) {
    const ln = d.getUint16(o + 28, true), nom = td.decode(new Uint8Array(d.buffer, o + 46, ln));
    // « export.xml » s'appelle « exporter.xml » ou « exportación.xml » selon la langue de l'iPhone.
    if (/(^|\/)export[^/]*\.xml$/i.test(nom) && !/cda/i.test(nom)) {
      const loc = d.getUint32(o + 42, true), t = new DataView(await f.slice(loc, loc + 30).arrayBuffer());
      let deb = loc + 30 + t.getUint16(26, true) + t.getUint16(28, true), lg = d.getUint32(o + 20, true);
      const flux = f.slice(deb, deb + lg).stream();
      return d.getUint16(o + 10, true) === 8 ? flux.pipeThrough(new DecompressionStream('deflate-raw')) : flux;
    }
    o += 46 + ln + d.getUint16(o + 30, true) + d.getUint16(o + 32, true);
  }
  throw Error("Aucun export Apple Santé dans cette archive.");
}
export async function lireFichier(f, progres) {
  const zip = new Uint8Array(await f.slice(0, 2).arrayBuffer())[0] === 0x50, flux = zip ? await entreeZip(f) : f.stream();
  const r = flux.pipeThrough(new TextDecoderStream()).getReader(), a = new Agregat(); let n = 0;
  for (; ;) { const { done, value } = await r.read(); if (done) break; a.texte(value); if (++n % 200 === 0) { progres?.(a.lus); await new Promise(x => setTimeout(x)); } }
  if (!a.lus) throw Error('Aucune donnée de santé reconnue dans ce fichier.');
  return a.resultat();
}

/** Texte d'un raccourci : « date=2027-01-01 pas=8423 poids=79,4 sommeil=432 fc=58 energie=520 ». Une ligne par jour. */
export function lireTexte(txt) {
  const jours = {}, poids = [];
  for (const l of String(txt).split(/\n+/)) {
    const o = {}; for (const m of l.matchAll(/(date|pas|poids|sommeil|fc|energie)\s*[=:]\s*(\d{4}-\d\d-\d\d|\d[\d\s\u00a0\u202f]*(?:[.,]\d+)?)/gi)) o[m[1].toLowerCase()] = m[2].trim();
    const date = /^\d{4}-\d\d-\d\d$/.test(o.date || '') ? o.date : iso(Date.now()); delete o.date;
    for (const k in o) o[k] = Number(o[k].replace(/\s/g, '').replace(',', '.'));
    if (o.poids) { poids.push({ date, poids: Math.round(o.poids * 10) / 10 }); delete o.poids; }
    for (const k in o) if (Number.isFinite(o[k])) (jours[date] ||= {})[k] = Math.round(o[k]);
  }
  if (!Object.keys(jours).length && !poids.length) throw Error('Aucune donnée reconnue.');
  return { jours, poids, sports: [] };
}

/** Ne remplace jamais une valeur saisie à la main. */
export async function fusionner(r) {
  const J = [], M = [], X = [];
  for (const [id, v] of Object.entries(r.jours)) {
    const o = S.jours.get(id) || { id }, src = { ...o.src }; let ch = false; const n = { ...o };
    for (const k in v) if (o[k] == null || src[k] === 'sante') { if (o[k] !== v[k]) ch = true; n[k] = v[k]; src[k] = 'sante'; }
    if (ch) J.push({ ...n, src });
  }
  const manuel = new Set([...S.mesures.values()].filter(m => m.source !== 'sante').map(m => m.date));
  for (const p of r.poids) if (!manuel.has(p.date) && S.mesures.get('sante-' + p.date)?.poids !== p.poids) M.push({ id: 'sante-' + p.date, ...p, source: 'sante' });
  for (const s of r.sports) { const id = 'sante-' + s.debut; if (!S.externes.has(id)) X.push({ id, ...s, date: iso(s.debut) }); }
  await putTous('jours', J); await putTous('mesures', M); await putTous('externes', X);
  return { jours: J.length, poids: M.length, sports: X.length };
}
