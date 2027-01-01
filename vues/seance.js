// Séance en direct : tout se fait au pouce, chaque geste est enregistré aussitôt.
import { html, useState, useEffect, useRef, Icone, Entete, ouvrirFeuille, fermer, toutFermer, toast, confirmer, haptique, bip, eveilSon, nb, aller, Choix, Inter, Champ } from '../ui.js';
import { S, put, del, uid } from '../store.js';
import { exo, nomExo, nomEq, equip, creerExo, serieVide, dernier, exclu, lesRecords, prevu } from '../metier.js';
import { apresSerie, volumeSeance, volumeExo, seriesTravail, dureeSeance, CHRONO, nombre, cle } from '../calc.js';
import { decrire } from '../assistant.js';
import { MODES } from '../data/exercices.js';
import { mmss, long, relatif } from '../dates.js';
import { ListeExos } from './exercices.js';

const DUREES = [30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
const maj = (id, fn) => { const s = structuredClone(S.seances.get(id)); if (!s) return; fn(s); put('seances', s); return s; };

/** Colonnes selon le type d'exercice : [champ, titre, décimales] */
export function colonnes(e) {
  if (e.mode === 'cardio') return [['duree', 'Minutes'], ['dist', 'Km']];
  if (e.mode === 'duree') return [['charge', 'Lest kg'], ['duree', 'Secondes'], ['rir', 'RIR']];
  const c = { total: 'Charge', cote: 'Par côté', halteres: 'Haltère', assist: 'Aide', pdc: 'Lest' }[e.mode];
  return [['charge', c + ' kg'], ...(e.uni ? [['reps', 'Gauche'], ['repsD', 'Droite']] : [['reps', 'Rép.']]), ['rir', 'RIR']];
}
const lire = (s, c, e) => c === 'duree' && e.mode === 'cardio' ? (s.duree == null ? null : Math.round(s.duree / 6) / 10) : s[c];
const ecrire = (s, c, e, v) => { s[c] = c === 'duree' && e.mode === 'cardio' ? (v == null ? null : Math.round(v * 60)) : v; };
const complete = (s, e) => e.mode === 'cardio' ? s.duree > 0 || s.dist > 0 : e.mode === 'duree' ? s.duree > 0 : s.reps > 0 && (!e.uni || s.repsD > 0) && (e.mode === 'pdc' || s.charge != null);

export function Seance({ id }) {
  const s = S.seances.get(id), [ouvert, setOuvert] = useState(null), [sel, setSel] = useState(null);
  const premier = s?.exos.find(e => e.series.some(x => !x.fait))?.uid, actif = ouvert === null ? premier : ouvert;
  useEffect(() => { // écran allumé pendant la séance
    if (!s || s.fin) return; let v; const d = () => document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').then(x => v = x).catch(() => { });
    d(); document.addEventListener('visibilitychange', d); return () => { document.removeEventListener('visibilitychange', d); v?.release?.(); };
  }, [id, s?.fin]);
  useEffect(() => { sel && document.querySelector('.serie .actif')?.closest('.serie').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }, [sel?.s]);
  if (!s) return html`<main class="page"><${Entete} titre="Séance introuvable" retour="#/entrainement" /></main>`;
  const live = !s.fin, M = fn => maj(id, fn), faits = s.exos.reduce((t, e) => t + seriesTravail(e).length, 0), total = s.exos.reduce((t, e) => t + e.series.filter(x => x.type !== 'E').length, 0);

  const valider = (ei, si) => {
    const e = s.exos[ei], x = e.series[si];
    if (x.fait) { M(s => { s.exos[ei].series[si].fait = false; }); return; }
    if (!complete(x, e)) { setSel({ e: e.uid, s: x.uid, c: colonnes(e).find(([c]) => x[c] == null && c !== 'rir')?.[0] || colonnes(e)[0][0] }); return; }
    if (live) eveilSon(); haptique();
    const n = M(s => { const x = s.exos[ei].series[si]; x.fait = true; x.t = Date.now();
      const suite = apresSerie(s, ei); if (!s.fin) s.minuteur = suite.repos && s.exos.some(e => e.series.some(y => !y.fait)) && x.type !== 'E' ? { fin: Date.now() + s.exos[ei].repos * 1000, duree: s.exos[ei].repos } : suite.repos ? s.minuteur : null;
      // La charge faite devient la proposition des séries suivantes encore vides.
      for (const y of s.exos[ei].series.slice(si + 1)) if (!y.fait && y.type === x.type) for (const c of ['charge', 'reps', 'repsD']) if (y[c] == null && x[c] != null) y[c] = x[c];
    });
    setSel(null);
    const suite = apresSerie(n, ei); if (suite.exo !== ei) setOuvert(n.exos[suite.exo].uid); else if (live && n.exos[ei].series.every(y => y.fait)) setOuvert(null);
  };
  const terminer = () => {
    if (!faits && !s.exos.some(e => e.series.some(x => x.fait))) return confirmer('Aucune série validée', "Cette séance est vide. Tu peux la supprimer ou continuer.", 'Supprimer la séance', () => { del('seances', id); aller('#/entrainement'); });
    const reste = total - faits;
    ouvrirFeuille('Terminer la séance', () => { const s = S.seances.get(id), [note, setNote] = useState(s?.note || ''); if (!s) return null; return html`<p>${faits} séries en ${dureeSeance(s)} min, ${nb(volumeSeance(s))} kg de volume.${reste > 0 ? ` ${reste} série${reste > 1 ? 's' : ''} non validée${reste > 1 ? 's' : ''} ne ser${reste > 1 ? 'ont' : 'a'} pas enregistrée${reste > 1 ? 's' : ''}.` : ''}</p><${Champ} t="Note (facultatif)" v=${note} f=${setNote} /><button class="bouton bleu plein" onClick=${() => {
      M(s => { s.note = note; s.fin = Date.now(); s.minuteur = null; s.exos.forEach(e => e.series = e.series.filter(x => x.fait)); s.exos = s.exos.filter(e => e.series.length); }); toutFermer(); haptique(30); aller('#/bilan-seance/' + id); }}>Enregistrer la séance</button>`; });
  };
  const ajouter = () => ouvrirFeuille('Ajouter un exercice', () => html`<${ListeExos} choix=${ex => { const e = creerExo(ex); M(s => { s.exos.push(e); }); setOuvert(e.uid); fermer(); }} />`);
  const selE = sel && s.exos.find(e => e.uid === sel.e), selS = selE?.series.find(x => x.uid === sel.s);
  return html`<main class="page" style=${sel ? 'padding-bottom:420px' : ''}>
    <${Entete} titre=${s.nom} sous=${live ? html`<${Duree} s=${s} /> · ${faits} / ${total} séries` : `${long(s.date)} · ${s.dureeInconnue ? 'durée inconnue' : dureeSeance(s) + ' min'}`} retour="#/entrainement"><button class="rond" aria-label="Options de la séance" onClick=${() => optionsSeance(id)}><${Icone} n="points" /></button></${Entete}>
    ${live && s.ecartes?.length > 0 && html`<div class="note orange"><b>Mode reprise</b><span>${s.ecartes.map(nomExo).join(', ')} : écarté${s.ecartes.length > 1 ? 's' : ''} selon tes restrictions.</span></div>`}
    ${s.exos.map((e, ei) => html`<${CarteExo} key=${e.uid} e=${e} s=${s} ouvert=${!live || actif === e.uid} live=${live} sel=${sel} bascule=${() => setOuvert(actif === e.uid ? '' : e.uid)} choisir=${(x, c) => setSel({ e: e.uid, s: x.uid, c })} valider=${si => valider(ei, si)} M=${fn => M(s => fn(s.exos[ei], s))} options=${() => optionsExo(id, e.uid, setOuvert)} />`)}
    ${!s.exos.length && html`<div class="carte"><p>Choisis ton premier exercice. Tes dernières charges seront proposées si tu l'as déjà fait.</p></div>`}
    <button class="bouton plein" onClick=${ajouter}><${Icone} n="plus" />Ajouter un exercice</button>
    ${live ? html`<button class="bouton bleu plein" onClick=${terminer}>Terminer la séance</button>` : html`<p class="doux petit centre">Les changements sont enregistrés au fur et à mesure.</p>`}
  </main>
  <div class="bas"><div>${live && s.minuteur && html`<${Repos} s=${s} M=${M} />`}${selS && html`<${Pave} key=${sel.s + sel.c} e=${selE} x=${selS} c=${sel.c} M=${fn => M(s => fn(s.exos.find(e => e.uid === sel.e).series.find(x => x.uid === sel.s)))} aller=${c => setSel({ ...sel, c })} fermer=${() => setSel(null)} valider=${() => valider(s.exos.indexOf(selE), selE.series.indexOf(selS))} />`}</div></div>`;
}

const Duree = ({ s }) => { const [, f] = useState(0); useEffect(() => { const t = setInterval(() => f(x => x + 1), 20000); return () => clearInterval(t); }, []); return html`${dureeSeance(s)} min`; };

function CarteExo({ e, s, ouvert, live, sel, bascule, choisir, valider, M, options }) {
  const cols = colonnes(e), h = dernier(e, s.id), t = e.series.filter(x => x.type !== 'E'), ok = t.filter(x => x.fait).length, g = cols.length === 4 ? 'g5' : cols.length === 2 ? 'g3' : ''; let n = 0;
  const lettres = [...new Set(s.exos.filter(x => x.ss).map(x => x.ss))];
  return html`<section class=${'exo' + (e.ss ? ' ss' : '')}>
    <button class="tete" aria-expanded=${ouvert} onClick=${live ? bascule : undefined}><span class="e" style="flex:1;min-width:0"><h3>${nomExo(e.ex)}</h3><span class="doux petit">${e.eq && equip(e.eq) ? nomEq(e.eq) : MODES[e.mode][0]}${e.uni ? ' · un côté à la fois' : ''}${e.ss ? ` · superset ${String.fromCharCode(65 + lettres.indexOf(e.ss))}` : ''}</span></span><span class=${'puce num' + (ok && ok === t.length ? ' vert' : '')}>${ok}/${t.length}</span></button>
    ${ouvert && html`<div class="corps">
      <div class="ligne petit doux" style="padding:0 4px"><span class="e">${h ? html`Dernière fois, ${relatif(h.date)} : <b style="color:var(--texte)">${h.series.slice(0, 4).map(x => decrire(x, e)).join(' ; ')}</b>` : "Première fois ici : tes charges seront proposées la prochaine fois."}${e.cible ? html`<br />Cible : ${e.cible.min} à ${e.cible.max} ${e.mode === 'cardio' ? 'min' : e.mode === 'duree' ? 's' : 'répétitions'}` : ''}</span><button class="rond" aria-label=${'Options : ' + nomExo(e.ex)} onClick=${options}><${Icone} n="points" /></button></div>
      <div class="series"><div class=${'tserie ' + g} aria-hidden="true"><span></span>${cols.map(c => html`<span>${c[1]}</span>`)}<span></span></div>
      ${e.series.map((x, si) => { const no = x.type === 'E' ? 'É' : ++n; return html`<div key=${x.uid} class=${`serie ${g} ${x.fait ? 'fait' : ''}`}><button class=${'no ' + x.type} aria-label=${`Série ${no}, options`} onClick=${() => menuSerie(M, x, e)}>${no}</button>${cols.map(([c, nom]) => { const v = lire(x, c, e); return html`<button class=${(v == null ? 'vide ' : '') + (sel?.s === x.uid && sel.c === c ? 'actif' : '')} aria-label=${`${nom}, série ${no} : ${v ?? 'vide'}`} onClick=${() => choisir(x, c)}>${v == null ? '–' : nb(v, 2)}</button>`; })}<button class="ok" aria-label=${x.fait ? `Annuler la série ${no}` : `Valider la série ${no}`} aria-pressed=${x.fait} onClick=${() => valider(si)}><${Icone} n="ok" /></button></div>`; })}</div>
      <div class="ligne"><button class="bouton court" style="flex:1" onClick=${() => M(e => { const d = e.series.at(-1); e.series.push(d ? { ...d, uid: uid(), type: d.type, fait: false, t: undefined } : serieVide(e)); })}><${Icone} n="plus" />Série</button><button class="bouton court" style="flex:1" onClick=${() => M(e => { const d = e.series.find(x => x.type !== 'E'), i = e.series.filter(x => x.type === 'E').length; e.series.splice(i, 0, serieVide(e, { type: 'E', charge: d?.charge && e.mode !== 'assist' ? Math.round(d.charge * (i ? .7 : .5) / 2.5) * 2.5 : d?.charge ?? null, reps: d?.reps ?? null, ...(d?.duree ? { duree: d.duree } : {}) })); })}>+ Échauffement</button></div>
      ${e.note && html`<p class="petit doux" style="padding:0 4px">${e.note}</p>`}</div>`}</section>`;
}
function menuSerie(M, x, e) {
  const sur = fn => () => { M(fn); fermer(); }, i = e => e.series.findIndex(y => y.uid === x.uid);
  ouvrirFeuille('Série', () => html`<button class="bouton plein" onClick=${sur(e => { const y = e.series[i(e)]; y.type = y.type === 'E' ? 'T' : 'E'; })}>${x.type === 'E' ? 'Passer en série de travail' : "Passer en échauffement"}</button><button class="bouton plein" onClick=${sur(e => { e.series.splice(i(e) + 1, 0, { ...e.series[i(e)], uid: uid(), fait: false }); })}><${Icone} n="copie" />Dupliquer</button><button class="bouton plein danger" onClick=${() => { const k = i(e); M(e => { e.series.splice(i(e), 1); }); fermer(); toast('Série supprimée', 'Annuler', () => M(e => { e.series.splice(k, 0, x); })); }}><${Icone} n="poubelle" />Supprimer</button><p class="doux petit">L'échauffement n'entre ni dans le volume, ni dans les records.</p>`);
}

/* Pavé numérique : pas de clavier iOS, pas de saut d'écran. */
function Pave({ e, x, c, M, aller, fermer, valider }) {
  const cols = colonnes(e), v = lire(x, c, e), [txt, setTxt] = useState(null), pas = c === 'charge' ? (exo(e.ex)?.pas || 2.5) : c === 'duree' ? (e.mode === 'cardio' ? 1 : 5) : c === 'dist' ? .5 : 1;
  const met = n => M(y => ecrire(y, c, e, n == null ? null : Math.max(0, Math.round(n * 100) / 100)));
  const ajuste = d => { setTxt(null); met((v || 0) + d); haptique(6); };
  const tape = k => { let t = txt ?? ''; t = k === '<' ? (txt == null ? '' : t.slice(0, -1)) : k === ',' ? (t.includes(',') ? t : (t || '0') + ',') : (t + k).slice(0, 6); setTxt(t); met(nombre(t.replace(/,$/, ''))); };
  const i = cols.findIndex(k => k[0] === c), suiv = cols[i + 1], grands = c === 'charge' ? [-pas * 2, -pas, pas, pas * 2] : [-pas * 5, -pas, pas, pas * 5];
  return html`<div class="pave" role="group" aria-label=${'Saisie : ' + cols[i][1]}><div class="ligne"><span class="e doux petit">${cols[i][1]}</span><b class="num" style="font-size:24px">${txt ?? (v == null ? '–' : nb(v, 2))}</b><button class="rond" style="background:none;height:40px" aria-label="Fermer le pavé" onClick=${fermer}><${Icone} n="descend" /></button></div>
    <div class="pas">${grands.map(d => html`<button onClick=${() => ajuste(d)}>${d > 0 ? '+' : '−'}${nb(Math.abs(d), 2)}</button>`)}</div>
    <div class="touches">${['1', '2', '3', '<', '4', '5', '6', ',', '7', '8', '9', '0'].map(k => html`<button aria-label=${k === '<' ? 'Effacer' : k} disabled=${k === ',' && !['charge', 'dist', 'duree'].includes(c)} onClick=${() => tape(k)}>${k === '<' ? html`<${Icone} n="efface" />` : k}</button>`)}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">${suiv ? html`<button onClick=${() => aller(suiv[0])} style="font-size:16px">${suiv[1].replace(' kg', '')} ›</button>` : html`<button onClick=${() => aller(cols[0][0])} style="font-size:16px">‹ ${cols[0][1].replace(' kg', '')}</button>`}<button class="bleu" onClick=${x.fait ? fermer : valider}>${x.fait ? 'OK' : 'Valider la série'}</button></div></div>`;
}

function Repos({ s, M }) {
  const [, f] = useState(0), sonne = useRef(false), m = s.minuteur, r = (m.fin - Date.now()) / 1000;
  useEffect(() => { const t = setInterval(() => f(x => x + 1), 250); return () => clearInterval(t); }, []);
  useEffect(() => { sonne.current = m.fin < Date.now(); }, [m.fin]);
  useEffect(() => { if (r <= 0 && !sonne.current) { sonne.current = true; if (S.kv.son !== false && r > -5) bip(); haptique([120, 60, 120]); } });
  const plus = d => M(s => { s.minuteur = { fin: Math.max(Date.now(), s.minuteur.fin) + d * 1000, duree: s.minuteur.duree + d }; });
  return html`<div class="repos" role="timer" aria-label="Temps de repos"><span class="fil" style=${`width:${Math.max(0, Math.min(100, r / m.duree * 100))}%`}></span><b class="num">${r > 0 ? mmss(r) : 'Prêt'}</b><span class="e petit doux" style="flex:1">${r > 0 ? 'Repos' : `depuis ${mmss(-r)}`}</span><button class="bouton court" aria-label="Retirer 15 secondes" onClick=${() => plus(-15)}>−15</button><button class="bouton court" aria-label="Ajouter 15 secondes" onClick=${() => plus(15)}>+15</button><button class="rond" aria-label="Arrêter le repos" onClick=${() => M(s => { s.minuteur = null; })}><${Icone} n="croix" /></button></div>`;
}

function optionsExo(id, eu, setOuvert) {
  const M = fn => maj(id, s => fn(s.exos.find(e => e.uid === eu), s));
  ouvrirFeuille(nomExo(S.seances.get(id).exos.find(e => e.uid === eu).ex), () => {
    const s = S.seances.get(id), i = s.exos.findIndex(e => e.uid === eu), e = s.exos[i]; if (!e) return null;
    const eqs = [...S.equipements.values()].filter(q => q.ex === e.ex), q = equip(e.eq);
    // Changer de machine ou de comptage recharge les propositions des séries non faites.
    const refaire = o => M(x => { const n = creerExo(x.ex, { eq: x.eq, mode: x.mode, uni: x.uni, ...o, repos: x.repos, ss: x.ss, series: x.series.filter(y => y.type !== 'E').length || 3, ...(x.cible || {}) }); Object.assign(x, { eq: 'eq' in o ? o.eq : x.eq, mode: n.mode, uni: n.uni, series: x.series.some(y => y.fait) ? x.series.map(y => n.uni ? { ...y, repsD: y.repsD ?? y.reps } : y) : n.series }); });
    const deplace = d => M((x, s) => { const j = i + d; if (j < 0 || j >= s.exos.length) return; s.exos.splice(i, 1); s.exos.splice(j, 0, x); });
    return html`
      ${q && Object.values(q.reglages || {}).some(Boolean) && html`<div class="note bleu"><b>Tes réglages</b><span>${Object.entries(q.reglages).filter(x => x[1]).map(([k, v]) => `${k} : ${v}`).join(' · ')}</span></div>`}
      <${Choix} t="Machine" v=${e.eq || ''} f=${v => refaire({ eq: v || null, mode: v ? equip(v).mode : exo(e.ex).mode })} o=${[['', 'Non précisée'], ...eqs.map(x => [x.id, `${x.marque} ${x.modele}`])]} />
      <a class="petit" href=${'#/exo/' + e.ex} onClick=${toutFermer}>Ajouter une machine ou voir la fiche</a>
      ${!CHRONO(e.mode) && html`<${Choix} t="Façon de compter la charge" v=${e.mode} f=${v => refaire({ mode: v })} o=${Object.entries(MODES).filter(([k]) => !CHRONO(k)).map(([k, v]) => [k, v[0]])} /><p class="doux petit">${MODES[e.mode][1]}</p><${Inter} t="Un côté à la fois" v=${e.uni} f=${v => refaire({ uni: v })} />`}
      <${Choix} t="Repos après chaque série" v=${String(e.repos)} f=${v => M(x => { x.repos = +v; })} o=${[...new Set([...DUREES, e.repos])].sort((a, b) => a - b).map(d => [String(d), mmss(d)])} />
      ${i < s.exos.length - 1 && html`<${Inter} t=${'Superset avec : ' + nomExo(s.exos[i + 1].ex)} v=${e.ss && e.ss === s.exos[i + 1].ss} f=${v => M((x, s) => { const y = s.exos[i + 1]; if (v) x.ss = y.ss = x.ss || y.ss || uid(); else { const g = x.ss; y.ss = null; if (s.exos.filter(z => z.ss === g).length < 2) s.exos.forEach(z => { if (z.ss === g) z.ss = null; }); } })} />`}
      <${Champ} t="Note" v=${e.note} f=${v => M(x => { x.note = v; })} />
      <div class="grille2"><button class="bouton" disabled=${!i} onClick=${() => deplace(-1)}><${Icone} n="monte" />Monter</button><button class="bouton" disabled=${i === s.exos.length - 1} onClick=${() => deplace(1)}><${Icone} n="descend" />Descendre</button></div>
      <button class="bouton plein" onClick=${() => { fermer(); ouvrirFeuille("Changer d'exercice", () => html`<${ListeExos} groupe=${exo(e.ex)?.groupe} choix=${ex => { const n = creerExo(ex, { series: e.series.filter(x => x.type !== 'E').length, repos: e.repos }); M((x, s) => { const k = s.exos.indexOf(x), faits = x.series.filter(y => y.fait); if (faits.length) { x.series = faits; s.exos.splice(k + 1, 0, n); } else s.exos[k] = n; }); setOuvert(n.uid); fermer(); }} />`); }}>Changer d'exercice</button>
      <button class="bouton plein danger" onClick=${() => { const avant = s.exos; maj(id, s => { s.exos.splice(i, 1); }); fermer(); toast('Exercice retiré', 'Annuler', () => maj(id, s => { s.exos = avant; })); }}><${Icone} n="poubelle" />Retirer de la séance</button>`;
  });
}
function optionsSeance(id) {
  ouvrirFeuille('Séance', () => { const s = S.seances.get(id); if (!s) return null; const d = new Date(s.debut), loc = new Date(s.debut - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    return html`<${Champ} t="Nom" v=${s.nom} f=${v => maj(id, s => { s.nom = v; })} /><${Champ} t="Note" v=${s.note} f=${v => maj(id, s => { s.note = v; })} />
    ${s.fin && html`<div class="grille2"><${Champ} t="Début" type="datetime-local" v=${loc} f=${v => { const t = +new Date(v); if (t) maj(id, s => { s.fin += t - s.debut; s.debut = t; s.date = v.slice(0, 10); }); }} /><${Champ} t="Durée" unite="min" type="nombre" v=${dureeSeance(s)} f=${v => { const n = nombre(v); if (n > 0) maj(id, s => { s.fin = s.debut + n * 6e4; delete s.dureeInconnue; }); }} /></div>`}
    <button class="bouton plein" onClick=${() => { put('modeles', { nom: s.nom, exos: s.exos.map(e => ({ uid: uid(), ex: e.ex, eq: e.eq, uni: e.uni, ss: e.ss, repos: e.repos, series: e.series.filter(x => x.type !== 'E').length || 3, min: e.cible?.min || 8, max: e.cible?.max || 12 })) }); fermer(); toast('Séance type enregistrée'); }}>Enregistrer comme séance type</button>
    <button class="bouton plein danger" onClick=${() => confirmer('Supprimer la séance ?', `« ${s.nom} » et ses séries seront retirées de ton historique.`, 'Supprimer', () => { toutFermer(); const annuler = del('seances', id); aller('#/entrainement'); toast('Séance supprimée', 'Annuler', annuler); })}><${Icone} n="poubelle" />Supprimer la séance</button>`; });
}

export function BilanSeance({ id }) {
  const s = S.seances.get(id); if (!s) return html`<main class="page"><${Entete} titre="Séance introuvable" retour="#/" /></main>`;
  const rec = lesRecords().filter(r => r.seance === id);
  return html`<main class="page"><section class="affiche"><div><p class="sous">Séance enregistrée</p><h1>${s.nom}</h1></div><div class="ligne" style="gap:24px"><div><div class="chiffre num">${dureeSeance(s)}</div><span class="sous">minutes</span></div><div><div class="chiffre num">${s.exos.reduce((t, e) => t + seriesTravail(e).length, 0)}</div><span class="sous">séries</span></div><div><div class="chiffre num">${nb(volumeSeance(s))}</div><span class="sous">kg de volume</span></div></div></section>
    ${rec.length > 0 && html`<section class="carte"><h2>${rec.length > 1 ? rec.length + ' records' : 'Un record'}</h2><div class="liste">${rec.map(r => html`<div><span class="e"><b>${nomExo(r.exo.ex)}</b><br /><span class="doux petit">Avant : ${decrire(r.avant.best, r.exo)}</span></span><span class="puce vert">${decrire(r.best, r.exo)}</span></div>`)}</div></section>`}
    <section class="carte"><h2>Détail</h2><div class="liste">${s.exos.map(e => html`<div><span class="e"><b>${nomExo(e.ex)}</b><br /><span class="doux petit">${seriesTravail(e).map(x => decrire(x, e)).join(' ; ')}</span></span>${volumeExo(e, s.poids) > 0 && html`<span class="num doux petit">${nb(volumeExo(e, s.poids))} kg</span>`}</div>`)}</div></section>
    <a class="bouton bleu plein" href="#/">Retour à l'accueil</a><a class="bouton plein" href=${'#/seance/' + id}>Corriger la séance</a></main>`;
}
