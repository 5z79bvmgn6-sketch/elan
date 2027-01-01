// Sources d'aliments : table CIQUAL embarquée (hors ligne), Open Food Facts (en ligne), estimation par photo (clé personnelle).
import { S } from './store.js';
import { norm, etatAliment, racine, kcalMacros } from './calc.js';

let table;
/** ciqual.json : { version, aliments: [[code, nom, kcal, p, g, l, f], …] }, null = valeur non publiée. */
export function ciqual() {
  return table ||= fetch('data/ciqual.json').then(r => { if (!r.ok) throw Error(); return r.json(); }).then(d => d.aliments.map(([c, nom, kcal, p, g, l, f]) => ({ id: 'ciqual-' + c, nom, src: 'ciqual', etat: etatAliment(nom), p100: { kcal, p, g, l, f }, cle: norm(nom) }))).catch(() => { table = null; throw Error("La table CIQUAL n'est pas disponible."); });
}
const singulier = m => m.length > 3 ? m.replace(/[sx]$/, '') : m;
export function chercher(l, q, n = 40) {
  const bruts = norm(q).split(' ').filter(Boolean), mots = bruts.map(singulier); if (!mots.length) return [];
  const r = [];
  for (const a of l) { const k = ' ' + (a.cle ||= norm(a.nom)); if (!mots.every(m => k.includes(' ' + m))) continue;
    // D'abord les noms qui commencent par la recherche, puis les plus courts (aliments simples).
    const utile = k.replace(/ (chair|sans|peau|sel|ajoute|moyen|aliment)(?= |$)/g, '');
    r.push([(k.startsWith(' ' + mots[0]) ? 0 : 100) + (bruts.every(m => (k + ' ').includes(' ' + m + ' ')) ? 0 : 40) + utile.length * .5 + (/moyen/.test(k) ? -15 : 0) + (/plantain|martinique|guadeloupe|reunion|etuve|preemball|sans gluten/.test(k) ? 25 : 0) - (/standard/.test(k) ? 20 : 0) + (a.etat === 'vendu' ? 5 : 0), a]); }
  return r.sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
}
/** Même aliment dans l'autre état de pesée (cru ou cuit), seulement si CIQUAL publie les deux. */
export function jumeau(l, a) {
  if (!a.etat || a.src !== 'ciqual') return null;
  const vers = a.etat === 'cru' ? 'cuit' : 'cru', r = racine(a.nom), vide = /^(cru|crue|crus|crues|cuit|cuite|cuits|cuites|bouilli|bouillie|grille|grillee|roti|rotie|poele|poelee|saute|sautee|eau|a|au|four|vapeur|la|l|sans|avec|sel|non|sale|salee|matiere|grasse|ajoutee|ajoute|sec|seche|seches|secs|moyen|aliment|poche|dur)$/;
  const M = x => norm(x).split(' ').filter(m => m && !vide.test(m)).map(singulier).filter(m => !vide.test(m)), ma = new Set(M(a.nom)); let b = null, s = .74;
  for (const x of l) if (x.etat === vers && racine(x.nom) === r) { const mx = new Set(M(x.nom)), c = [...mx].filter(m => ma.has(m)).length, j = c / new Set([...ma, ...mx]).size - x.nom.length / 5000; if (j > s) { s = j; b = x; } }
  return b;
}

const CHAMPS = 'code,product_name,product_name_fr,brands,nutriments,serving_quantity,serving_size,quantity', num = v => v == null || v === '' || !Number.isFinite(+v) ? null : Math.round(+v * 100) / 100;
export function depuisOFF(p) {
  const n = p.nutriments || {}, p100 = { kcal: num(n['energy-kcal_100g']) ?? (num(n.energy_100g) != null ? Math.round(n.energy_100g / 4.184) : null), p: num(n.proteins_100g), g: num(n.carbohydrates_100g), l: num(n.fat_100g), f: num(n.fiber_100g) };
  const b = Array.isArray(p.brands) ? p.brands[0] : (p.brands || '').split(',')[0], m = b?.replace(/^[a-z]{2}:/, ''), nom = [p.product_name_fr || p.product_name, m].filter(Boolean).join(', ');
  if (!nom || p100.kcal == null) return null;
  return { id: 'off-' + p.code, nom, src: 'off', code: p.code, etat: 'vendu', p100, portion: num(p.serving_quantity) || null };
}
async function json(u) { let r; try { r = await fetch(u, { signal: AbortSignal.timeout(12000) }); } catch { throw Error(navigator.onLine ? "Open Food Facts ne répond pas. Réessaie dans un instant." : 'Pas de connexion : Open Food Facts a besoin du réseau.'); } if (r.status === 404) return null; if (r.status === 429) throw Error('Trop de recherches à la suite : attends une minute.'); if (!r.ok) throw Error('Open Food Facts est indisponible pour le moment.'); return r.json(); }
export async function parCode(code) { const d = await json(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${CHAMPS}`); if (!d?.product) return null; return depuisOFF({ code, ...d.product }) || { incomplet: true, nom: d.product.product_name_fr || d.product.product_name || '' }; }
export async function parTexte(q) { const d = await json(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q.replace(/[:"()[\]{}*~^\\\/+!&|<>=-]/g, ' '))}&langs=fr&page_size=24&fields=${CHAMPS}`); return (d?.hits || []).map(depuisOFF).filter(Boolean); }

