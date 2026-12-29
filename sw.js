/* Gerado por testes/montar.py. A casca do app fica sempre guardada; o conteúdo, quando usado ou baixado. */
const V = 'apice-casca-abcc6fd3', CX = 'apice-conteudo', CASCA = ["./", "index.html", "css/estilo.css", "manifest.webmanifest", "js/nucleo.js", "js/voz.js", "js/partes.js", "js/itens.js", "js/app.js", "js/provas.js", "js/producao.js", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "content/indice.json"];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CASCA.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('apice-casca-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/content/') && u.search) // a marca na URL muda quando o arquivo muda: o guardado sempre vale
    return e.respondWith(caches.open(CX).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  e.respondWith(caches.open(V).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
