// Assistant : uniquement des règles appliquées aux données enregistrées, sur l'appareil. Aucun texte n'est généré sans donnée à l'appui.
import { cle, indexer, records, stagne, parMuscle, moyenne, volumeSeance, seriesTravail, dureeSeance } from './calc.js';
import { MUSCLES } from './data/exercices.js';
import { plus, lundi, court, hmin } from './dates.js';

const nb = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('fr-FR');
export const decrire = (s, e) => e.mode === 'duree' ? `${s.duree || 0} s` : e.mode === 'cardio' ? `${nb((s.duree || 0) / 60, 0)} min${s.dist ? ` · ${nb(s.dist, 2)} km` : ''}`
  : `${e.mode === 'assist' ? 'aide ' : e.mode === 'pdc' ? (s.charge ? '+' : '') : ''}${e.mode === 'pdc' && !s.charge ? 'poids du corps' : nb(s.charge ?? 0, 2) + ' kg'}${e.mode === 'cote' ? '/côté' : ''} × ${s.reps || 0}${e.uni && s.repsD != null && s.repsD !== s.reps ? `/${s.repsD}` : ''}`;

/** @param d {seances, jours, journal, objectifs, defExo, nomExo, jour, reprise, programme} */
export function analyser(d) {
  const m = [], { jour } = d, finies = d.seances.filter(s => s.fin), ix = indexer(finies);
  const J = j => d.jours.get(j) || {}, suite = (n, dec = 0) => Array.from({ length: n }, (_, i) => J(plus(jour, -i - dec)));
  const dit = (ton, titre, detail, lien) => m.push({ ton, titre, detail, lien });

  const derniere = [...finies].sort((a, b) => b.debut - a.debut)[0];
  if (derniere) for (const e of derniere.exos) {
    const l = ix.get(cle(e)); if (!l || l.length < 2 || l.at(-1).seance !== derniere.id) continue;
    const a = l.at(-2), b = l.at(-1);
    if (b.score > a.score * 1.001) dit('vert', `Tu as amélioré ta performance : ${d.nomExo(e)}`, `${decrire(b.best, e)} le ${court(b.date)}, contre ${decrire(a.best, e)} le ${court(a.date)}.`, '#/exo/' + e.ex);
  }
  const recent = plus(jour, -21); let paliers = 0;
  for (const [, l] of ix) if (l.at(-1).date >= recent && paliers < 3 && stagne(l)) { paliers++;
    const e = l.at(-1).exo;
    dit('bleu', `Palier sur ${d.nomExo(e)}`, `Tes 3 dernières séances ne dépassent pas ton meilleur résultat d'avant. Pistes, si tu te sens en forme : une répétition de plus, un repos plus long, ou une semaine plus légère.`, '#/exo/' + e.ex);
  }
  const s1 = suite(7).map(x => x.sommeil).filter(x => x != null), s0 = suite(7, 7).map(x => x.sommeil).filter(x => x != null);
  if (s1.length >= 3 && s0.length >= 3) { const a = moyenne(s1), b = moyenne(s0); if (a < b - 20) dit('orange', 'Ton sommeil a diminué cette semaine', `${hmin(a)} en moyenne sur ${s1.length} nuits, contre ${hmin(b)} la semaine d'avant. Pense à adapter l'intensité de tes entraînements.`, '#/recup'); }
  const f = suite(3).map(x => x.fatigue).filter(Boolean);
  if (f.length >= 2 && moyenne(f) >= 4) dit('orange', 'Fatigue élevée ces derniers jours', `Tu l'as notée ${nb(moyenne(f))}/5 en moyenne sur ${f.length} jours. Une séance plus courte ou un jour de repos est une option.`, '#/recup');
  const doul = (J(jour).douleurs?.length ? J(jour) : J(plus(jour, -1))).douleurs;
  if (doul?.length) dit('orange', `Douleur signalée : ${doul.map(x => x.nom.toLowerCase()).join(', ')}`, "Je ne peux pas l'évaluer. Si elle persiste ou s'aggrave, parles-en à un professionnel de santé. Le mode reprise peut écarter les exercices concernés.", '#/reprise');
  let r = 0; while (r < 10 && finies.some(s => s.date === plus(jour, -r - 1))) r++;
  if (r >= 6) dit('orange', `${r} jours d'entraînement d'affilée`, "Aucun jour sans séance sur cette période. Prévois un jour de repos quand tu le souhaites.", '#/recup');

  const mus = parMuscle(finies.filter(s => s.date > plus(jour, -28)), d.defExo), nS = finies.filter(s => s.date > plus(jour, -28)).length;
  if (nS >= 6) {
    const n = k => mus[k]?.series || 0;
    for (const [a, b, na, nb2] of [['chest', 'upper-back', 'pectoraux', 'haut du dos'], ['quadriceps', 'hamstring', 'quadriceps', 'ischio-jambiers']]) {
      const [x, y] = [n(a), n(b)]; if (Math.max(x, y) >= 12 && Math.max(x, y) > 2 * Math.min(x, y)) dit('orange', `Écart entre ${na} et ${nb2}`, `${nb(x)} séries contre ${nb(y)} sur 28 jours. Si ce n'est pas voulu, tu peux rééquilibrer ton programme.`, '#/progression/muscles');
    }
    const ev = new Set(d.reprise?.actif ? d.reprise.zones : []), jambesEcartees = ev.has('genou') || ev.has('hanche');
    const oubli = ['chest', 'upper-back', 'deltoids', 'quadriceps', 'hamstring', 'gluteal', 'abs'].filter(k => !n(k) && !(jambesEcartees && ['quadriceps', 'hamstring', 'gluteal'].includes(k)));
    if (oubli.length) dit('bleu', 'Muscles non travaillés depuis 28 jours', oubli.map(k => MUSCLES[k]).join(', ') + '.', '#/progression/muscles');
  }
  return m;
}

