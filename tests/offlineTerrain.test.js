import { gzipSync } from 'node:zlib'
import { describe, expect, test } from 'vitest'
import { cacheName, host, installed, paths, release, scope, storage, worker } from './offlineHarness.js'

const text = async (response) => (await response).text()
const v = (path, made) => path + '?v=' + made.revision
const a = release('a')

describe('the packed terrain in the offline copy', () => {
  test('a modern browser saves only the packed terrain and survey', async () => {
    const site = host(a)
    const caches = storage(site)
    const sw = await installed(a, site, caches)
    expect(paths(caches, a)).toEqual(
      ['.offline-edition', 'assets/app.js', 'data/campus.json', 'data/heights.packed', 'data/terrain.packed', 'index.html'],
    )
    expect(site.asked).not.toContain('data/terrain.json')
    expect(await sw.report()).toMatchObject({ current: a.revision, repairable: false })
  })

  test.each([
    ['sw.js?raw', { legacy: true, globals: { DecompressionStream: undefined } }],
    ['a worker without DecompressionStream', { globals: { DecompressionStream: undefined } }],
  ])('%s saves the original files and answers 204 for the packed ones', async (_, options) => {
    const site = host(a)
    const caches = storage(site)
    const sw = await installed(a, site, caches, options)
    const saved = paths(caches, a, options.legacy)
    expect(saved).toContain('data/terrain.json')
    expect(saved).toContain('data/relief.bin')
    expect(saved).not.toContain('data/terrain.packed')
    expect(saved).not.toContain('data/heights.packed')
    expect((await sw.get(v('data/terrain.packed', a))).status).toBe(204)
    expect(await sw.report()).toMatchObject({ current: a.revision, repairable: false })
  })

  test('repair still saves readable originals after eviction removes both grids and the marker', async () => {
    const site = host(a)
    const caches = storage(site)
    const sw = await installed(a, site, caches, { globals: { DecompressionStream: undefined } })
    const cache = await caches.open(cacheName(a))
    for (const key of ['.offline-edition', 'data/relief.bin', 'data/terrain.json'])
      expect(await cache.delete(scope + key)).toBe(true)
    expect(await sw.report('campus-repair')).toMatchObject({ current: a.revision, repairable: false })
    const saved = paths(caches, a)
    expect(saved).toContain('data/relief.bin')
    expect(saved).toContain('data/terrain.json')
    expect(saved).not.toContain('data/heights.packed')
    expect(saved).not.toContain('data/terrain.packed')
    expect(await text(sw.get(v('data/terrain.json', a)))).toBe(a.content['data/terrain.json'])
    const survey = await sw.get(v('data/relief.bin', a))
    expect((await survey.arrayBuffer()).byteLength).toBe(a.content['data/relief.bin'].length)
  })

  test.each([
    ['missing', { 'data/heights.packed': 404 }, {}, 'data/relief.bin'],
    ['malformed', {}, { 'data/heights.packed': gzipSync('not a survey') }, 'data/relief.bin'],
    ['readable', { 'data/relief.bin': 503 }, {}, 'data/heights.packed'],
  ])('when both the record and survey are lost, repair checks the %s packed copy', async (_, rules, changes, kept) => {
    const edition = release('b', changes)
    const site = host(edition)
    site.publish(edition, rules)
    const caches = storage(site)
    const sw = await installed(edition, site, caches)
    const cache = await caches.open(cacheName(edition))
    for (const path of ['.offline-edition', kept]) expect(await cache.delete(scope + path)).toBe(true)
    const asked = site.asked.length
    expect(await sw.report()).toMatchObject({ repairable: true })
    expect(site.asked).toHaveLength(asked)
    expect(await sw.report('campus-repair')).toMatchObject({ current: edition.revision, repairable: false })
    const saved = paths(caches, edition).filter((k) => /heights|relief/.test(k))
    expect(saved).toEqual([kept])
    site.publish(edition, { '*': 'offline' })
    const response = await sw.get(v(kept, edition))
    expect(Buffer.from(await response.arrayBuffer()).equals(Buffer.from(edition.content[kept]))).toBe(true)
  })

  test('another tab cannot announce a survey ready before decompression has succeeded', async () => {
    const edition = release('b', { 'data/heights.packed': gzipSync('incomplete') })
    const site = host(edition)
    const caches = storage(site)
    const sw = await installed(edition, site, caches)
    const cache = await caches.open(cacheName(edition))
    for (const path of ['.offline-edition', 'data/relief.bin']) await cache.delete(scope + path)
    site.publish(edition, { 'data/relief.bin': 503 })

    // Observe the cache exactly when another tab could first read a candidate.
    const open = caches.open
    const reports = []
    caches.open = async (name) => {
      const target = await open(name)
      return {
        ...target,
        async put(key, response) {
          await target.put(key, response)
          if (key === scope + 'data/heights.packed') reports.push(await sw.report())
        },
      }
    }
    const result = await sw.report('campus-repair')
    expect(reports.filter((status) => status.current)).toEqual([])
    expect(result.repairable).toBe(true)
    expect(paths(caches, edition)).not.toContain('data/heights.packed')
    site.publish(edition)
    expect(await sw.report('campus-repair')).toMatchObject({ current: edition.revision })
    expect(paths(caches, edition)).toContain('data/relief.bin')
  })

  test.each([404, 503, 'corrupt'])('a packed terrain that is %s falls back to the verified original', async (rule) => {
    const site = host(a)
    site.publish(a, { 'data/terrain.packed': rule })
    const caches = storage(site)
    const sw = await installed(a, site, caches)
    expect(paths(caches, a)).toContain('data/terrain.json')
    expect(paths(caches, a)).not.toContain('data/terrain.packed')
    expect(paths(caches, a)).toContain('data/heights.packed')
    expect((await sw.get(v('data/terrain.packed', a))).status).toBe(204)
    expect(await text(sw.get(v('data/terrain.json', a)))).toBe(a.content['data/terrain.json'])
    expect(await sw.report()).toMatchObject({ current: a.revision, repairable: false })
  })

  test('without either terrain file the update is abandoned and the old copy is kept', async () => {
    const site = host(a)
    const caches = storage(site)
    const old = await installed(a, site, caches)
    const b = release('b', { 'data/terrain.json': '{"terrain":2}', 'data/terrain.packed': 'two' })
    site.publish(b, { 'data/terrain.packed': 503, 'data/terrain.json': 'corrupt' })
    await expect(worker(b, site, caches).install()).rejects.toThrow()
    expect(await caches.keys()).toEqual([cacheName(a)])
    expect(await old.report()).toMatchObject({ current: a.revision, repairable: false })
  })

  test('a stalled download leaves the old release serving', async () => {
    const site = host(a)
    const caches = storage(site)
    const old = await installed(a, site, caches)
    const b = release('b', { 'data/terrain.packed': 'two' })
    site.publish(b, { 'data/terrain.packed': 'stall' })
    let settled = false
    worker(b, site, caches).install().finally(() => (settled = true))
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(settled).toBe(false)
    expect(await text(old.get(v('data/campus.json', a)))).toBe(a.content['data/campus.json'])
    expect(await text(old.get(''))).toBe(a.content['index.html'])
  })

  test('an evicted packed terrain is never replaced by another release, and repair restores it', async () => {
    const site = host(a)
    const caches = storage(site)
    const sw = await installed(a, site, caches)
    await (await caches.open(cacheName(a))).delete(scope + 'data/terrain.packed')
    expect(await sw.report()).toMatchObject({ repairable: true })
    site.publish(release('b', { 'data/terrain.packed': 'two' }))
    await expect(sw.get(v('data/terrain.packed', a))).rejects.toThrow('integrity')
    expect(await sw.report('campus-repair')).toMatchObject({ repairable: true })
    expect(paths(caches, a)).not.toContain('data/terrain.packed')
    site.publish(a)
    expect(await sw.report('campus-repair')).toMatchObject({ current: a.revision, repairable: false })
  })

  test.each([
    ['packed', {}, 'data/terrain.packed'],
    ['original', { 'data/terrain.packed': 404 }, 'data/terrain.json'],
  ])('a lost edition record keeps the %s terrain that was stored', async (_, rules, kept) => {
    const site = host(a)
    site.publish(a, rules)
    const caches = storage(site)
    const sw = await installed(a, site, caches)
    await (await caches.open(cacheName(a))).delete(scope + '.offline-edition')
    expect(await sw.report()).toMatchObject({ current: a.revision, repairable: false })
    expect(paths(caches, a)).toContain(kept)
  })

  test('an edition saved before packed terrain stays usable through the update', async () => {
    const before = release('a', { 'data/terrain.packed': null })
    const site = host(before)
    const caches = storage(site)
    await installed(before, site, caches)
    const b = release('b')
    site.publish(b)
    const sw = await installed(b, site, caches)
    expect(await sw.report()).toMatchObject({ current: b.revision, previous: before.revision })
    expect(await text(sw.get(v('data/terrain.json', before)))).toBe(before.content['data/terrain.json'])
    expect(await text(sw.get('?restore=previous'))).toBe(before.content['index.html'])
    expect(paths(caches, b)).toContain('data/terrain.packed')
    expect(paths(caches, b)).not.toContain('data/terrain.json')
  })
})
