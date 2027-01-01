// Catalogue, fiches, machines du club.
import { html, useState, useEffect, Icone, Entete, Onglets, Segment, Champ, Choix, Inter, ouvrirFeuille, fermer, toast, nb, reduire, ChoixFichier, confirmer } from '../ui.js';
import { S, put, del, photo, uid } from '../store.js';
import { exo, tousExos, nomExo, nomEq, equip, index, exclu, creerExo, enCours } from '../metier.js';
import { GROUPES, MUSCLES, MODES, ZONES } from '../data/exercices.js';
import MACHINES, { MARQUES } from '../data/machines.js';
import { norm, e1rm, chargeEffective, cle, CHRONO } from '../calc.js';
import { decrire } from '../assistant.js';
import { court, relatif } from '../dates.js';
import { Graphique } from '../graph.js';
import { Corps } from '../corps.js';

export function ListeExos({ choix, groupe }) {
  const [q, setQ] = useState(''), [g, setG] = useState(groupe || ''), [club, setClub] = useState(false), n = norm(q), siens = new Set([...S.equipements.values()].map(e => e.ex));
  const marques = {}; for (const e of S.equipements.values()) (marques[e.ex] ||= []).push(e.marque + ' ' + e.modele);
  const l = tousExos().filter(e => (!g || e.groupe === g) && (!club || siens.has(e.id)) && (!n || n.split(' ').every(m => norm(`${e.fr} ${e.en} ${e.groupe} ${(marques[e.id] || []).join(' ')}`).includes(m))));
  return html`<input class="saisie" type="search" placeholder="Rechercher un exercice" aria-label="Rechercher un exercice" value=${q} onInput=${e => setQ(e.target.value)} />
    <${Onglets} nom="Groupe musculaire" v=${g} f=${setG} o=${[['', 'Tous'], ...[...new Set([...GROUPES, ...tousExos().map(e => e.groupe)])].map(x => [x, x])]} />
    ${siens.size > 0 && html`<${Inter} t="Seulement mes machines" v=${club} f=${setClub} />`}
    <div class="liste">${l.map(e => { const x = exclu(e.id), c = html`<span class="e"><b>${e.fr}</b><br /><span class="doux petit">${e.en && e.en !== e.fr ? e.en : e.groupe}${x ? html` · <span style="color:var(--orange-t)">${x}</span>` : ''}</span></span><${Icone} n=${choix ? 'plus' : 'suite'} />`;
      return choix ? html`<button key=${e.id} onClick=${() => x ? confirmer('Exercice écarté par le mode reprise', `${e.fr} : ${x}. Ne l'ajoute que si cela respecte tes consignes médicales.`, "L'ajouter quand même", () => choix(e.id)) : choix(e.id)}>${c}</button>` : html`<a key=${e.id} href=${'#/exo/' + e.id}>${c}</a>`; })}</div>
    ${!l.length && html`<p class="doux">Aucun exercice trouvé. Tu peux créer le tien.</p>`}<button class="bouton plein" onClick=${() => creerPerso(q, choix)}><${Icone} n="plus" />Créer un exercice</button>`;
}
function creerPerso(nom, apres, base) {
  ouvrirFeuille(base ? "Modifier l'exercice" : 'Nouvel exercice', () => { const [o, setO] = useState(base || { fr: nom || '', en: '', groupe: 'Pectoraux', mode: 'total', mus: [], art: [] }), f = k => v => setO({ ...o, [k]: v }), bascule = (k, x) => setO({ ...o, [k]: o[k].includes(x) ? o[k].filter(y => y !== x) : [...o[k], x] });
    const cases = (k, d) => html`<div class="ligne enroule" style="gap:7px">${Object.entries(d).map(([i, t]) => html`<button type="button" class="bouton court" aria-pressed=${o[k].includes(i)} style=${o[k].includes(i) ? 'background:var(--bleu);color:#fff' : ''} onClick=${() => bascule(k, i)}>${t}</button>`)}</div>`;
    return html`<${Champ} t="Nom" v=${o.fr} f=${f('fr')} /><div class="grille2"><${Choix} t="Groupe" v=${o.groupe} f=${f('groupe')} o=${[...new Set([...GROUPES, o.groupe])].map(x => [x, x])} /><${Choix} t="Comptage" v=${o.mode} f=${f('mode')} o=${Object.entries(MODES).map(([k, v]) => [k, v[0]])} /></div><p class="petit doux">Muscles principaux</p>${cases('mus', MUSCLES)}<p class="petit doux">Articulations sollicitées (mode reprise)</p>${cases('art', ZONES)}
    <button class="bouton bleu plein" disabled=${!o.fr.trim()} onClick=${() => { const e = put('exos', { sec: [], tech: [], res: '', pas: 2.5, perso: true, ...o, fr: o.fr.trim() }); fermer(); apres ? apres(e.id) : location.hash = '#/exo/' + e.id; }}>Enregistrer</button>`; });
}
export const Catalogue = () => html`<main class="page"><${Entete} titre="Exercices" sous=${S.kv.club ? 'Club : ' + S.kv.club : 'Club non choisi'} retour="#/entrainement"><a class="bouton court" href="#/club">Mon club</a></${Entete}><${ListeExos} /></main>`;