export function bilan(d, debut) {
  const fin = plus(debut, 6), dans = x => x >= debut && x <= fin, finies = d.seances.filter(s => s.fin), sem = finies.filter(s => dans(s.date));
  const prec = finies.filter(s => s.date >= plus(debut, -7) && s.date < debut), vol = l => l.reduce((t, s) => t + volumeSeance(s), 0);
  const jours = Array.from({ length: 7 }, (_, i) => plus(debut, i)), J = k => jours.map(j => d.jours.get(j)?.[k]).filter(x => x != null);
  const rec = records(indexer(finies)).filter(r => dans(r.date)), mus = Object.entries(parMuscle(sem, d.defExo)).sort((a, b) => b[1].series - a[1].series);
  const parJour = {}; for (const e of d.journal) if (dans(e.date)) parJour[e.date] = (parJour[e.date] || 0) + (e.p100.kcal || 0) * e.q / 100;
  const prot = {}; for (const e of d.journal) if (dans(e.date)) prot[e.date] = (prot[e.date] || 0) + (e.p100.p || 0) * e.q / 100;
  return { debut, fin, n: sem.length, objectif: d.objectifs?.seances, minutes: sem.reduce((t, s) => t + dureeSeance(s), 0), series: sem.reduce((t, s) => t + s.exos.reduce((a, e) => a + seriesTravail(e).length, 0), 0),
    volume: vol(sem), volumeAvant: prec.length ? vol(prec) : null, records: rec, muscles: mus, sommeil: moyenne(J('sommeil')), nuits: J('sommeil').length, pas: moyenne(J('pas')), joursPas: J('pas').length,
    kcal: moyenne(Object.values(parJour)), prot: moyenne(Object.values(prot)), joursRepas: Object.keys(parJour).length, recup: moyenne(J('energie10')) };
}
export const semaineDe = lundi;
