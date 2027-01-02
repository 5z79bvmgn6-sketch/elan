// Composants communs.
import { html, useState, useEffect, useRef } from './lib/preact-htm.js';
export { html, useState, useEffect, useRef };
export { useMemo, useCallback, useLayoutEffect } from './lib/preact-htm.js';

const I = {
  accueil: 'M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z', haltere: 'M3 9v6M6.5 6.5v11M17.5 6.5v11M21 9v6M6.5 12h11', assiette: 'M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21v-7c-2.5-.5-3-9 0-11z', courbe: 'M4 19V5M4 19h16M7.5 15l4-4.5 3 2.5 5-6.5', profil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c.8-3.6 3.7-5.5 7.5-5.5s6.7 1.9 7.5 5.5',
  plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', ok: 'm5 12.5 4.5 4.5L19 7.5', croix: 'M6 6l12 12M18 6 6 18', retour: 'M15 5l-7 7 7 7', suite: 'M9 5l7 7-7 7', points: 'M5 12h.01M12 12h.01M19 12h.01', poubelle: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13', chrono: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2.5 2M10 2h4',
  lune: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z', pas: 'M8 4c2 0 2.5 2.5 2.3 5-.2 2.2-.8 3.5-2.3 3.5S5.5 11 5.5 8.5 6.5 4 8 4zM6.5 15.5h3c0 2-.5 3-1.5 3s-1.5-1-1.5-3zM16 7c1.5 0 2.5 2 2.5 4.5S17.5 15 16 15s-2-1.3-2.2-3.5C13.6 9 14.2 7 16 7zM14.5 18h3c0 2-.5 3-1.5 3s-1.5-1-1.5-3z', balance: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 9a5.5 5.5 0 0 1 8 0l-2.5 2.5h-3z', pouls: 'M3 12h4l2.5-6 4 12 2.5-6h5',
  code: 'M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12', photo: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', crayon: 'M4 20l1-4L16 5l3 3L8 19z', etoile: 'm12 4 2.4 5.2 5.6.7-4.1 3.9 1.1 5.6-5-2.8-5 2.8 1.1-5.6L4 9.9l5.6-.7z', copie: 'M9 9h11v11H9zM5 15H4V4h11v1', eau: 'M12 3.5c3.5 4.3 6 7.3 6 10.5a6 6 0 0 1-12 0c0-3.2 2.5-6.2 6-10.5z', cherche: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', monte: 'M12 19V5M6 11l6-6 6 6', descend: 'M12 5v14M6 13l6 6 6-6', lien: 'M9 15l6-6M8 11l-2.5 2.5a3.5 3.5 0 0 0 5 5L13 16M16 13l2.5-2.5a3.5 3.5 0 0 0-5-5L11 8', alerte: 'M12 4 2.5 20h19zM12 10v4.5M12 17.5h.01', efface: 'M9 6h11v12H9l-6-6zM12.5 9.5l5 5M17.5 9.5l-5 5', coeur: 'M12 20C5 15 3.5 11.5 3.5 8.8a4.3 4.3 0 0 1 8.5-1 4.3 4.3 0 0 1 8.5 1C20.5 11.5 19 15 12 20z'
};
export const Icone = ({ n }) => html`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d=${I[n]} /></svg>`;

/* Navigation par ancre */
export const aller = h => { location.hash = h; };
export const retour = h => { history.length > 1 ? history.back() : aller(h || '#/'); };
export function useRoute() { const [r, f] = useState(location.hash || '#/'); useEffect(() => { const g = () => { f(location.hash || '#/'); scrollTo(0, 0); }; addEventListener('hashchange', g); return () => removeEventListener('hashchange', g); }, []); return r.slice(2).split('/').map(decodeURIComponent); }

