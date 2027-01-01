// Silhouette anatomique de face et de dos. niveaux : { muscle: 0 à 1 }.
import { html } from './ui.js';
import C from './data/corps.js';
import { MUSCLES } from './data/exercices.js';
export function Corps({ niveaux, f, choisi }) {
  const vue = (p, contour, vb, nom) => html`<figure><svg viewBox=${vb} role="img" aria-label=${`Corps vu de ${nom}`}><path d=${contour} fill="var(--haut)" stroke="var(--trait)" stroke-width="3" />${Object.entries(p).map(([k, d]) => {
    if (k === 'hair' || k === 'head') return html`<path d=${d} fill="var(--corps)" />`;
    const n = niveaux[k] || 0, m = MUSCLES[k];
    return html`<path d=${d} data-m=${m ? k : undefined} onClick=${m && f ? () => f(k) : undefined} fill=${n ? `color-mix(in oklab, var(--bleu) ${Math.round(30 + 70 * n)}%, var(--corps))` : 'var(--corps)'} stroke=${choisi === k ? 'var(--texte)' : 'none'} stroke-width="5">${m && html`<title>${m}</title>`}</path>`;
  })}</svg><figcaption>${nom === 'face' ? 'Face' : 'Dos'}</figcaption></figure>`;
  return html`<div class="corps2">${vue(C.face, C.contourFace, '20 130 690 1290', 'face')}${vue(C.dos, C.contourDos, '744 130 690 1290', 'dos')}</div>`;
}
