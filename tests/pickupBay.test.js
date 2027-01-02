import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Box3, Raycaster, Vector3 } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { roomKit } from '../src/interiors/roomKit'
import { island, market } from '../src/world/hameetman/market'

let k
beforeEach(() => {
  stubRoomCanvas()
  k = roomKit(51, { smallParts: true })
  k.drum = vi.fn(k.drum)
  k.box = vi.fn(k.box)
  market(k)
})
afterEach(() => {
  k.dispose()
  vi.unstubAllGlobals()
})

test('two framed bays sit inside the white pickup cabinet, behind the worktop edge', () => {
  k.finish()
  k.assembly.updateMatrixWorld()
  for (const z of [1.51, 3.24]) {
    const edge = new Raycaster(new Vector3(1, .82, z), new Vector3(1, 0, 0))
    const hits = edge.intersectObjects(k.assembly.children)
    expect(hits[0].point.x).toBeGreaterThanOrEqual(island.front - .005)
    const glass = hits.find(h => h.object.material.transparent)
    expect(glass).toBeDefined()
    expect(hits.find(h => !h.object.material.transparent).point.x).toBeGreaterThan(glass.point.x + .14)
    for (const y of [.32, .975]) {
      edge.ray.origin.y = y
      expect(edge.intersectObjects(k.assembly.children)[0].point.x).toBeCloseTo(island.front, 3)
    }
  }
})

test('the nearer shelf holds stacks of dishes, the other has packaged drinks at shelf level', () => {
  const props = k.drum.mock.calls.filter(([x,y]) => x > 1.48 && x < 1.95 && y > .42 && y < .89)
  const bowls = props.filter(([,,z,w,h]) => z > .8 && z < 2.24 && w > .135 && h < .05)
  const drinks = props.filter(([,,z,w,h]) => z > 2.48 && z < 4 && w > .063 && h > .165)
  expect(bowls.length).toBeGreaterThanOrEqual(6)
  expect(drinks.length).toBeGreaterThanOrEqual(6)
  for (const [x, y, z, w, h] of drinks) {
    const base = k.box.mock.calls.find(([cx, cy, cz, width, height, depth]) =>
      Math.abs(cz - z) < depth / 2 && Math.abs(x - cx) < width / 2 && Math.abs(y - h / 2 - cy - height / 2) < .002)
    expect(base).toBeDefined()
    expect(x - w / 2).toBeGreaterThan(island.front + .013)
  }
})

test('the printed pickup card attaches to the glass before the handoff board', () => {
  const card = k.assembly.children.find(o => o.isMesh && o.position.y > 1.3 &&
    o.position.x > island.front && o.position.x < 1.7 && o.position.z > .3 && o.position.z < .8)
  expect(card).toBeDefined()
  const { min, max } = new Box3().setFromObject(card)
  expect(max.z).toBeLessThan(.815)
  expect(min.y).toBeGreaterThan(1.25)
  expect(max.y).toBeLessThan(1.65)
  const pane = k.box.mock.calls.find(([x,, ,w,h,,,finish]) =>
    Math.abs(x - card.position.x) < .016 && w < .02 && h > .45 && finish === 'glass')
  expect(pane).toBeDefined()
  expect(pane[2] + pane[5] / 2).toBeLessThan(.815)
  expect(pane[2] + pane[5] / 2).toBeGreaterThan(max.z)
})

test('the white fascia reaches the underside of the slab across both openings', () => {
  const boxes = k.box.mock.calls
  const slab = boxes.find(([x, , , w,, d]) => x === 2 && w > .8 && d > 5.8)
  const underside = slab[1] - slab[4] / 2
  for (const x of [1.635, 2.15]) {
    const cabinet = boxes.find(([cx, y,, w, h, d]) => Math.abs(cx - x) < w / 2 &&
      d > 5.7 && y < underside && y + h / 2 > .98)
    expect(cabinet[1] + cabinet[4] / 2).toBeGreaterThanOrEqual(underside)
  }
})
