/* Service worker: guarda o app no celular para funcionar sem internet.
   Estratégia: tenta a rede (até 2,5 s) para pegar atualizações; sem rede, usa a cópia guardada.
   Respostas suspeitas (redirecionamentos, páginas de login de wi-fi) não substituem a cópia boa. */
const CACHE = 'europa27-v15';
const DOCS_CACHE = 'europa27-docs'; // PDFs criptografados: o próprio app guarda e apaga
const FILES = [
  './', './index.html', './styles.css', './fx.js', './app.js', './data.enc.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './vendor/pdfjs/pdf.min.js', './vendor/pdfjs/pdf.worker.min.js',
];
const TIMEOUT_MS = 2500;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== DOCS_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const EXPECTED = { js: 'javascript', css: 'text/css', png: 'image/png', webmanifest: 'json', html: 'text/html' };

async function looksValid(res, url) {
  if (!res || !res.ok || res.redirected || res.type !== 'basic') return false;
  const ext = (url.pathname.match(/\.([a-z]+)$/) || [, 'html'])[1];
  const type = res.headers.get('content-type') || '';
  if (EXPECTED[ext] && !type.includes(EXPECTED[ext]) && !(ext === 'webmanifest' && type.includes('manifest'))) return false;
  if (ext === 'html') return (await res.clone().text()).includes('europa27-app');
  return true;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/docs/')) return; // PDFs: o app busca e guarda no cache próprio

  const cacheKey = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(cacheKey, { ignoreSearch: true });
    // no-cache: sempre confere com o servidor, para não pegar arquivo velho do cache HTTP
    const network = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(async (res) => {
      if (await looksValid(res, req.mode === 'navigate' ? new URL('./index.html', location) : url)) {
        await cache.put(cacheKey, res.clone());
        return res;
      }
      return null;
    }).catch(() => null);

    if (!cached) return (await network) || Response.error();
    const timeout = new Promise((r) => setTimeout(() => r(null), TIMEOUT_MS));
    return (await Promise.race([network, timeout])) || cached;
  })());
});
