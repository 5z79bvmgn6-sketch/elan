import test from 'node:test'; import A from 'node:assert/strict';
import * as C from '../calc.js'; import { Agregat, lireTexte, sansDoublon } from '../sante.js'; import { analyser, bilan } from '../assistant.js';
import { preparerImport } from '../echanges.js'; import EXOS from '../data/exercices.js'; import { lundi, jourSem, plus } from '../dates.js';
const T = (charge, reps, o = {}) => ({ type: 'T', fait: true, charge, reps, ...o });
const sea = (id, date, exos, poids) => ({ id, date, debut: +new Date(date + 'T18:00'), fin: +new Date(date + 'T19:00'), nom: 'x', poids, exos });
const ex = (ex, series, o = {}) => ({ ex, mode: 'total', series, ...o });

test('métabolisme Mifflin-St Jeor : exemple', () => A.equal(C.mifflin({ poids: 70, taille: 180, age: 30 }), 1680));
test('repères cohérents avec les macros', () => { const r = C.reperes({ poids: 70, taille: 180, age: 30 }); A.ok(r.kcal >= 1680 * 1.5); A.ok(Math.abs(C.kcalMacros({ p: r.p, g: r.g, l: r.l }) - r.kcal) < 5); });
test('calories : quantité × valeur pour 100 g, inconnu ≠ 0', () => {
  const e = { q: 150, p100: { kcal: 130, p: 2.7, g: 28, l: .3, f: null } }; A.equal(C.apports(e).kcal, 195); A.equal(C.apports(e).f, null);
  const s = C.somme([e, { q: 50, p100: { kcal: 100, p: 1, g: 1, l: 1, f: 2 } }]); A.equal(s.kcal, 245); A.equal(s.f, 1); A.equal(s.manque.f, 1);
});
test('cru et cuit', () => { const t = (n, e) => A.equal(C.etatAliment(n), e, n); t('Riz blanc, cuit, non salé', 'cuit'); t('Riz blanc, cru', 'cru'); t('Poulet, filet, sans peau, cuit', 'cuit'); t('Pâtes sèches, crues', 'cru'); t('Yaourt nature', null); t('Carotte, crue', 'cru'); t('Lentille verte, sèche', 'cru'); t('Poulet, filet sans peau grillé/poêlé', 'cuit'); t('Saucisson sec', null); t('Oeuf, cru ou cuit', null); });
test('volume selon la façon de compter', () => {
  const v = (e, p) => C.volumeExo(e, p);
  A.equal(v(ex('a', [T(50, 10), T(55, 8), T(55, 8)])), 1380);
  A.equal(v(ex('a', [T(40, 10)], { mode: 'cote' })), 800);
  A.equal(v(ex('a', [T(40, 10, { repsD: 8 })], { mode: 'cote', uni: true })), 720);
  A.equal(v(ex('a', [T(20, 10)], { mode: 'halteres' })), 400);
  A.equal(v(ex('a', [T(30, 10)], { mode: 'assist' }), 80), 500);
  A.equal(v(ex('a', [T(30, 10)], { mode: 'assist' })), 0);
  A.equal(v(ex('a', [T(10, 5)], { mode: 'pdc', corpsEntier: true }), 80), 450);
  A.equal(v(ex('a', [T(0, 15)], { mode: 'pdc' }), 80), 0);
  A.equal(v(ex('a', [T(50, 10, { type: 'E' }), T(50, 10, { fait: false })])), 0);
});
test('assistance : moins d’aide = mieux, même sans poids connu', () => { const e = { mode: 'assist' }; for (const p of [80, null]) A.ok(C.score(T(20, 8), e, p) > C.score(T(30, 8), e, p)); });
test('1RM estimé borné', () => { A.equal(C.e1rm(100, 1), 100); A.equal(Math.round(C.e1rm(100, 10)), 133); A.equal(C.e1rm(100, 15), null); });
test('machines différentes jamais comparées', () => {
  const ix = C.indexer([sea('1', '2027-01-01', [ex('a', [T(50, 10)], { eq: 'x' })]), sea('2', '2027-01-03', [ex('a', [T(90, 10)], { eq: 'y' })])]); A.equal(ix.size, 2); A.equal(C.records(ix).length, 0);
});
test('records et stagnation', () => {
  const l = [50, 55, 55, 52, 55].map((c, i) => sea('' + i, plus('2027-01-01', i * 3), [ex('a', [T(c, 8)])])); const ix = C.indexer(l);
  A.equal(C.records(ix).length, 1); A.equal(C.stagne([...ix.values()][0]), true); A.equal(C.stagne([...C.indexer(l.slice(0, 3)).values()][0]), false);
});
test('superset : repos après le tour complet', () => {
  const s = { exos: [{ ss: 'A', series: [T(1, 1), { fait: false }] }, { ss: 'A', series: [{ fait: false }, { fait: false }] }, { series: [{ fait: false }] }] };
  A.deepEqual(C.apresSerie(s, 0), { repos: false, exo: 1 }); s.exos[1].series[0].fait = true; A.deepEqual(C.apresSerie(s, 1), { repos: true, exo: 0 }); A.equal(C.apresSerie(s, 2).repos, true);
});
test('CSV aller-retour et injection de formule', () => {
  const c = C.ecrireCsv([{ a: 'x;"y"\nz', b: 1.5 }, { a: '=1+1', b: null }], ['a', 'b']); const r = C.lireCsv(c); A.equal(r[0].a, 'x;"y"\nz'); A.equal(r[0].b, '1,5'); A.equal(r[1].a, "'=1+1");
});
test('semaines', () => { A.equal(lundi('2027-01-01'), '2026-12-28'); A.equal(jourSem('2027-01-03'), 7); A.equal(plus('2027-03-28', 1), '2027-03-29'); });

