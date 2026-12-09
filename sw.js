const CACHE = 'mixora-go-v84';
const ASSETS = ['./', 'index.html', 'styles.css', 'app.js', 'app-strings.js', 'app-codes.js', 'app-calc.js', 'app-guide.js', 'app-data.js', 'app-sets.js', 'app-mixes.js', 'app-calc-view.js', 'app-more.js', 'app-forms.js', 'app-export.js', 'app-pourlog.js', 'v30.js', 'v31.js', 'logo-madkour.js', 'extras.js', 'v21.js', 'v22.js', 'v23.js', 'v23font.js', 'v23theme.js', 'v24.js', 'v25.js', 'v26.js', 'v27.js', 'boxcrete-core.js', 'boxcrete-model.js', 'v28.js', 'v29.js', 'v30.js', 'mixora-mark.js', 'jsQR.min.js', 'vendor/qrcode.min.js', 'vendor/xlsx.mini.min.js', 'vendor/jspdf.umd.min.js', 'vendor/mxfonts.js', 'vendor/mxpdf.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).searchParams.has('nocache')) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(resp => {
    const copy = resp.clone();
    caches.open(CACHE).then(c => c.put(e.request, copy));
    return resp;
  }).catch(() => caches.match('index.html'))));
});