/* Photo : envoyée à l'API Claude avec la clé de l'utilisateur, uniquement quand il le demande. */
const SCHEMA = { type: 'object', additionalProperties: false, required: ['aliments'], properties: { aliments: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['nom', 'grammes', 'kcal100', 'proteines100', 'glucides100', 'lipides100', 'fibres100', 'confiance'], properties: { nom: { type: 'string' }, grammes: { type: 'number' }, kcal100: { type: 'number' }, proteines100: { type: 'number' }, glucides100: { type: 'number' }, lipides100: { type: 'number' }, fibres100: { type: 'number' }, confiance: { type: 'string', enum: ['faible', 'moyenne', 'bonne'] } } } } } };
export async function estimerPhoto(dataUrl) {
  const { default: Anthropic } = await import('./lib/anthropic.js'), client = new Anthropic({ apiKey: S.kv.cleIA, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 90000 }); let r;
  try {
    r = await client.beta.messages.create({ model: 'claude-opus-5-6', max_tokens: 16000, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: dataUrl.split(',')[1] } }, { type: 'text', text: "Liste les aliments visibles sur cette photo de repas. Pour chacun : nom courant en français, poids estimé dans l'assiette tel que servi (cuit s'il est cuit), et valeurs nutritionnelles pour 100 g dans ce même état. N'ajoute pas d'aliment que tu ne vois pas. S'il n'y a pas de nourriture, renvoie une liste vide." }] }] });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw Error('Clé refusée : vérifie-la dans Profil.');
    if (e instanceof Anthropic.RateLimitError) throw Error("Limite d'utilisation atteinte : réessaie dans une minute.");
    if (e instanceof Anthropic.APIConnectionError) throw Error("Connexion impossible au service d'analyse.");
    if (e instanceof Anthropic.APIError) throw Error("L'analyse a échoué (" + (e.status || 'erreur') + ').'); throw e;
  }
  if (r.stop_reason !== 'end_turn') throw Error("La photo n'a pas pu être analysée. Saisis le repas à la main.");
  const t = r.content.filter(b => b.type === 'text').map(b => b.text).join(''); let d; try { d = JSON.parse(t); } catch { throw Error("Réponse illisible. Réessaie."); }
  const ok = (v, max) => Number.isFinite(v) && v >= 0 && v <= max;
  return (d.aliments || []).filter(a => a.nom && ok(a.grammes, 3000) && ok(a.kcal100, 900) && [a.proteines100, a.glucides100, a.lipides100, a.fibres100].every(v => ok(v, 100))).map(a => ({ nom: a.nom, q: Math.round(a.grammes), confiance: a.confiance, src: 'photo', estim: true, etat: null, p100: { kcal: a.kcal100, p: a.proteines100, g: a.glucides100, l: a.lipides100, f: a.fibres100 } }));
}
export const incoherent = p => p.kcal != null && p.p != null && p.g != null && p.l != null && Math.abs(kcalMacros(p) - p.kcal) > Math.max(40, p.kcal * .3);

/* Scanner : lecteur natif si présent, sinon ZXing embarqué (Safari). */
let moteur;
function zxing() { return moteur ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'lib/zxing.js'; s.onload = () => { const Z = window.ZXingWASM; Z.prepareZXingModule({ overrides: { locateFile: f => f.endsWith('.wasm') ? new URL('lib/zxing_reader.wasm', document.baseURI).href : f } }); ok(Z); }; s.onerror = () => { moteur = null; ko(Error('Lecteur de codes indisponible.')); }; document.head.append(s); }); }
export async function lireCode(img) { const Z = await zxing(), r = await Z.readBarcodes(img, { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE'], tryHarder: true, maxNumberOfSymbols: 1 }); return r.find(x => x.isValid !== false && x.text)?.text || null; }
