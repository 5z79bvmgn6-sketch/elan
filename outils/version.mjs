// Régénère sw.js : liste des fichiers et empreinte. À lancer après chaque modification : node outils/version.mjs
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { join, relative } from 'node:path';
const R = new URL('..', import.meta.url).pathname, L = [];
const va = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name), r = relative(R, p); if (/^(\.|tests|outils|docs|node_modules|sw\.js|package)|\.md$/.test(r)) continue; e.isDirectory() ? va(p) : L.push(r); } }; va(R); L.sort();
const h = createHash('sha256'); for (const f of L) h.update(f).update(readFileSync(join(R, f)));
writeFileSync(join(R, 'sw.js'), `// Généré par outils/version.mjs. Tout fonctionne hors connexion après la première ouverture.
const V = 'elan-${h.digest('hex').slice(0, 12)}';
const F = ${JSON.stringify(['./', ...L])};
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('elan-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => e.data === 'activer' && self.skipWaiting());
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
`); console.log(L.length, 'fichiers');
