// Généré par outils/version.mjs. Tout fonctionne hors connexion après la première ouverture.
const V = 'elan-6f71a2786635';
const F = ["./","aliments.js","app.js","assistant.js","calc.js","corps.js","data/ciqual.json","data/clubs.js","data/corps-f.js","data/corps.js","data/exercices.js","data/machines.js","data/programmes.js","dates.js","echanges.js","graph.js","icones/icone-180.png","icones/icone-192.png","icones/icone-512.png","index.html","lib/anthropic.js","lib/preact-htm.js","lib/zxing.js","lib/zxing_reader.wasm","manifest.webmanifest","metier.js","polices/archivo.woff2","sante.js","store.js","style.css","theme.js","ui.js","vues/accueil.js","vues/entrainement.js","vues/exercices.js","vues/nutrition.js","vues/parcours.js","vues/profil.js","vues/progression.js","vues/seance.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('elan-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => e.data === 'activer' && self.skipWaiting());
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
