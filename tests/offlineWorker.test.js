import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import config from '../vite.config.js'

const source = readFileSync('src/app/offline-worker.js', 'utf8')
const scope = 'https://example.test/campus/'
const revision = 'a'.repeat(20)
const files = ['index.html', 'assets/app.js', 'data/events.json', 'data/relief.bin', 'data/heights.packed']

// Safari 16 and Firefox before 115 run service workers without the static
// Response.json(). A throw during install leaves returning visitors on the
// release they already have, with no message.
class EarlierResponse extends Response {}
Object.defineProperty(EarlierResponse, 'json', { value: undefined })

function storage(fetch) {
  const saved = new Map()
  const address = (key) => key.url ?? key
  function open(name) {
    if (!saved.has(name)) saved.set(name, new Map())
    const entries = saved.get(name)
    return {
      put: async (key, response) => void entries.set(address(key), response),
      match: async (key) => entries.get(address(key))?.clone(),
      delete: async (key) => entries.delete(address(key)),
      keys: async () => [...entries.keys()].map((url) => ({ url })),
      async addAll(requests) {
        for (const request of requests) entries.set(address(request), await fetch(request))
      },
    }
  }
  return {
    open: async (name) => open(name),
    keys: async () => [...saved.keys()],
    delete: async (name) => saved.delete(name),
    match: async (key, { cacheName }) => (saved.has(cacheName) ? open(cacheName).match(key) : undefined),
  }
}

test.each(['', '?raw'])('an earlier browser installs and reports a complete offline copy with sw.js%s', async (query) => {
  const listeners = {}
  const fetch = async (request) => {
    const { pathname } = new URL(request.url ?? request)
    if (pathname.endsWith('.packed')) return new EarlierResponse(null, { status: 404 })
    if (pathname.endsWith('.bin')) return new EarlierResponse(new Uint8Array(1001 * 1201 * 2))
    return new EarlierResponse('<html data-release="' + revision + '">')
  }
  const self = {
    registration: { scope },
    location: { href: scope + 'sw.js' + query },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
    addEventListener: (type, listener) => (listeners[type] = listener),
  }
  runInNewContext(
    `const revision = "${revision}", files = ${JSON.stringify(files)}, integrity = {}\n${source}`,
    { self, fetch, caches: storage(fetch), Response: EarlierResponse, Request, URL, DecompressionStream },
  )
  const dispatch = async (type, event) => {
    let work
    listeners[type]({ ...event, waitUntil: (promise) => (work = promise) })
    await work
  }
  await dispatch('install')
  await dispatch('activate')
  let state
  await dispatch('message', { data: 'campus-editions', ports: [{ postMessage: (value) => (state = value) }] })
  expect(state).toMatchObject({ current: revision, repairable: false })
})

test('the offline copy holds every recording the earthquake replay offers', () => {
  const plugin = config.plugins.find((p) => p.name === 'offline-campus')
  let built
  plugin.generateBundle.handler.call(
    { emitFile: (file) => (built = file.source) },
    {},
    { 'index.html': { source: '<html lang="en">' } },
  )
  const saved = JSON.parse(built.match(/, files = (\[.*?\])/)[1])
  for (const { id } of JSON.parse(readFileSync('public/data/events.json', 'utf8')))
    expect(saved).toContain('data/' + id + '.json')
})
