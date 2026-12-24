import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { Batch } from '../src/build'
import { details, signSize } from '../src/campus'

const data = JSON.parse(readFileSync('public/data/campus.json'))
const painted = []
beforeAll(() => {
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = {}
      const context = new Proxy({}, {
        get: (target, key) => key in target ? target[key] : (...args) => {
          if (key === 'fillText') painted.push({ canvas, font: target.font, args })
          return { addColorStop() {}, width: 0, data: new Uint8ClampedArray(4) }
        },
      })
      return Object.assign(canvas, { getContext: () => context })
    },
  })
})
afterAll(() => vi.unstubAllGlobals())

// Every campus sign is a plane with its own painted canvas. The Baxter, Ramo
// and Caltech Hall nameplates have painters of their own.
const elsewhere = /BAXTER|C A L T E C H|Ramo/
function signs(compact) {
  painted.length = 0
  const scene = new T.Scene()
  // Furniture and contacts are recorded elsewhere. Only the signs matter here.
  const steps = {
    add() {},
    bench() {},
    contacts: { box() {}, circle() {} },
    chairs: [],
    shrubs: [],
    blooms: [],
  }
  details(scene, new Batch(steps, []), () => 0, data, new Batch(steps, []), compact)
  const theirs = new Set(painted.filter((p) => elsewhere.test(p.args[0])).map((p) => p.canvas))
  const drawn = new Set(painted.map((p) => p.canvas).filter((c) => !theirs.has(c)))
  return scene.children.filter((m) => m.geometry?.type === 'PlaneGeometry' && drawn.has(m.material.map?.image))
}

test('a sign texture follows the width of its sign, up to the old 1536', () => {
  expect(signSize(14.98, 0.54, false)).toEqual({ width: 1536, height: 55 })
  expect(signSize(2.48, 0.28, false)).toEqual({ width: 953, height: 107 })
  expect(signSize(2.48, 0.28, true)).toEqual({ width: 635, height: 72 })
  // The smallest plates are read from closest, and cost little.
  expect(signSize(0.668, 0.211, false)).toEqual({ width: 512, height: 162 })
  expect(signSize(0.668, 0.211, true)).toEqual({ width: 384, height: 121 })
  // A tall plate keeps the shape of the old 1536 by 512 canvas.
  expect(signSize(0.5, 1, false)).toEqual({ width: 512, height: 171 })
})

test.each([[false, 384, 512], [true, 256, 384]])('every campus sign is painted at its own size (compact %s)', (compact, density, least) => {
  const all = signs(compact)
  expect(all.length).toBeGreaterThan(80)
  for (const { geometry, material } of all) {
    const { width: w, height } = geometry.parameters
    const canvas = material.map.image
    expect(canvas).toMatchObject(signSize(w, height, compact))
    expect(canvas.width).toBeLessThanOrEqual(Math.min(1536, Math.max(least, Math.ceil(w * density))))
  }
  // The lettering keeps its place and share of the canvas.
  for (const { canvas, font, args: [, x, y, maxWidth] } of painted.filter((p) => all.some((m) => m.material.map.image === p.canvas))) {
    expect(x).toBe(canvas.width / 2)
    expect(y).toBeCloseTo(canvas.height * 0.54)
    expect(maxWidth).toBeCloseTo(canvas.width * 0.9375)
    expect(font).toBe('bold ' + Math.round(0.61 * canvas.height) + 'px sans-serif')
  }
})
