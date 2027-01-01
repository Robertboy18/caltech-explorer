// Arrays that only the build reads must not stay reachable through closures.
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import campus from '../public/data/campus.json'
import { Batch } from '../src/engine/build'
import { tileMesh } from '../src/engine/distance'
import { finishTable } from '../src/materials/finishTable'
import { terrainBuffers, terrainGrid } from '../src/engine/terrainGrid'
import { parkCars } from '../src/world/grounds/motorcourt'
import { bridgeDeck, groundMesh, terrainSampler } from '../src/world/grounds/relief'
import { mappedStairs, stepIndex, walkingSurface } from '../src/gameplay/stairs'

setFlagsFromString('--expose-gc')
const gc = runInNewContext('gc')
// A WeakRef holds its target until the current job ends.
async function collected(ref) {
  await new Promise((done) => setTimeout(done))
  gc()
  return ref.deref() === undefined
}

beforeAll(() => {
  const context = new Proxy({}, { get: (target, key) => target[key] ?? (() => ({ addColorStop() {} })) })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
})
afterAll(() => vi.unstubAllGlobals())

test('distance tiles do not keep the index they were cut from', async () => {
  const scene = new T.Scene()
  function cut() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3))
    g.setIndex(new T.BufferAttribute(new Uint32Array([0, 1, 2, 0, 1, 2]), 1))
    // One trimmed face, so the tile gets a distance range closure.
    g.userData.trim = [3, 6]
    tileMesh(scene, new T.Mesh(g), 10)
    return new WeakRef(g.index.array)
  }
  const source = cut()
  expect(scene.children[0].userData.range).toBeTypeOf('function')
  expect(await collected(source)).toBe(true)
})

test('parking keeps no hold on the ground index once the build lets go', async () => {
  const scene = new T.Scene()
  let grid
  function park() {
    const axis = (from, to) => Array.from({ length: (to - from) / 8 + 1 }, (_, i) => from + 8 * i)
    grid = terrainGrid(terrainBuffers(axis(-400, 400), axis(-400, 600), () => 0))
    parkCars(scene, Batch, grid, { value: null }, { value: 0 })
    return new WeakRef(grid.index)
  }
  const index = park()
  expect(scene.children.length).toBeGreaterThan(0)
  grid.index = null
  expect(await collected(index)).toBe(true)
})

test('a released builder lets go of the corners it shared away', async () => {
  const b = new Batch()
  b.box(0, 0, 0, 2, 2, 2, '#847360')
  const { geometry } = b.mesh(finishTable())
  const loose = new WeakRef(b.p)
  expect(geometry.attributes.position.array).not.toBe(b.p)
  b.release()
  expect(await collected(loose)).toBe(true)
})

test('the walking surface keeps no hold on the height survey', async () => {
  let walk
  function build() {
    // Read afresh: an imported module would keep the survey alive by itself.
    const terrain = JSON.parse(readFileSync('public/data/terrain.json', 'utf8'))
    terrain.relief = new Int16Array(readFileSync('public/data/relief.bin').buffer)
    const survey = terrainSampler(terrain, campus)
    const grid = terrainGrid(groundMesh(survey))
    const steps = stepIndex()
    const builder = { steps, box() {}, cyl() {}, tread: (...args) => steps.add(...args) }
    mappedStairs(builder, campus, survey, grid.elevation)
    walk = walkingSurface(survey, grid.elevation, steps)
    return new WeakRef(terrain.relief)
  }
  const relief = build()
  expect(await collected(relief)).toBe(true)
  // The bridge over the lower basin keeps its curved deck.
  expect(walk(-32.5, 92)).toBe(bridgeDeck(92))
})
