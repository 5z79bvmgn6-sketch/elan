// Graphiques SVG : une seule série, un seul axe, lecture au doigt, et tableau des valeurs.
import { html, useState, useRef, nb } from './ui.js';
import { court, dePuis } from './dates.js';
const W = 340, H = 168, G = 40, D = 10, T = 12, B = 24;
function echelle(min, max, zero) {
  if (zero) min = Math.min(0, min); if (max === min) { const m = Math.abs(max) * .05 || 1; max += m; if (!zero) min -= m; }
  const brut = (max - min) / 3, p = 10 ** Math.floor(Math.log10(brut)), pas = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= brut), a = Math.floor(min / pas) * pas, r = [];
  for (let v = a; v < max + pas * .999; v += pas) r.push(Math.round(v * 1e6) / 1e6); return r;
}
/** points : [{ date, y, detail? }] triés ; type : 'ligne' | 'barres' */
export function Graphique({ points, unite = '', dec = 0, type = 'ligne', cible, nomCible = 'Objectif', nom, fmt }) {
  const [i, setI] = useState(null), [tab, setTab] = useState(false), ref = useRef();
  const f = fmt || (v => nb(v, dec) + (unite ? ' ' + unite : ''));
  if (!points.length) return html`<p class="doux petit">Rien d'enregistré sur cette période.</p>`;
  const ys = points.map(p => p.y).concat(cible != null ? [cible] : []), tk = echelle(Math.min(...ys), Math.max(...ys), type === 'barres'), y0 = tk[0], y1 = tk.at(-1);
  const t = points.map(p => +dePuis(p.date)), x0 = t[0], x1 = t.at(-1), barres = type === 'barres', n = points.length, pas = (W - G - D) / n;
  const X = k => barres ? G + pas * (k + .5) : x1 === x0 ? (G + W - D) / 2 : G + 6 + (t[k] - x0) / (x1 - x0) * (W - G - D - 12), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B), lb = Math.min(24, Math.max(2, pas - 2));
  const vise = e => { const r = ref.current.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W; let b = 0; points.forEach((_, k) => { if (Math.abs(X(k) - x) < Math.abs(X(b) - x)) b = k; }); setI(b); };
  const clav = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setI(Math.max(0, Math.min(n - 1, (i ?? n - 1) + d))); } };
  const ligne = points.map((p, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)} ${Y(p.y).toFixed(1)}`).join(''), s = i != null && points[i] ? i : null, dates = n === 1 ? [0] : n < 4 ? [0, n - 1] : [0, Math.floor((n - 1) / 2), n - 1];
  const axe = v => Math.abs(v) >= 10000 ? nb(v / 1000, 1) + 'k' : nb(v, 2);
  return html`<div><div class="graph" ref=${ref} tabindex="0" role="img" aria-label=${`${nom || ''}. ${n} valeurs, dernière : ${f(points[n - 1].y)}`} onPointerDown=${vise} onPointerMove=${vise} onPointerLeave=${() => setI(null)} onKeyDown=${clav} onBlur=${() => setI(null)}>
    <svg viewBox="0 0 ${W} ${H}">
      ${tk.map(v => html`<line x1=${G} x2=${W - D} y1=${Y(v)} y2=${Y(v)} stroke="var(--trait)" stroke-width="1" /><text x=${G - 6} y=${Y(v) + 4} text-anchor="end">${axe(v)}</text>`)}
      ${dates.map((k, q) => html`<text x=${X(k)} y=${H - 6} text-anchor=${n === 1 || barres && n < 4 ? 'middle' : q === 0 ? 'start' : q === dates.length - 1 ? 'end' : 'middle'}>${court(points[k].date)}</text>`)}
      ${barres ? points.map((p, k) => { const y = Y(p.y), b = Y(0), r = Math.min(4, lb / 2, b - y); return p.y > 0 && html`<path d=${`M${X(k) - lb / 2} ${b}V${y + r}q0 ${-r} ${r} ${-r}h${lb - 2 * r}q${r} 0 ${r} ${r}V${b}z`} fill="var(--bleu)" opacity=${s != null && s !== k ? .5 : 1} />`; })
      : html`<path d=${`${ligne}L${X(n - 1)} ${Y(y0)}L${X(0)} ${Y(y0)}Z`} fill="var(--bleu)" opacity=".1" /><path d=${ligne} fill="none" stroke="var(--bleu)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />${(n <= 12 ? points.map((_, k) => k) : [n - 1]).map(k => html`<circle cx=${X(k)} cy=${Y(points[k].y)} r="4" fill="var(--bleu)" stroke="var(--carte)" stroke-width="2" />`)}`}
      ${cible != null && html`<line x1=${G} x2=${W - D} y1=${Y(cible)} y2=${Y(cible)} stroke="var(--doux)" stroke-width="1.5" stroke-dasharray="6 4" /><text x=${W - D} y=${Y(cible) - 5} text-anchor="end">${nomCible} ${f(cible)}</text>`}
      ${s != null && !barres && html`<line x1=${X(s)} x2=${X(s)} y1=${T} y2=${H - B} stroke="var(--doux)" stroke-width="1" /><circle cx=${X(s)} cy=${Y(points[s].y)} r="6" fill="var(--bleu)" stroke="var(--carte)" stroke-width="2" />`}
    </svg>${s != null && html`<div class="bulle" style=${X(s) > W / 2 ? `right:${(W - X(s)) / W * 100 + 3}%` : `left:${X(s) / W * 100 + 3}%`}><b>${f(points[s].y)}</b>${points[s].semaine ? 'Semaine du ' : ''}${court(points[s].date)}${points[s].detail ? html`<br />${points[s].detail}` : ''}</div>`}</div>
    <button class="petit doux" style="min-height:36px" aria-expanded=${tab} onClick=${() => setTab(!tab)}>${tab ? 'Masquer le tableau' : 'Voir les valeurs'}</button>
    ${tab && html`<div class="defile"><table class="t"><thead><tr><th>${points[0].semaine ? 'Semaine du' : 'Date'}</th><th>${nom || 'Valeur'}</th></tr></thead><tbody>${[...points].reverse().map(p => html`<tr><td>${court(p.date)}</td><td>${f(p.y)}</td></tr>`)}</tbody></table></div>`}</div>`;
}
