// Vite prepends revision and files. Scope both storage and requests to this
// project so other apps under the same GitHub Pages origin stay independent.
const scope = self.registration.scope
const prefix = 'caltech-explorer:' + scope + ':'
// Pages redirects index.html to the directory. Browsers reject a followed
// redirect as a cached navigation response, so fetch the directory directly.
const entry = new URL('index.html', scope).href
const urls = new Set(files.map(file => file === 'index.html' ? scope : new URL(file, scope).href))
const hashed = new URL('assets/', scope).href
const packed = new URL('data/heights.packed', scope).href
const raw = new URL('data/relief.bin', scope).href
const surveyBytes = 1001 * 1201 * 2
const legacy = new URL(self.location.href).searchParams.has('raw')
const snapshot = prefix + revision + (legacy ? ':raw' : '')

// Store one playable survey. Check that decompression actually succeeds
// before forgoing the larger legacy file, including on first install.
async function saveSurvey(cache) {
  if (!legacy && typeof DecompressionStream !== 'undefined') {
    try {
      const response = await fetch(packed, { cache: 'reload' })
      if (response.ok) {
        const unpacked = await new Response(response.clone().body
          .pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
        if (unpacked.byteLength === surveyBytes) {
          await cache.put(packed, response)
          return raw
        }
      }
    } catch { /* Older browsers can use the original survey. */ }
  }
  const response = await fetch(raw, {cache: 'reload'})
  if (!response.ok || (await response.clone().arrayBuffer()).byteLength !== surveyBytes)
    throw Error('Incomplete terrain survey')
  await cache.put(raw, response)
  return packed
}

// addAll commits atomically. Let old windows finish with their matching assets
// before the new snapshot takes over, even when an update fails mid-download.
self.addEventListener('install', event => {
  const requests = [...urls].filter(url => url !== raw && url !== packed).map(url => new Request(url, {
    cache: url.startsWith(hashed) ? 'force-cache' : 'reload',
    redirect: url === scope ? 'error' : 'follow',
  }))
  event.waitUntil(caches.open(snapshot).then(async cache => {
    const [, unused] = await Promise.all([cache.addAll(requests), saveSurvey(cache)])
    await cache.delete(unused)
  }))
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
    .then(hit => hit || (key === packed ? new Response(null, { status: 204 }) : fetch(request))))
})