const rec = (t, src, d, f, v, u = 'count') => `<Record type="${t}" sourceName="${src}" unit="${u}" startDate="${d}" endDate="${f}" value="${v}"/>\n`;
const ST = 'HKQuantityTypeIdentifierStepCount', SL = 'HKCategoryTypeIdentifierSleepAnalysis';
process.env.TZ = 'Europe/Paris';
test('Apple Santé : pas iPhone + montre non additionnés, nuit unique, morceaux coupés', () => {
  const x = '<HealthData>' + rec(ST, 'iPhone', '2027-01-01 10:00:00 +0100', '2027-01-01 10:10:00 +0100', 900) + rec(ST, 'Watch', '2027-01-01 10:01:00 +0100', '2027-01-01 10:12:00 +0100', 1000) + rec(ST, 'iPhone', '2027-01-01 14:00:00 +0100', '2027-01-01 14:10:00 +0100', 500)
    + rec(SL, 'Watch', '2026-12-31 23:00:00 +0100', '2027-01-01 03:00:00 +0100', 'HKCategoryValueSleepAnalysisAsleepCore') + rec(SL, 'App', '2026-12-31 23:30:00 +0100', '2027-01-01 06:00:00 +0100', 'HKCategoryValueSleepAnalysisAsleepUnspecified') + rec(SL, 'Watch', '2026-12-31 22:00:00 +0100', '2027-01-01 07:00:00 +0100', 'HKCategoryValueSleepAnalysisInBed')
    + rec('HKQuantityTypeIdentifierBodyMass', 'Balance', '2027-01-01 08:00:00 +0100', '2027-01-01 08:00:00 +0100', 79.44, 'kg') + '<Workout workoutActivityType="HKWorkoutActivityTypeRunning" sourceName="W" startDate="2027-01-01 10:00:00 +0100" endDate="2027-01-01 10:30:00 +0100"></Workout>';
  const a = new Agregat(); for (let i = 0; i < x.length; i += 37) a.texte(x.slice(i, i + 37)); const r = a.resultat();
  A.equal(r.jours['2027-01-01'].pas, 1500); A.equal(r.jours['2027-01-01'].sommeil, 420); A.equal(r.poids[0].poids, 79.4); A.equal(r.sports[0].nom, 'Course'); A.equal(a.lus, 8);
});
test('entraînements en double', () => A.equal(sansDoublon([{ debut: 0, fin: 60 }, { debut: 2, fin: 58 }, { debut: 100, fin: 130 }]).length, 2));
test('texte du raccourci', () => { const r = lireTexte('date=2027-01-01 pas=8 423 poids=79,4 sommeil=432'); A.deepEqual(r.jours, { '2027-01-01': { pas: 8423, sommeil: 432 } }); A.equal(r.poids[0].poids, 79.4); A.throws(() => lireTexte('bonjour')); });

