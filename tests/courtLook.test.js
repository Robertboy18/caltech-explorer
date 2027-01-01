import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { Color } from 'three'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { courts, paintTennis, sites } from '../src/world/athletics/tennis'
import { tennis } from '../src/world/athletics/courtModels'
import { oval } from '../src/world/athletics/athletics'
import { shelter } from '../src/world/athletics/courtShelter'
import { grid } from './terrainFixture'

const ground = grid.elevation
const athletics = sites[1]
const divider = athletics.x + athletics.w / athletics.cols
const rows = [0, 1, 2, 3].map((j) => athletics.z + (athletics.d / athletics.rows) * (j + 0.5))
const hsl = (c) => new Color(c).getHSL({}, 'srgb')

let contacts, batch, mesh, posts
beforeAll(() => {
  const context = { beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  contacts = createContacts()
  batch = new Batch({ contacts, bench() {} }, [])
  const spy = vi.spyOn(batch, 'cyl')
  tennis({ add: (m) => (mesh = m) }, batch, ground)
  // Mocks are cleared between tests, so keep the calls made while building.
  posts = [...spy.mock.calls]
})
afterAll(() => vi.unstubAllGlobals())

function vertices(color, keep) {
  const want = new Color(color)
  const found = []
  for (let i = 0; i < batch.count; i++) {
    const [x, y, z] = batch.p.subarray(3 * i, 3 * i + 3)
    const [r, g, b] = batch.c.subarray(3 * i, 3 * i + 3)
    if (Math.hypot(r - want.r, g - want.g, b - want.b) < 1e-4 && keep(x, y, z))
      found.push([x, y, z])
  }
  return found
}

describe('Athletics court surfaces', () => {
  test('the playing courts are dusty pink on a neutral grey surround', () => {
    const apron = hsl(athletics.apron),
      paint = hsl(athletics.paint)
    expect(apron.s).toBeLessThan(0.08)
    expect(apron.l).toBeGreaterThan(0.5)
    // Rose rather than terracotta: a hue between magenta and red.
    expect(paint.h).toBeGreaterThan(0.89)
    expect(paint.h).toBeLessThan(0.98)
    expect(paint.s).toBeLessThan(0.5)
  })

  test('both tones reach the ground drawing and the court overlay', () => {
    const fills = []
    const ctx = {
      save() {},
      restore() {},
      translate() {},
      strokeRect() {},
      fillRect(x, y, w) {
        fills.push([this.fillStyle, w])
      },
    }
    paintTennis(ctx, false)
    const eight = courts.filter((c) => c.site === athletics)
    expect(fills.filter(([f, w]) => f === athletics.apron && w > 18)).toHaveLength(eight.length)
    expect(fills.filter(([f, w]) => f === athletics.paint && w < 11)).toHaveLength(eight.length)
    for (const { x, z } of eight)
      expect(
        vertices(athletics.paint, (u, y, v) => Math.abs(u - x) < 6 && Math.abs(v - z) < 13).length,
      ).toBeGreaterThanOrEqual(6)
  })
})

describe('court shelters', () => {
  test('each court pair shares one orange roof with white lettering on both faces', () => {
    for (const z of rows) {
      const y = ground(divider, z)
      const near = (x, h, v) =>
        Math.abs(x - divider) < shelter.width / 2 + 0.05 &&
        Math.abs(v - z) <= shelter.length / 2 + 0.05 &&
        h - y > shelter.eave - 0.2 &&
        h - y < shelter.ridge + 0.05
      const roof = vertices('#c4602f', near)
      expect(Math.max(...roof.map((p) => p[2])) - Math.min(...roof.map((p) => p[2]))).toBeCloseTo(
        shelter.length,
        1,
      )
      for (const side of [-1, 1]) {
        const ink = vertices('#fff6e8', (x, h, v) => near(x, h, v) && (x - divider) * side > 0.2)
        expect(ink.length).toBeGreaterThan(60)
      }
    }
  })

  test('the shelter posts are solid and the roof clears a walker', () => {
    for (const z of rows) {
      const y = ground(divider, z)
      expect(contacts.hits(divider, z + 3.4, 0.1, y + 0.2, y + 1.7)).toBe(true)
      expect(contacts.hits(divider + 0.7, z + 2.4, 0.2, y + 0.2, y + 2)).toBe(false)
      expect(contacts.hits(divider + 0.7, z + 2.4, 0.2, y + 2.4, y + 2.8)).toBe(true)
    }
  })
})

describe('throwing cage', () => {
  // Offsets along and across the slightly turned field.
  const [cx, cz, angle] = oval
  const caged = (x, z) => {
    const u = (x - cx) * Math.cos(angle) + (z - cz) * Math.sin(angle),
      v = -(x - cx) * Math.sin(angle) + (z - cz) * Math.cos(angle)
    return u > -70.5 && u < -58 && v > -3.8 && v < 6.9
  }

  test('the poles are bright galvanized steel', () => {
    const tall = posts.filter(([x, , z, r, h]) => caged(x, z) && r < 0.08 && h > 6)
    expect(tall.length).toBe(10)
    for (const [, , , , , color] of tall) expect(hsl(color).l).toBeGreaterThan(0.7)
  })

  test('the net hangs in upright squares, not chain link diamonds', () => {
    const { position: p, uv } = mesh.geometry.attributes
    let checked = 0
    for (let j = 0; j < p.count; j += 3) {
      const ids = [j, j + 1, j + 2]
      if (!ids.every((i) => caged(p.getX(i), p.getZ(i)))) continue
      const height = ids.map((i) => p.getY(i) - ground(p.getX(i), p.getZ(i)))
      if (Math.max(...height) < 6) continue
      for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
        const i = ids[a],
          k = ids[b]
        const du = uv.getX(k) - uv.getX(i),
          dv = uv.getY(k) - uv.getY(i)
        const upright = Math.hypot(p.getX(k) - p.getX(i), p.getZ(k) - p.getZ(i)) < 1e-3
        const level = Math.abs(height[b] - height[a]) < 1e-3
        // u - v follows the run of the net and u + v follows its height.
        if (upright) expect(du - dv).toBeCloseTo(0, 3)
        if (level) expect(du + dv).toBeCloseTo(0, 3)
        if (upright || level) checked++
      }
    }
    // Nine bays, each with two upright and two level edges.
    expect(checked).toBe(36)
  })
})
