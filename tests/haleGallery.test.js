import campus from '../public/data/campus.json'
import { cartFits } from '../src/gameplay/navigation/drive'
import { bikeRadius } from '../src/gameplay/motion'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { beforeAll, expect, test, vi } from 'vitest'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import * as plan from '../src/world/hall/galleryPlan'
import { mallArcade, mallBarrier } from '../src/world/hall/mall'
import { stepIndex } from '../src/gameplay/stairs'

const { center, z0, level, pitch, radius, spring } = plan
const crown = spring + radius

let boxes, batch, steps

beforeAll(() => {
  steps = Object.assign(stepIndex(), {
    contacts: createContacts(), bench() {}, shrubs: [], blooms: [], chairs: [],
  })
  batch = new Batch(steps, [])
  const box = vi.spyOn(batch, 'box')
  mallArcade(batch)
  boxes = box.mock.calls
})

test('two arcade walls carry a gallery which can be walked along', () => {
  const [front, back] = plan.walls
  expect(front[1] - front[0]).toBeLessThan(0.7)
  expect(back[0] - front[1]).toBeGreaterThan(1.5)
  // Piers are .64 wide and one stands at each bay line in both walls.
  for (const [north, south] of plan.walls) {
    const shafts = boxes.filter(([, , z, w, h]) =>
      w === 0.64 && h > 3 && Math.abs(z - z0 - (north + south) / 2) < 0.01)
    expect(shafts).toHaveLength(8)
  }
  const pier = center + pitch / 2
  expect(mallBarrier(pier, z0 + (front[0] + front[1]) / 2, 0, 0.23)).toBe(true)
  expect(mallBarrier(pier, z0 + (back[0] + back[1]) / 2, 0, 0.23)).toBe(true)
  for (let x = center - 12.5; x <= center + 12.5; x += 0.25) {
    // Only the bust stands in the way along the gallery.
    expect(mallBarrier(x, z0 + 0.3, 0, 0.23), String(x)).toBe(false)
  }
  // The ceiling closes the space overhead, and the ends stay shut.
  expect(mallBarrier(center, z0 + 0.3, crown + 0.5, 0.23)).toBe(true)
  expect(mallBarrier(center + 13.6, z0 + 0.3, 0, 0.23)).toBe(true)
})

test('a tall plain wall stands above the arches', () => {
  expect(plan.top - crown).toBeGreaterThan(1.5)
  expect(plan.top - crown).toBeLessThan(2)
  const highest = Math.max(...boxes.map(([, y, , , h]) => y + h / 2))
  expect(highest - level).toBeCloseTo(plan.top, 5)
})

test('dark timbers span the gallery above the crowns, several to a bay', () => {
  // Other arcades use the same stain, so keep to this one.
  const timbers = boxes.filter((box) => box[6] === '#50311f' && Math.abs(box[2] - z0) < 2)
  expect(timbers.length).toBeGreaterThanOrEqual(27)
  for (const [, y, z, , h, d] of timbers) {
    expect(y - h / 2 - level).toBeGreaterThan(crown)
    expect(z - d / 2 - z0).toBeLessThanOrEqual(plan.walls[0][1])
    expect(z + d / 2 - z0).toBeGreaterThanOrEqual(plan.walls[1][0])
  }
})

test('every bay but the two stair bays is railed across the front', () => {
  expect(plan.guardBays.map((x) => Math.round((x - center) / pitch))).toEqual([-3, -1, 0, 1])
  for (const x of plan.guardBays) {
    expect(steps.solids.hits(x, plan.guard.z, 0.02, 1.5, 1.85), String(x)).toBe(true)
  }
  for (const bay of [-2, 2])
    expect(steps.solids.hits(center + bay * pitch, plan.guard.z, 0.5, 1.5, 2.1)).toBe(false)
  // The rail stands in front of the bust, which stays between the walls.
  expect(plan.guard.z).toBeLessThan(plan.hale.z - plan.hale.depth / 2)
  expect(plan.hale.z + plan.hale.depth / 2).toBeLessThan(z0 + plan.walls[1][0])
})

test('each arch sheet faces out of its wall, so sunlight falls evenly', () => {
  let seen = 0
  const wrong = []
  for (let i = 0; i < batch.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => batch.p.subarray(3 * (i + k), 3 * (i + k) + 3))
    if (Math.abs(a[0] - center) > 14 || a[1] - level < spring) continue
    for (const [north, south] of plan.walls)
      for (const [face, outward] of [[north, -1], [south, 1], [north - 0.01, -1], [south + 0.01, 1]]) {
        if ([a, b, c].some((v) => Math.abs(v[2] - z0 - face) > 1e-3)) continue
        const normal = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if (Math.abs(normal) < 1e-6) continue
        seen++
        if (Math.sign(normal) !== outward) wrong.push([a[0], a[1], face])
      }
  }
  expect(seen).toBeGreaterThan(2000)
  expect(wrong).toEqual([])
})

test('the bronze head is smoothed without softening the stone under it', () => {
  const spans = batch.curved ?? []
  expect(spans.length).toBeGreaterThan(0)
  for (const [start, end] of spans)
    for (let i = start; i < end; i++)
      expect(batch.p[3 * i + 1] - level).toBeGreaterThan(plan.hale.stone + 0.2)
})

// Walkers and carts follow the mapped walks, so each must thread an open arch
// with room for a cart, not a railed one or a pier.
test('the mapped mall walks cross the arcade through open arches', () => {
  const { center, pitch, z0, walls, guardBays, galleryBarrier } = plan
  const bay = (x) => Math.round((x - center) / pitch)
  const crossings = alignPaths(campus.paths).flatMap(([line]) =>
    line.slice(1).flatMap((q, i) => {
      const p = line[i]
      if ((p[1] - z0) * (q[1] - z0) > 0 || p[1] === q[1]) return []
      const x = p[0] + ((q[0] - p[0]) * (z0 - p[1])) / (q[1] - p[1])
      return Math.abs(x - center) < 15 ? [x] : []
    }),
  )
  expect(crossings.length).toBeGreaterThanOrEqual(2)
  for (const x of crossings) {
    expect(guardBays.map(bay), 'railed arch at x ' + x).not.toContain(bay(x))
    // East of the bust the second arch is stepped, which a cart should not climb.
    expect(bay(x), 'steps at x ' + x).not.toBe(2)
    for (const [north, south] of walls)
      expect(galleryBarrier(x, z0 + (north + south) / 2, 0, 0.52), 'pier at x ' + x).toBe(false)
  }
})

test('a cart can follow the mapped walk beside the south wall', () => {
  const { center, z0, galleryBarrier } = plan
  const fits = cartFits((x, z) => galleryBarrier(x, z, 0, bikeRadius))
  const beside = alignPaths(campus.paths)
    .flatMap(([line]) => line.slice(1).map((q, i) => [line[i], q]))
    .filter(([p, q]) => p[1] === q[1] && p[1] > z0 + 2 && p[1] < z0 + 4 &&
      Math.max(p[0], q[0]) > center - 13 && Math.min(p[0], q[0]) < center + 13)
  expect(beside.length).toBeGreaterThan(0)
  for (const [p, q] of beside) expect(fits(p, q), p + ' to ' + q).toBe(true)
})

