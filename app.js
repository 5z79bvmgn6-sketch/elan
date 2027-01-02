import { html, useState, useEffect, useRoute, Icone, Couches, ouvrirFeuille, fermer, toutFermer, toast } from './ui.js';
import { render } from './lib/preact-htm.js';
import { ouvrir, useStore, S } from './store.js';
import { enCours, prevu, demarrer } from './metier.js';
import { auj, mmss } from './dates.js';
import { Accueil, Recup, saisirPoids, saisirPas } from './vues/accueil.js';
import { Seance, BilanSeance } from './vues/seance.js';
import { Catalogue, Fiche } from './vues/exercices.js';
import { Entrainement, Programmes, Programme, Modele } from './vues/entrainement.js';
import { Nutrition, ajouterAliment } from './vues/nutrition.js';
import { Progression, Assistant } from './vues/progression.js';
import { Parcours } from './vues/parcours.js';
import { Profil, Objectifs, Club, Reprise, Sante, IA, Donnees } from './vues/profil.js';

const VUES = { '': Accueil, recup: Recup, assistant: Assistant, seance: Seance, 'bilan-seance': BilanSeance, exos: Catalogue, exo: Fiche, entrainement: Entrainement, programmes: Programmes, programme: Programme, modele: Modele, nutrition: Nutrition, progression: Progression, profil: Profil, objectifs: Objectifs, club: Club, reprise: Reprise, sante: Sante, ia: IA, donnees: Donnees };
const ONGLET = { '': 0, recup: 0, assistant: 0, seance: 1, 'bilan-seance': 1, exos: 1, exo: 1, entrainement: 1, programmes: 1, programme: 1, modele: 1, nutrition: 2, progression: 3 };
const NAV = [['#/', 'Accueil', 'accueil'], ['#/entrainement', 'Entraînement', 'haltere'], ['#/nutrition', 'Nutrition', 'assiette'], ['#/progression', 'Progression', 'courbe'], ['#/profil', 'Profil', 'profil']];

function Reprendre({ s }) { const [, f] = useState(0); useEffect(() => { const t = setInterval(() => f(x => x + 1), 500); return () => clearInterval(t); }, []); const r = s.minuteur ? (s.minuteur.fin - Date.now()) / 1000 : 0; return html`<a class="reprendre" href=${'#/seance/' + s.id}><span style="flex:1;min-width:0"><b class="coupe" style="display:block">${s.nom}</b><span class="doux petit">${r > 0 ? `Repos ${mmss(r)}` : 'Séance en cours'}</span></span><${Icone} n="suite" /></a>`; }
const actions = () => ouvrirFeuille('Ajouter', () => { const c = enCours(), p = prevu(auj()), va = f => () => { fermer(); f(); }; return html`<button class="bouton bleu plein" onClick=${va(() => c ? location.hash = '#/seance/' + c.id : demarrer(p))}><${Icone} n="haltere" />${c ? 'Reprendre la séance' : p ? 'Démarrer : ' + p.nom : 'Démarrer une séance'}</button><button class="bouton plein" onClick=${va(() => ajouterAliment())}><${Icone} n="assiette" />Aliment</button><div class="grille2"><button class="bouton" onClick=${va(saisirPoids)}><${Icone} n="balance" />Poids</button><button class="bouton" onClick=${va(saisirPas)}><${Icone} n="pas" />Pas</button></div><button class="bouton plein" onClick=${va(() => { location.hash = '#/recup'; })}><${Icone} n="lune" />Sommeil et ressenti</button>`; });

function App() {
  useStore(); const [v = '', p] = useRoute(), Vue = VUES[v] || Accueil, c = enCours(), live = v === 'seance';
  useEffect(toutFermer, [v, p]);
  if (!S.kv.profil) return html`<${Parcours} neuf /><${Couches} />`;
  if (v === 'parcours') return html`<${Parcours} /><${Couches} />`;
  const o = ONGLET[v] ?? 4;
  return html`${S.erreur && html`<div class="note orange" role="alert" style="position:fixed;inset:env(safe-area-inset-top) 0 auto;z-index:50;border-radius:0"><b>Attention, rien n'est enregistré</b><span>${S.erreur}</span></div>`}<${Vue} key=${v + '/' + (p || '')} id=${p} d=${p} onglet=${p} />${c && !live && html`<${Reprendre} s=${c} />`}${!live && html`<button class="plus" aria-label="Action rapide" onClick=${actions}><${Icone} n="plus" /></button>`}
    <nav class="nav" aria-label="Menu principal"><div>${NAV.map(([h, t, i], k) => html`<a href=${h} aria-current=${k === o ? 'page' : undefined}><${Icone} n=${i} />${t}</a>`)}</div></nav><${Couches} />`;
}
ouvrir().then(() => { document.getElementById('app').textContent = ''; render(html`<${App} />`, document.getElementById('app')); }, e => { document.getElementById('app').innerHTML = '<p class="page">Stockage indisponible. En navigation privée, Élan ne peut pas conserver tes données.</p>'; console.error(e); });

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').then(r => { const pret = w => w && navigator.serviceWorker.controller && toast('Nouvelle version prête', 'Mettre à jour', () => { w.postMessage('activer'); navigator.serviceWorker.addEventListener('controllerchange', () => location.reload()); }); pret(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => w.state === 'installed' && pret(w)); }); }).catch(() => { });
