import { describe, expect, test } from 'vitest'
import { createHash, webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { cacheName, host, installed, paths, release, scope, storage, worker } from './offlineHarness.js'

const a = release('a')
// A typical release: the code changes and the survey data does not.
const b = release('b', { 'assets/app.js': null, 'assets/app-2.js': 'export const app = 2' })
const changed = ['assets/app-2.js', 'index.html']
const unchanged = ['data/campus.json', 'data/heights.packed', 'data/terrain.packed']

async function update(rules = {}, { options, damage, next = b } = {}) {
  const site = host(a)
  const caches = storage(site)
  const old = await installed(a, site, caches, options)
  await damage?.(await caches.open(cacheName(a, options?.legacy)), caches)
  site.publish(next, rules)
  const sw = worker(next, site, caches, options)
  return { site, caches, old, sw }
}

// Whatever was copied or downloaded, every saved file is the release's own.
async function exact(caches, made, legacy) {
  const cache = await caches.open(cacheName(made, legacy))
  for (const path of paths(caches, made, legacy)) {
    if (path === '.offline-edition' || path === 'index.html') continue
    const bytes = new Uint8Array(await (await cache.match(scope + path)).arrayBuffer())
    expect('sha256-' + createHash('sha256').update(bytes).digest('base64'), path).toBe(
      made.integrity[path],
    )
  }
}

describe('updating the offline copy', () => {
  test('copies unchanged files from the saved edition instead of downloading them', async () => {
    const { site, caches, sw } = await update()
    await sw.install()
    await sw.activate()
    expect(site.asked.toSorted()).toEqual(changed)
    await exact(caches, b)
    expect(await sw.report()).toMatchObject({
      current: b.revision,
      previous: a.revision,
      repairable: false,
    })
  })

  test('an open older page still loads a file its release never saved', async () => {
    const next = release('b', { 'data/hm.json': '[[0]]' })
    const { sw } = await update({}, { next })
    await sw.install()
    await sw.activate()
    const response = await sw.get('data/hm.json?v=' + a.revision)
    expect(await response.text()).toBe('[[0]]')
  })

  test('a page two releases behind still gets every recording from the host', async () => {
    const recordings = JSON.parse(readFileSync('public/data/events.json', 'utf8')).map(
      ({ id }) => 'data/' + id + '.json',
    )
    const { site, caches, sw } = await update()
    await sw.install()
    await sw.activate()
    const c = release('c', Object.fromEntries(recordings.map((path) => [path, '[[0]]'])))
    site.publish(c)
    const next = await installed(c, site, caches)
    for (const path of recordings) {
      const response = await next.get(path + '?v=' + a.revision)
      expect(await response.text(), path).toBe('[[0]]')
    }
    // Two surveys are still never combined.
    expect((await next.get('data/campus.json?v=' + a.revision)).type).toBe('error')
  })

  test('a browser without DecompressionStream copies the originals', async () => {
    const options = { legacy: true, globals: { DecompressionStream: undefined } }
    const { site, caches, sw } = await update({}, { options })
    await sw.install()
    expect(site.asked.toSorted()).toEqual(changed)
    expect(paths(caches, b, true)).toContain('data/relief.bin')
    expect(paths(caches, b, true)).not.toContain('data/terrain.packed')
    await exact(caches, b, true)
  })

  test.each([
    [
      'corrupted',
      (cache, path) => cache.put(scope + path, new Response('damaged')),
    ],
    ['evicted', (cache, path) => cache.delete(scope + path)],
    [
      'an error page',
      (cache, path) =>
        cache.put(scope + path, new Response('{"campus":1}', { headers: { 'Content-Type': 'text/html' } })),
    ],
  ])('a saved file that is %s is downloaded again', async (_, spoil) => {
    const { site, caches, sw } = await update(
      {},
      { damage: (cache) => spoil(cache, 'data/campus.json') },
    )
    await sw.install()
    expect(site.asked.toSorted()).toEqual([...changed, 'data/campus.json'].toSorted())
    await exact(caches, b)
  })

  test('a damaged newer copy does not hide a good older one', async () => {
    const site = host(a)
    const caches = storage(site)
    await installed(a, site, caches)
    site.publish(b)
    await installed(b, site, caches)
    await (await caches.open(cacheName(b))).put(scope + 'data/campus.json', new Response('damaged'))
    const c = release('c')
    site.publish(c)
    await worker(c, site, caches).install()
    expect(site.asked).not.toContain('data/campus.json')
    await exact(caches, c)
  })

  test.each([
    ['cannot be hashed', { options: { globals: { crypto: undefined } } }],
    [
      'cannot be hashed for one file',
      {
        options: {
          globals: {
            crypto: {
              subtle: {
                digest: (name, bytes) =>
                  bytes.byteLength === 12 ? Promise.reject(Error('no')) : webcrypto.subtle.digest(name, bytes),
              },
            },
          },
        },
      },
    ],
  ])('saved files that %s are downloaded and the update still installs', async (_, setup) => {
    const { site, caches, sw } = await update({}, setup)
    await sw.install()
    expect(site.asked).toContain('data/campus.json')
    await exact(caches, b)
  })

  test('a half-written copy from an interrupted install is never trusted', async () => {
    const { caches, sw } = await update(
      {},
      {
        damage: async (_, caches) => {
          const left = await caches.open(cacheName(b))
          for (const path of [...unchanged, 'assets/app-2.js'])
            await left.put(scope + path, new Response('half'))
        },
      },
    )
    await sw.install()
    await exact(caches, b)
  })

  test.each([503, 'stall', 'corrupt'])(
    'a host that answers %s for unchanged files does not hold the update back',
    async (rule) => {
      const rules = Object.fromEntries(unchanged.map((path) => [path, rule]))
      const { caches, sw } = await update(rules)
      await sw.install()
      await exact(caches, b)
    },
  )

  test.each([503, 'corrupt', 'offline'])(
    'a changed file that is %s still abandons the update and keeps the old copy',
    async (rule) => {
      const { caches, old, sw } = await update({ 'assets/app-2.js': rule })
      await expect(sw.install()).rejects.toThrow()
      expect(await caches.keys()).toEqual([cacheName(a)])
      expect(await old.report()).toMatchObject({ current: a.revision, repairable: false })
    },
  )

  test('a file that did change is downloaded', async () => {
    const next = release('b', { 'data/campus.json': '{"campus":2}' })
    const { site, caches, sw } = await update({}, { next })
    await sw.install()
    expect(site.asked.toSorted()).toEqual(['data/campus.json', 'index.html'])
    await exact(caches, next)
  })
})

test('a waiting release takes over when the page asks', async () => {
  const site = host(a)
  const caches = storage(site)
  let asked = 0
  const sw = worker(a, site, caches, { skipWaiting: async () => void asked++ })
  await sw.report('campus-activate')
  expect(asked).toBe(1)
})
