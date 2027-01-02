// Silhouettes anatomiques de face et de dos, en relief. niveaux : { muscle: 0 à 1 }.
import { html } from './ui.js';
import { S } from './store.js';
import H from './data/corps.js';
import F from './data/corps-f.js';
import { MUSCLES } from './data/exercices.js';

// Chaque muscle est découpé en formes séparées : gauche et droite reçoivent chacune leur propre lumière.
const formes = d => Array.isArray(d) ? d : d.split(/(?<=z)\s+(?=M)/i);
const LES = { h: H, f: F }, VB = { h: { face: '20 130 690 1290', dos: '744 130 690 1290' }, f: { face: '-30 90 700 1350', dos: '790 90 700 1350' } };
const PIECES = {};
for (const s in LES) for (const c of ['face', 'dos']) PIECES[s + c] = Object.entries(LES[s][c]).flatMap(([k, d]) => formes(d).map(x => [k, x]));

/** cote : 'face' ou 'dos'. statue : peau claire façon sculpture, pour les écrans d'accueil et de choix. */
export function Silhouette({ cote = 'face', sexe = S.kv.profil?.sexe || 'h', niveaux = {}, f, choisi, statue, titre }) {
  const c = LES[sexe][cote === 'face' ? 'contourFace' : 'contourDos'], peau = statue ? 'var(--statue)' : 'var(--corps)', g = 'g' + sexe + cote;
  return html`<svg class=${'silhouette' + (statue ? ' statue' : '')} viewBox=${VB[sexe][cote]} role="img" aria-label=${titre || `Corps vu de ${cote}`}>
    <defs><radialGradient id=${g + 'l'} cx=".36" cy=".24" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".62" /><stop offset=".42" stop-color="#fff" stop-opacity=".08" /><stop offset="1" stop-color="#020817" stop-opacity=".58" /></radialGradient>
      <linearGradient id=${g + 'c'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color=${statue ? 'var(--statue)' : 'var(--corps)'} /><stop offset="1" stop-color="#050B1C" /></linearGradient></defs>
    <path d=${c} fill=${`url(#${g}c)`} />
    ${PIECES[sexe + cote].map(([k, d]) => { const n = niveaux[k] || 0, m = MUSCLES[k];
      return html`<g data-m=${m ? k : undefined} class=${n ? 'vif' : ''} onClick=${m && f ? () => f(k) : undefined}>${m && html`<title>${m}</title>`}<path d=${d} fill=${n ? `color-mix(in oklab, var(--muscle) ${Math.round(35 + 65 * n)}%, ${peau})` : peau} stroke=${choisi === k ? 'var(--texte)' : 'none'} stroke-width="5" /><path d=${d} fill=${`url(#${g}l)`} pointer-events="none" /></g>`; })}</svg>`;
}
export const Corps = p => html`<div class="corps2">${['face', 'dos'].map(c => html`<figure><${Silhouette} ...${p} cote=${c} /><figcaption>${c === 'face' ? 'Face' : 'Dos'}</figcaption></figure>`)}</div>`;

/** Zones à développer, telles que l'utilisateur les choisit. */
export const CIBLES = { epaules: ['Épaules', ['deltoids'], 'face'], pecs: ['Pecs', ['chest'], 'face'], bras: ['Bras', ['biceps', 'triceps', 'forearm'], 'face'], dos: ['Dos', ['upper-back', 'trapezius', 'lower-back'], 'dos'], abdos: ['Abdos', ['abs', 'obliques'], 'face'], fessiers: ['Fessiers', ['gluteal'], 'dos'], jambes: ['Jambes', ['quadriceps', 'hamstring', 'adductors', 'calves'], 'face'] };
export const niveauxCibles = l => Object.fromEntries(l.flatMap(k => CIBLES[k][1].map(m => [m, 1])));
/** Muscles d'une séance : principaux pleins, secondaires atténués. */
export function niveauxSeance(exos, exo) { const r = {}; for (const e of exos || []) { const d = exo(e.ex); d?.sec?.forEach(m => r[m] ||= .3); d?.mus?.forEach(m => r[m] = 1); } return r; }
