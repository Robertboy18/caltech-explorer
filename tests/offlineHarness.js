// Run the real offline worker against in-memory caches and a stand-in host.
// The host enforces subresource integrity the way a browser's fetch does.
import { readFileSync } from 'node:fs'
import { createHash, webcrypto } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { runInNewContext } from 'node:vm'

const source = readFileSync('src/app/offline-worker.js', 'utf8')
export const scope = 'https://example.test/campus/'
export const surveyBytes = 1001 * 1201 * 2
const survey = new Uint8Array(surveyBytes)
const packedSurvey = gzipSync(survey)
const digest = (bytes) => 'sha256-' + createHash('sha256').update(bytes).digest('base64')

export function release(letter, changes = {}) {
  const revision = letter.repeat(20)
  const content = {
    'index.html': '<html data-release="' + revision + '">',
    'assets/app.js': 'export const app = 1',
    'data/campus.json': '{"campus":1}',
    'data/terrain.json': '{"terrain":1}',
    'data/terrain.packed': gzipSync('packed terrain 1'),
    'data/relief.bin': survey,
    'data/heights.packed': packedSurvey,
    ...changes,
  }
  for (const [path, body] of Object.entries(content)) if (body === null) delete content[path]
  const files = Object.keys(content).sort()
  const integrity = Object.fromEntries(
    files.filter((f) => f !== 'index.html').map((f) => [f, digest(content[f])]),
  )
  return { revision, files, integrity, content }
}

export function host(first) {
  const site = { release: first, rules: {}, asked: [] }
  site.publish = (next, rules = {}) => Object.assign(site, { release: next, rules, asked: [] })
  site.fetch = async (request, init) => {
    const url = new URL(request.url ?? request)
    const path = url.href.slice(scope.length, url.href.length - url.search.length) || 'index.html'
    site.asked.push(path)
    const rule = site.rules[path]
    if (rule === 'stall') return new Promise(() => {})
    if (rule === 'offline' || site.rules['*'] === 'offline') throw TypeError('offline')
    const found = path in site.release.content && typeof rule !== 'number'
    const body = !found ? 'unavailable' : rule === 'corrupt' ? 'corrupt' : site.release.content[path]
    const expected = init?.integrity ?? request.integrity
    if (expected && digest(body) !== expected) throw TypeError('integrity mismatch')
    return new Response(body, { status: found ? 200 : typeof rule === 'number' ? rule : 404 })
  }
  return site
}

export function storage(site) {
  const saved = new Map()
  const address = (key) => key.url ?? key
  function open(name) {
    if (!saved.has(name)) saved.set(name, new Map())
    const entries = saved.get(name)
    return {
      put: async (key, response) => {
        const body = new Uint8Array(await response.arrayBuffer())
        entries.set(address(key), {
          body,
          status: response.status,
          headers: [...response.headers],
        })
      },
      match: async (key) => {
        const hit = entries.get(address(key))
        return hit && new Response(hit.body.slice(), { status: hit.status, headers: hit.headers })
      },
      delete: async (key) => entries.delete(address(key)),
      keys: async () => [...entries.keys()].map((url) => ({ url })),
      // As in browsers, nothing is stored unless every request succeeds.
      async addAll(requests) {
        const responses = await Promise.all(requests.map((r) => site.fetch(r)))
        if (responses.some((r) => !r.ok)) throw TypeError('bad status')
        await Promise.all(requests.map((r, i) => this.put(r, responses[i])))
      },
    }
  }
  return {
    saved,
    open: async (name) => open(name),
    keys: async () => [...saved.keys()],
    delete: async (name) => saved.delete(name),
    match: async (key, { cacheName }) =>
      saved.has(cacheName) ? open(cacheName).match(key) : undefined,
  }
}

export const cacheName = (made, legacy = false) =>
  'caltech-explorer:' + scope + ':' + made.revision + (legacy ? ':raw' : '')
export const paths = (caches, made, legacy) =>
  [...(caches.saved.get(cacheName(made, legacy))?.keys() ?? [])]
    .map((url) => url.slice(scope.length) || 'index.html')
    .sort()

export function worker(made, site, caches, options = {}) {
  const { legacy = false, globals = {}, skipWaiting = async () => {} } = options
  const listeners = {}
  const self = {
    registration: { scope },
    location: { href: scope + 'sw.js' + (legacy ? '?raw' : '') },
    clients: { claim: async () => {} },
    skipWaiting,
    addEventListener: (type, listener) => (listeners[type] = listener),
  }
  const { revision, files, integrity } = made
  runInNewContext(
    `const revision = "${revision}", files = ${JSON.stringify(files)}, integrity = ${JSON.stringify(integrity)}\n${source}`,
    {
      self,
      fetch: site.fetch,
      caches,
      Response,
      Request,
      URL,
      DecompressionStream,
      crypto: webcrypto,
      btoa,
      ...globals,
    },
  )
  const dispatch = async (type, event) => {
    let work
    listeners[type]({ ...event, waitUntil: (promise) => (work = promise) })
    await work
  }
  return {
    install: () => dispatch('install'),
    activate: () => dispatch('activate'),
    async report(data = 'campus-editions') {
      let state
      const source = { url: scope }
      await dispatch('message', {
        data,
        source,
        ports: [{ postMessage: (value) => (state = value) }],
      })
      return { ...state }
    },
    get(path) {
      let response
      listeners.fetch({
        request: { method: 'GET', headers: new Headers(), url: scope + path },
        respondWith: (value) => (response = value),
      })
      return response
    },
  }
}

export async function installed(made, site, caches, options) {
  const next = worker(made, site, caches, options)
  await next.install()
  await next.activate()
  return next
}