function Photo({ id, alt }) { const [p, setP] = useState(null); useEffect(() => { let v = true; setP(null); photo.lire(id).then(x => v && setP(x || null)); return () => { v = false; }; }, [id, S.kv['ph-' + id]]); return p && html`<img class="photo" src=${p} alt=${alt} />`; }

export function Fiche({ id }) {
  const d = exo(id), cles = [...index()].filter(([k, l]) => l[0].exo.ex === id).sort((a, b) => b[1].at(-1).debut - a[1].at(-1).debut), [k0, setK] = useState(null), [m, setM] = useState('charge'), k = cles.some(c => c[0] === k0) ? k0 : cles[0]?.[0], l = k ? cles.find(c => c[0] === k)[1] : [];
  if (!d) return html`<main class="page"><${Entete} titre="Exercice introuvable" retour="#/exos" /></main>`;
  const e = l[0]?.exo, eqs = [...S.equipements.values()].filter(q => q.ex === id), x = exclu(id), nomCle = h => (h.exo.eq ? nomEq(h.exo.eq) || 'Machine supprimée' : 'Machine non précisée') + ` · ${MODES[h.exo.mode][0].toLowerCase()}${h.exo.uni ? ' · un côté' : ''}`;
  const est = h => Math.max(0, ...h.series.map(s => e1rm(chargeEffective(s, h.exo.mode, h.exo.uni, h.poids), s.reps) || 0));
  const mes = e && (CHRONO(e.mode) ? { charge: ['Durée', h => e.mode === 'cardio' ? h.best.duree / 60 : h.best.duree, e.mode === 'cardio' ? 'min' : 's'], ...(e.mode === 'cardio' ? { dist: ['Distance', h => h.best.dist || 0, 'km'] } : {}) } : { charge: [e.mode === 'assist' ? 'Aide' : 'Charge', h => h.best.charge || 0, 'kg'], reps: ['Répétitions', h => h.best.reps, ''], volume: ['Volume', h => h.volume, 'kg'], rm: ['1RM estimé', est, 'kg'] });
  const mm = mes && (mes[m] || mes.charge), niv = Object.fromEntries([...(d.sec || []).map(y => [y, .35]), ...d.mus.map(y => [y, 1])]), best = l.length ? l.reduce((a, b) => b.score > a.score ? b : a) : null;
  return html`<main class="page"><${Entete} titre=${d.fr} sous=${[d.en !== d.fr && d.en, d.groupe, d.res].filter(Boolean).join(' · ')} retour="#/exos">${d.perso && html`<button class="rond" aria-label="Modifier" onClick=${() => creerPerso('', () => { }, d)}><${Icone} n="crayon" /></button>`}</${Entete}>
    ${x && html`<div class="note orange"><b>Écarté en mode reprise</b><span>${x}. <a href="#/reprise">Régler le mode reprise</a></span></div>`}
    ${enCours() && html`<button class="bouton bleu plein" onClick=${() => { const s = structuredClone(enCours()); s.exos.push(creerExo(id)); put('seances', s); location.hash = '#/seance/' + s.id; }}>Ajouter à la séance en cours</button>`}
    ${l.length > 0 ? html`<section class="carte"><h2>Tes performances</h2>${cles.length > 1 && html`<${Choix} t="Machine et comptage (jamais mélangés)" v=${k} f=${setK} o=${cles.map(([c, h]) => [c, nomCle(h[0])])} />`}
      <div class="mesures"><div><span>Dernière, ${relatif(l.at(-1).date)}</span><b>${decrire(l.at(-1).best, e)}</b></div><div><span>Meilleure, ${court(best.date)}</span><b>${decrire(best.best, e)}</b></div></div>
      <${Onglets} nom="Indicateur" v=${mes[m] ? m : 'charge'} f=${setM} o=${Object.entries(mes).map(([c, v]) => [c, v[0]])} /><${Graphique} nom=${mm[0]} unite=${mm[2]} dec=${1} points=${l.map(h => ({ date: h.date, y: mm[1](h), detail: decrire(h.best, e) })).filter(p => p.y > 0)} />
      ${m === 'rm' && html`<p class="doux petit">Estimation (formule d'Epley, séries de 12 répétitions ou moins), pas une charge testée.</p>`}
      <div class="ligne enroule">${l.length > 1 && html`<button class="bouton court" onClick=${() => comparer(l, e)}>Comparer deux séances</button>`}<button class="bouton court" onClick=${() => ouvrirFeuille('Historique', () => html`<p class="doux petit">${nomCle(l[0])}</p><div class="liste">${[...l].reverse().map(h => html`<a href=${'#/seance/' + h.seance} onClick=${fermer}><span class="e"><b>${court(h.date)}</b><br /><span class="doux petit">${h.series.map(s => decrire(s, e)).join(' ; ')}</span></span><${Icone} n="suite" /></a>`)}</div>`)}>Historique</button></div></section>`
      : html`<section class="carte"><h2>Pas encore de performance</h2><p class="doux">Ta courbe apparaîtra après ta première série validée.</p></section>`}
    <section class="carte"><h2>Muscles travaillés</h2><p>${d.mus.map(y => MUSCLES[y]).join(', ') || 'Non renseigné'}${d.sec?.length ? html`<span class="doux">, puis ${d.sec.map(y => MUSCLES[y].toLowerCase()).join(', ')}</span>` : ''}</p>${d.mus.length > 0 && html`<${Corps} niveaux=${niv} />`}</section>
    ${d.tech?.length > 0 && html`<section class="carte"><h2>Technique</h2><ul class="etapes">${d.tech.map(t => html`<li>${t}</li>`)}</ul>${!CHRONO(d.mode) && html`<p class="doux petit">${MODES[d.mode][0]} : ${MODES[d.mode][1].toLowerCase()}</p>`}</section>`}
    <section class="carte"><h2>Tes machines</h2>${eqs.map(q => html`<div key=${q.id} style="display:grid;gap:8px"><${Photo} id=${'eq-' + q.id} alt=${'Photo de ' + nomEq(q.id)} /><div class="ligne"><span class="e"><b>${q.marque} ${q.modele}</b><br /><span class="doux petit">${q.ref ? 'Réf. ' + q.ref : 'Référence non vérifiée'} · ${MODES[q.mode][0].toLowerCase()}${Object.entries(q.reglages || {}).filter(r => r[1]).map(([a, b]) => ` · ${a.toLowerCase()} ${b}`).join('')}</span></span><button class="rond fond" aria-label=${'Modifier ' + nomEq(q.id)} onClick=${() => editerEq(q)}><${Icone} n="crayon" /></button></div></div>`)}<button class="bouton plein" onClick=${() => ajouterEq(id)}><${Icone} n="plus" />Ajouter une machine</button></section></main>`;
}
function comparer(l, e) {
  ouvrirFeuille('Comparer deux séances', () => { const [a, setA] = useState(String(l.length - 2)), [b, setB] = useState(String(l.length - 1)), A = l[a], B = l[b], o = l.map((h, i) => [String(i), court(h.date) + ' ' + h.date.slice(0, 4)]).reverse();
    const L = [['Meilleure série', h => decrire(h.best, e)], ['Séries', h => h.series.length], ...(CHRONO(e.mode) ? [] : [['Volume', h => nb(h.volume) + ' kg'], ['Répétitions', h => h.series.reduce((t, s) => t + (s.reps || 0) + (e.uni ? s.repsD ?? s.reps ?? 0 : 0), 0)]])], dv = A.volume ? (B.volume - A.volume) / A.volume * 100 : null;
    return html`<p class="doux petit">${e.eq ? nomEq(e.eq) : nomExo(e.ex)}</p><div class="grille2"><${Choix} t="Première" v=${a} f=${setA} o=${o} /><${Choix} t="Seconde" v=${b} f=${setB} o=${o} /></div><table class="t"><thead><tr><th></th><th>${court(A.date)}</th><th>${court(B.date)}</th></tr></thead><tbody>${L.map(([n, f]) => html`<tr><td>${n}</td><td>${f(A)}</td><td>${f(B)}</td></tr>`)}${Array.from({ length: Math.max(A.series.length, B.series.length) }, (_, i) => html`<tr><td>Série ${i + 1}</td><td>${A.series[i] ? decrire(A.series[i], e) : '–'}</td><td>${B.series[i] ? decrire(B.series[i], e) : '–'}</td></tr>`)}</tbody></table>
    ${dv != null && a !== b && html`<p><span class=${'puce ' + (dv > 0 ? 'vert' : '')}>${dv > 0 ? '+' : ''}${nb(dv, 1)} % de volume</span></p>`}`; });
}
export function ajouterEq(ex) {
  ouvrirFeuille('Ajouter une machine', () => { const l = MACHINES.filter(m => m.ex === ex), pris = new Set([...S.equipements.values()].map(e => e.cat));
    return html`<p class="doux petit">Modèles dont l'existence a été vérifiée chez le fabricant. Ajoute ceux que tu vois dans ta salle : leur présence dans ton club n'est pas garantie.</p><div class="liste">${l.map(m => html`<button disabled=${pris.has(m.cat)} onClick=${() => { const e = put('equipements', { ...m, club: S.kv.club || '', reglages: {} }); fermer(); editerEq(e); }}><span class="e"><b>${m.marque}</b><br />${m.modele}<br /><span class="doux petit">${m.ref ? 'Réf. ' + m.ref : 'Référence non vérifiée'} · source : ${m.source}</span></span>${pris.has(m.cat) ? html`<span class="puce vert">Ajoutée</span>` : html`<${Icone} n="plus" />`}</button>`)}</div>${!l.length && html`<p>Aucun modèle vérifié pour cet exercice.</p>`}<button class="bouton plein" onClick=${() => { fermer(); editerEq({ ex, marque: '', modele: '', ref: '', mode: exo(ex).mode, reglages: {}, club: S.kv.club || '' }); }}>Saisir une autre machine</button>`; });
}
export function editerEq(q0) {
  ouvrirFeuille(q0.id ? 'Ma machine' : 'Nouvelle machine', () => { const [q, setQ] = useState(q0), [ph, setPh] = useState(undefined), f = k => v => setQ({ ...q, [k]: v }), r = k => v => setQ({ ...q, reglages: { ...q.reglages, [k]: v } });
    return html`<div class="grille2"><${Champ} t="Marque" v=${q.marque} f=${f('marque')} list="marques" /><${Champ} t="Référence" v=${q.ref || ''} f=${f('ref')} /></div><datalist id="marques">${MARQUES.map(m => html`<option value=${m} />`)}</datalist><${Champ} t="Modèle" v=${q.modele} f=${f('modele')} />
    ${!CHRONO(q.mode) && html`<${Choix} t="Façon de compter la charge" v=${q.mode} f=${f('mode')} o=${Object.entries(MODES).filter(([k]) => !CHRONO(k)).map(([k, v]) => [k, v[0]])} /><p class="doux petit">${MODES[q.mode][1]}</p>`}
    <div class="grille2"><${Champ} t="Siège" v=${q.reglages?.Siège} f=${r('Siège')} /><${Champ} t="Dossier" v=${q.reglages?.Dossier} f=${r('Dossier')} /><${Champ} t="Bras ou appui" v=${q.reglages?.Appui} f=${r('Appui')} /><${Champ} t="Autre" v=${q.reglages?.Autre} f=${r('Autre')} /></div>
    ${ph ? html`<img class="photo" src=${ph} alt="Nouvelle photo" />` : ph === undefined && q.id && html`<${Photo} id=${'eq-' + q.id} alt="Photo de la machine" />`}<${ChoixFichier} accept="image/*" f=${x => reduire(x).then(setPh, () => toast('Image illisible'))}><${Icone} n="photo" />Ma photo de la machine</${ChoixFichier}>
    <button class="bouton bleu plein" disabled=${!(q.marque + q.modele).trim()} onClick=${async () => { const e = put('equipements', { ...q, marque: q.marque.trim(), modele: q.modele.trim() }); if (ph) { await photo.ecrire('eq-' + e.id, ph); put('equipements', e); } fermer(); toast('Machine enregistrée'); }}>Enregistrer</button>
    ${q.id && html`<button class="bouton plein danger" onClick=${() => { const a = del('equipements', q.id); fermer(); toast('Machine retirée, historique conservé', 'Annuler', a); }}>Retirer de mon catalogue</button>`}`; });
}
