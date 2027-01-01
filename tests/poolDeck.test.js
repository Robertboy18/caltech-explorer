import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { Color } from 'three'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { lamps } from '../src/engine/lighting'
import { inside } from '../src/engine/polygons'
import { aquatics, lanes } from '../src/world/athletics/aquatics'
import { canopies, canopy } from '../src/world/athletics/poolCanopies'
import { deckY } from '../src/world/athletics/poolRail'
import { umbrellaOrange } from '../src/world/grounds/commons'
import { grid } from './terrainFixture'
import data from '../public/data/campus.json'

const ground = grid.elevation
const half = canopy.width / 2
const corners = ([x, z]) =>
  [-1, 1].flatMap((i) => [-1, 1].map((j) => [x + i * half, z + j * half]))

let contacts, batch, objects
beforeAll(() => {
  const ctx = new Proxy({}, { get: (o, k) => o[k] ?? (() => {}) })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  contacts = createContacts()
  batch = new Batch({ contacts, shrubs: [] }, [])
  objects = []
  aquatics({ add: (m) => objects.push(m) }, batch, ground, () => {})
})
afterAll(() => vi.unstubAllGlobals())

describe('pool deck canopies', () => {
  test('thirteen stand on the deck, clear of the water, walls and each other', () => {
    expect(canopies).toHaveLength(13)
    const walls = data.buildings.filter((b) => ['001', '003'].includes(b.code)).map((b) => b.p)
    for (const [i, at] of canopies.entries()) {
      const [x, z] = at
      for (const [u, v] of corners(at)) {
        expect(walls.some((p) => inside(p, u, v)), String(at)).toBe(false)
        expect(u).toBeGreaterThan(-173.5)
        expect(u).toBeLessThan(-114.4)
        expect(v).toBeLessThan(449.6)
      }
      // The two 18.36 m basins and their coping, centred on z = 429.15.
      for (const [pool] of lanes) {
        const beside = Math.abs(x - pool) > 9.48 + half
        const beyond = Math.abs(z - 429.15) > 11.73 + half
        expect(beside || beyond, String(at)).toBe(true)
      }
      // The two lifeguard umbrellas keep their own ground.
      for (const u of [-145, -122])
        expect(Math.max(Math.abs(x - u), Math.abs(z - 445.8))).toBeGreaterThan(half + 1.48)
      for (const [u, v] of canopies.slice(i + 1))
        expect(Math.max(Math.abs(x - u), Math.abs(z - v))).toBeGreaterThan(canopy.width)
    }
  })

  test('no leg runs through the chairs along the Brown wall', () => {
    // brownFront stands its chairs from x = -115.47 out from that wall.
    for (const [x] of canopies)
      if (x > -130 && x + half > -118.5) expect(x + half - canopy.inset).toBeLessThan(-115.55)
  })

  test('orange pyramid roofs share the deck batch', () => {
    const want = new Color(umbrellaOrange)
    for (const [x, z] of canopies) {
      let peak = 0
      for (let i = 0; i < batch.count; i++) {
        const [u, y, v] = batch.p.subarray(3 * i, 3 * i + 3)
        const [r, g, b] = batch.c.subarray(3 * i, 3 * i + 3)
        if (Math.hypot(r - want.r, g - want.g, b - want.b) > 1e-4) continue
        if (Math.abs(u - x) <= half + 0.01 && Math.abs(v - z) <= half + 0.01)
          peak = Math.max(peak, y - deckY)
      }
      expect(peak).toBeCloseTo(canopy.apex, 2)
    }
  })

  test('legs and roofs are solid while the shade beneath stays open', () => {
    for (const [x, z] of canopies) {
      const leg = half - canopy.inset
      expect(contacts.hits(x + leg, z + leg, 0.08, deckY + 0.4, deckY + 1.7)).toBe(true)
      expect(contacts.hits(x, z, 0.3, deckY + 0.4, deckY + 1.9)).toBe(false)
      expect(contacts.hits(x, z, 0.3, deckY + 2.5, deckY + 2.9)).toBe(true)
    }
  })
})

test('the pool water darkens after dusk and keeps a dim reflection of the sky', () => {
  const pools = objects.filter((m) => m.material.isMeshLambertMaterial)
  expect(pools).toHaveLength(2)
  for (const { material } of pools) {
    const shader = {
      uniforms: {},
      vertexShader: '#include <begin_vertex>',
      fragmentShader: '#include <color_fragment>\n#include <opaque_fragment>',
    }
    material.onBeforeCompile(shader)
    expect(shader.uniforms.night).toBe(lamps.night)
    expect(shader.fragmentShader).toContain('uniform float night')
    expect(shader.fragmentShader).toContain('diffuseColor.rgb*=mix(1.,.3,night)')
    expect(shader.fragmentShader).toMatch(/outgoingLight\+=night\*vec3\([^)]*\)[^;]*;\s*#include <opaque_fragment>/)
  }
})
