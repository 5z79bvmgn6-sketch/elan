// Dates locales au format AAAA-MM-JJ : jamais d'UTC, pour qu'une séance de 23 h reste au bon jour.
const p2 = n => String(n).padStart(2, '0');
export const iso = d => { d = new Date(d); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
export const auj = () => iso(Date.now());
export const dePuis = s => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 12); };
export const plus = (s, n) => { const d = dePuis(s); d.setDate(d.getDate() + n); return iso(d); };
export const ecart = (a, b) => Math.round((dePuis(b) - dePuis(a)) / 864e5);
export const jourSem = s => (dePuis(s).getDay() + 6) % 7 + 1; // 1 = lundi … 7 = dimanche
export const lundi = s => plus(s, 1 - jourSem(s));
export const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
export const court = s => dePuis(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
export const long = s => dePuis(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
export const relatif = s => { const e = ecart(s, auj()); return e === 0 ? "aujourd'hui" : e === 1 ? 'hier' : e > 1 && e < 7 ? `il y a ${e} j` : court(s); };
export const mmss = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${p2(s % 60)}`; };
export const hmin = m => m == null ? '–' : `${Math.floor(m / 60)} h ${p2(Math.round(m % 60))}`;
