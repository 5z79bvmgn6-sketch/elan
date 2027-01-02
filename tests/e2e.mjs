// Parcours complet dans un iPhone émulé. Lancer : npm run test:e2e
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFile, mkdir } from 'node:fs/promises'; import { extname, join } from 'node:path'; import assert from 'node:assert/strict';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const R = new URL('..', import.meta.url).pathname, CAP = process.env.CAPTURES, T = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const srv = createServer(async (q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); try { const b = await readFile(join(R, p === '/elan/' ? 'index.html' : p.replace(/^\/elan\//, ''))); r.writeHead(200, { 'content-type': T[extname(p)] || 'text/html' }).end(b); } catch { r.writeHead(404).end(); } }).listen(0); const U = `http://localhost:${srv.address().port}/elan/`;
if (CAP) await mkdir(CAP, { recursive: true });
const b = await chromium.launch(), { defaultBrowserType, ...tel } = devices['iPhone 13'], ctx = await b.newContext({ ...tel, locale: 'fr-FR', timezoneId: 'Europe/Paris', acceptDownloads: true, hasTouch: true }), p = (ctx.setDefaultTimeout(6000), await ctx.newPage()), err = [];
p.on('pageerror', e => err.push('' + e)); p.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && err.push(m.text()));
await p.route('https://world.openfoodfacts.org/**', r => r.request().url().includes('/product/3017620422003') ? r.fulfill({ json: { product: { product_name_fr: 'Pâte à tartiner', brands: 'Essai', nutriments: { 'energy-kcal_100g': 539, proteins_100g: 6.3, carbohydrates_100g: 57.5, fat_100g: 30.9 }, serving_quantity: '15' } }, headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status: 404, body: '{}', headers: { 'access-control-allow-origin': '*' } }));
const cap = async n => { if (CAP) { await p.waitForTimeout(450); await p.screenshot({ path: `${CAP}/${n}.png` }); } }, B = (n, o = {}) => p.getByRole('button', { name: n, ...o }), va = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(120); };
const larg = async n => assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'débordement : ' + n);
const ok = [], etape = async (n, f) => { await f(); ok.push(n); console.log('✓', n); };
try {
  await p.goto(U);
  const suite = async () => { await p.locator('.suite').click(); await p.waitForTimeout(60); }, curseur = () => p.getByRole('slider'), lu = async () => +await curseur().getAttribute('aria-valuenow');
  await etape('parcours : muscles choisis sur le corps, corps qui se retourne', async () => {
    await suite(); await B('Homme').click(); await suite(); await B('Pecs', { exact: true }).click(); await B('Dos', { exact: true }).click(); await p.getByLabel('Corps vu de dos').waitFor(); assert.equal(await B('Pecs', { exact: true }).getAttribute('aria-pressed'), 'true'); await cap('01-muscles'); await larg('muscles'); await suite(); });
  await etape('parcours : âge, taille et poids au doigt', async () => {
    await curseur().evaluate(e => { e.scrollTop += 62 * 5; }); await p.waitForTimeout(350); assert.equal(await lu(), 30); await suite();
    await curseur().evaluate(e => { e.scrollTop += 62 * 8; }); await p.waitForTimeout(350); assert.equal(await lu(), 180); await cap('01-taille'); await larg('taille'); await suite();
    await curseur().evaluate(e => { e.scrollLeft -= 11 * 4; }); await p.waitForTimeout(350); assert.equal(await lu(), 70); await B('Ajouter 500 g').click(); await p.waitForTimeout(150); assert.equal(await lu(), 70.5); await B('Retirer 500 g').click(); await p.waitForTimeout(150); assert.equal(await lu(), 70); await suite();
    assert.equal(await lu(), 70); await curseur().evaluate(e => { e.scrollLeft += 11 * 10; }); await p.waitForTimeout(350); assert.equal(await lu(), 75); await p.getByText('+5 kg').waitFor(); await cap('01-poids-vise'); await larg('poids visé'); });
  await etape('parcours : retour sans perte, rythme, programme, métabolisme calculé', async () => {
    await B('Retour').click(); assert.equal(await lu(), 70); await suite(); assert.equal(await lu(), 75); await suite(); await B(/^5/).click(); await suite(); await suite(); await suite(); await p.getByText(/1.680 kcal/).waitFor(); await cap('01-pret'); await larg('prêt'); await B('Commencer').click(); });
  await etape('aucune donnée fictive', async () => { await p.getByRole('heading', { name: 'Cette semaine' }).waitFor(); assert.equal(await p.getByText('À noter').count(), 3); await p.getByText('Tes priorités').waitFor(); await p.getByText(/objectif 75 kg/).waitFor(); assert.equal(await p.getByText('Derniers progrès').count(), 0); await cap('02-accueil'); await larg('accueil'); });
  await etape('séance en un clic, série saisie au pavé', async () => {
    await va('#/programmes'); await va('#/'); const d = p.locator('.affiche').getByRole('button').first(); await d.click(); await p.waitForURL(/seance/); await p.waitForTimeout(150);
    if (!await p.locator('.serie').count()) { await B('Ajouter un exercice').click(); await p.getByRole('searchbox').fill('chest press'); await B(/Développé assis/).click(); }
    await p.locator('.serie .vide').first().click(); for (const k of ['5', '0']) await B(k, { exact: true }).click(); await cap('03-pave'); await B('Rép. ›').click(); for (const k of ['1', '0']) await B(k, { exact: true }).click(); await B('Valider la série', { exact: true }).click();
    await p.getByRole('timer').waitFor(); assert.match(await p.getByRole('timer').innerText(), /[12]:\d\d/); await cap('04-repos'); await larg('séance'); });
  await etape('la charge faite est proposée à la série suivante, validée en un geste', async () => { const t = Date.now(); await B('Valider la série 2').click(); await p.locator('.serie.fait').nth(1).waitFor(); assert.ok(Date.now() - t < 1000); });
  await etape('fermeture brutale puis reprise', async () => { const u = p.url(); await p.close(); const q = await ctx.newPage(); q.on('pageerror', e => err.push('' + e)); Object.assign(globalThis, { pp: q }); await q.goto(u); await q.locator('.serie.fait').nth(1).waitFor(); await q.close(); });
} catch (e) { console.error(e.message); process.exit(1); }
const q = await ctx.newPage(); q.on('pageerror', e => err.push('' + e)); q.on('console', m => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && err.push(m.text()));
globalThis.P = { b, ctx, q, U, cap: async n => { if (CAP) { await q.waitForTimeout(450); await q.screenshot({ path: `${CAP}/${n}.png` }); } }, etape, err, srv, ok };
await import('./e2e-suite.mjs');
