// Vite prepends revision and files. Scope both storage and requests to this
// project so other apps under the same GitHub Pages origin stay independent.
const scope = self.registration.scope
const prefix = 'caltech-explorer:' + scope + ':'
const snapshot = prefix + revision
const urls = new Set(files.map(file => new URL(file, scope).href))
const entry = new URL('index.html', scope).href
const hashed = new URL('assets/', scope).href

// addAll commits atomically. Let old windows finish with their matching assets
// before the new snapshot takes over, even when an update fails mid-download.
self.addEventListener('install', event => {
  const requests = [...urls].map(url => new Request(url, {
    cache: url.startsWith(hashed) ? 'force-cache' : 'reload',
  }))
  event.waitUntil(caches.open(snapshot).then(cache => cache.addAll(requests)))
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
  const key = url.href === scope ? entry : url.href
  if (!urls.has(key)) return
  event.respondWith(caches.match(key, { cacheName: snapshot })
    .then(hit => hit || fetch(request)))
})
