// Vite prepends revision and files. Scope both storage and requests to this
// project so other apps under the same GitHub Pages origin stay independent.
const scope = self.registration.scope
const prefix = 'caltech-explorer:' + scope + ':'
const snapshot = prefix + revision
// Pages redirects index.html to the directory. Browsers reject a followed
// redirect as a cached navigation response, so fetch the directory directly.
const entry = new URL('index.html', scope).href
const urls = new Set(files.map(file => file === 'index.html' ? scope : new URL(file, scope).href))
const hashed = new URL('assets/', scope).href

// Take over open tabs only after the whole replacement is available.
// A failed download leaves the previous offline snapshot in control.
self.addEventListener('install', event => {
  const requests = [...urls].map(url => new Request(url, {
    cache: url.startsWith(hashed) ? 'force-cache' : 'reload',
    redirect: url === scope ? 'error' : 'follow',
  }))
  event.waitUntil(caches.open(snapshot)
    .then(cache => cache.addAll(requests))
    .then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== snapshot)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  // The page reads ?photo and the hash itself. Data also has ?v= suffixes.
  url.search = url.hash = ''
  const key = url.href === entry ? scope : url.href
  if (!urls.has(key)) return
  event.respondWith(caches.match(key, { cacheName: snapshot })
    .then(hit => hit || fetch(request)))
})