/* Feuilles et messages */
const O = { pile: [], toast: null, maj: null };
export const ouvrirFeuille = (titre, rendu) => { O.pile = [...O.pile, { titre, rendu, id: Math.random(), y: scrollY }]; O.maj?.({}); };
export const fermer = () => { O.pile = O.pile.slice(0, -1); O.maj?.({}); };
export const toutFermer = () => { O.pile = []; O.maj?.({}); };
let minuterie;
export function toast(texte, action, fn) { clearTimeout(minuterie); O.toast = { texte, action, fn, id: Math.random() }; O.maj?.({}); minuterie = setTimeout(() => { O.toast = null; O.maj?.({}); }, action ? 6000 : 3200); }
export const confirmer = (titre, texte, action, fn) => ouvrirFeuille(titre, () => html`<p>${texte}</p><button class="bouton plein danger" onClick=${() => { fermer(); fn(); }}>${action}</button><button class="bouton plein" onClick=${fermer}>Annuler</button>`);
function Feuille({ f }) {
  const r = useRef();
  useEffect(() => { const avant = document.activeElement; r.current.focus({ preventScroll: true }); const k = e => e.key === 'Escape' && fermer(); addEventListener('keydown', k); return () => { removeEventListener('keydown', k); avant?.focus?.({ preventScroll: true }); }; }, []);
  return html`<div class="voile" onClick=${fermer}></div><section class="feuille" role="dialog" aria-modal="true" aria-label=${f.titre} tabindex="-1" ref=${r} style="outline:0"><header><h2>${f.titre}</h2><button class="rond" aria-label="Fermer" onClick=${fermer}><${Icone} n="croix" /></button></header><div class="contenu"><${f.rendu} /></div></section>`;
}
export function Couches() {
  const [, f] = useState(); O.maj = f;
  useEffect(() => { document.documentElement.style.overflow = O.pile.length ? 'hidden' : ''; });
  return html`${O.pile.map(x => html`<${Feuille} key=${x.id} f=${x} />`)}${O.toast && html`<div class="toast" role="status" key=${O.toast.id}><span>${O.toast.texte}</span>${O.toast.action && html`<button onClick=${() => { const t = O.toast; O.toast = null; O.maj({}); t.fn(); }}>${O.toast.action}</button>`}</div>`}`;
}

/* Éléments */
export const Entete = ({ titre, sous, retour: r, children }) => html`<header class="entete">${r && html`<button class="rond" aria-label="Retour" style="margin-left:-10px" onClick=${() => retour(r)}><${Icone} n="retour" /></button>`}<div><h1>${titre}</h1>${sous && html`<p>${sous}</p>`}</div>${children}</header>`;
export const Segment = ({ v, f, o, nom }) => html`<div class="segment" role="group" aria-label=${nom}>${o.map(([k, t]) => html`<button type="button" aria-pressed=${v === k} onClick=${() => f(k)}>${t}</button>`)}</div>`;
export const Onglets = ({ v, f, o, nom }) => html`<div class="onglets" role="group" aria-label=${nom}>${o.map(([k, t]) => html`<button type="button" aria-pressed=${v === k} onClick=${() => f(k)}>${t}</button>`)}</div>`;
export const Champ = ({ t, v, f, type = 'text', unite, ...p }) => html`<label class="champ">${t}${unite ? ` (${unite})` : ''}<input type=${type === 'nombre' ? 'text' : type} inputmode=${type === 'nombre' ? 'decimal' : undefined} autocomplete="off" value=${type === 'nombre' && typeof v === 'number' ? String(v).replace('.', ',') : v ?? ''} onInput=${e => f(e.target.value)} ...${p} /></label>`;
export const Choix = ({ t, v, f, o }) => html`<label class="champ">${t}<select value=${v ?? ''} onChange=${e => f(e.target.value)}>${o.map(([k, n]) => html`<option value=${k} selected=${k === (v ?? '')}>${n}</option>`)}</select></label>`;
export const Inter = ({ t, v, f }) => html`<label class="inter"><span>${t}</span><input type="checkbox" role="switch" checked=${!!v} onChange=${e => f(e.target.checked)} /></label>`;
export const Echelle = ({ t, v, f, bas, haut }) => html`<div style="display:grid;gap:6px"><div class="ligne entre petit"><span class="fort">${t}</span><span class="doux">1 ${bas} · 5 ${haut}</span></div><div class="echelle" role="group" aria-label=${t}>${[1, 2, 3, 4, 5].map(n => html`<button type="button" aria-pressed=${v === n} onClick=${() => f(v === n ? null : n)}>${n}</button>`)}</div></div>`;
export const nb = (x, d = 0) => x == null ? '–' : (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('fr-FR', { maximumFractionDigits: d });

/* Retour haptique : vibration standard, sinon interrupteur natif caché (Safari iOS 18 et plus). */
let inter;
export function haptique(ms = 12) {
  try { if (navigator.vibrate) return navigator.vibrate(ms);
    if (!inter) { inter = document.createElement('label'); inter.className = 'cache'; inter.setAttribute('aria-hidden', 'true'); const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; inter.append(i); document.body.append(inter); }
    inter.click(); } catch { }
}
let ctx;
export const eveilSon = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.state !== 'running' && ctx.resume(); } catch { } };
export function bip() { try { for (const t of [0, .22, .44]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = t > .4 ? 1175 : 880; g.gain.setValueAtTime(.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t + .18); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .2); } } catch { } }

/** Photo réduite à 1280 px, sans ses métadonnées de lieu. */
export async function reduire(f, max = 1280) {
  const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82);
}
export const ChoixFichier = ({ accept, capture, f, cls = 'bouton plein', children }) => html`<label class=${cls} style="cursor:pointer">${children}<input type="file" class="cache" accept=${accept} capture=${capture} onChange=${e => { const x = e.target.files[0]; e.target.value = ''; x && f(x); }} /></label>`;
