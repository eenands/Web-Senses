/* Service worker do Web Sense.
   Rede primeiro: com internet, sempre pega a versão nova do site (assim uma
   atualização publicada chega na hora). Sem internet, abre a última versão
   guardada. Cuida dos arquivos do próprio site e das fontes do Google (pra o
   visual pixelado continuar igual sem internet). Firebase, mapas e rotas
   passam direto — o mapa é guardado pelo próprio app, no IndexedDB. */
const CACHE = 'websense-v3';
const FONTES = 'websense-fontes-v1';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './favicon.svg', './favicon-32.png'];
const HOSTS_FONTES = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FONTES).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // fontes: usa a guardada (elas não mudam) e só baixa se ainda não tiver
  if (HOSTS_FONTES.includes(url.hostname)) {
    e.respondWith(
      caches.open(FONTES).then(c => c.match(req).then(r => r || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') c.put(req, res.clone());
        return res;
      })))
    );
    return;
  }

  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
  );
});