const def = id => EXOS.find(e => e.id === id), base = { jours: new Map(), journal: [], defExo: def, nomExo: e => def(e.ex).en, jour: '2027-01-10' };
test('assistant : muet sans données', () => A.deepEqual(analyser({ ...base, seances: [] }), []));
test('assistant : progression et sommeil', () => {
  const jours = new Map(); for (let i = 0; i < 14; i++) jours.set(plus('2027-01-10', -i), { sommeil: i < 7 ? 380 : 450 });
  const m = analyser({ ...base, jours, seances: [sea('1', '2027-01-05', [ex('chest-press', [T(50, 10)])]), sea('2', '2027-01-09', [ex('chest-press', [T(55, 10)])])] });
  A.match(m[0].titre, /amélioré.*Chest Press/); A.ok(m.some(x => /sommeil a diminué/.test(x.titre)));
  const b = bilan({ ...base, jours, seances: [sea('2', '2027-01-09', [ex('chest-press', [T(55, 10)])])] }, '2027-01-04'); A.equal(b.n, 1); A.equal(b.volume, 550); A.equal(b.kcal, null);
});
test('import Hevy : dates, échauffement, RPE, exercice inconnu, réimport identique', () => {
  const c = '"title","start_time","end_time","exercise_title","set_index","set_type","weight_kg","reps","rpe"\n"Push","12 Jan 2026, 18:03","12 Jan 2026, 19:10","Chest Press (Machine)",0,"warmup",20,10,\n"Push","12 Jan 2026, 18:03","12 Jan 2026, 19:10","Chest Press (Machine)",1,"normal",50,10,8\n"Push","12 Jan 2026, 18:03","12 Jan 2026, 19:10","Zercher Truc",0,"normal",30,8,';
  const p = preparerImport(c, EXOS), s = p.seances[0]; A.equal(p.seances.length, 1); A.equal(s.date, '2026-01-12'); A.equal(s.exos[0].ex, 'chest-press'); A.equal(s.exos[0].series[0].type, 'E'); A.equal(s.exos[0].series[1].rir, 2); A.equal(p.exos.length, 1); A.equal(preparerImport(c, EXOS).seances[0].id, s.id);
});

test('table CIQUAL : cru ↔ cuit, recherche', async () => {
  const { readFile } = await import('node:fs/promises'); globalThis.localStorage ||= { getItem() { }, setItem() { } }; globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(await readFile(new URL('../' + u, import.meta.url))) });
  const m = await import('../aliments.js'), l = await m.ciqual(); A.ok(l.length > 3000);
  const t = n => l.find(a => a.nom === n), j = (x, y) => A.equal(m.jumeau(l, t(x))?.nom, y, x);
  j('Riz blanc, cru', 'Riz blanc, cuit, sans sel ajouté'); j('Riz blanc, cuit, sans sel ajouté', 'Riz blanc, cru'); j('Pâtes sèches, standard, crues', 'Pâtes sèches, standard, cuites, sans sel ajouté'); j('Poulet, filet sans peau cru', 'Poulet, filet sans peau grillé/poêlé'); j('Lentille verte, sèche', "Lentille verte, bouillie/cuite à l'eau");
  A.match(m.chercher(l, 'pâtes', 3)[0].nom, /^Pâtes/); A.equal(t('Riz blanc, cru').p100.f, 1.53);
});
