import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Box3, Raycaster, Vector3 } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { roomKit } from '../src/interiors/roomKit'
import { diningFurniture } from '../src/world/browne/diningFurniture'
import { carpet, diningFinishes } from '../src/world/browne/browneFinishes'
import { servery } from '../src/world/browne/servery'

let kit
beforeEach(() => {
  stubRoomCanvas()
  kit = roomKit(52129, { finishes: diningFinishes })
  kit.box = vi.fn(kit.box)
  kit.drum = vi.fn(kit.drum)
})
afterEach(() => {
  kit.dispose()
  vi.unstubAllGlobals()
})

test('all west dining chairs have five narrow slats inside the existing seat footprint', () => {
  const { chairs } = diningFurniture(kit)
  const west = chairs.filter(([, z]) => z > 1)
  expect(west).toHaveLength(16)
  const boxes = kit.box.mock.calls
  for (const [x, z, yaw] of west) {
    const back = boxes.filter(([u, y, v, w, h, , , finish]) =>
      Math.abs(u - x) < .25 && Math.abs(v - z) < .26 && y > .54 && y < .7 &&
      h > .2 && h < .4 && w < .04 && finish === 'wood')
    expect(back).toHaveLength(5)
    const sorted = back.sort((a, b) => a[0] - b[0])
    for (const [i, [u, y, v, w, h, d,,,, pitch]] of sorted.entries()) {
      expect((v - z) * Math.cos(yaw)).toBeGreaterThan(.19)
      expect(Math.abs(v - z) + .5 * (h * Math.sin(pitch) + d)).toBeLessThan(.2575)
      expect(Math.abs(u - x) + w / 2).toBeLessThan(.175)
      if (i) expect(u - sorted[i - 1][0]).toBeGreaterThan(2 * w)
      expect(y + h / 2).toBeGreaterThan(.75)
      expect(y - h / 2).toBeLessThan(.48)
    }
  }
  kit.finish()
  expect(kit.assembly.getObjectByName('Dining chair wood').count).toBe(28)
})

test('the checkout lanes use low dark belts with posts at the current obstacles', () => {
  servery(kit)
  const belts = kit.box.mock.calls.filter(([, y, z, w, h, d]) =>
    Math.abs(z + 1.36) < .04 && y > .9 && y < 1.1 && w > 2 && h < .095 && d < .05)
  expect(belts).toHaveLength(2)
  for (const [x, y, z, w, h, , color] of belts) {
    expect(parseInt(color.slice(1, 3), 16)).toBeLessThan(100)
    for (const side of [-1, 0, 1]) {
      const p = kit.drum.mock.calls.find(([u,,v,,height]) =>
        Math.abs(u - (x + side * w / 2)) < .04 && v === z && height > .9)
      expect(p).toBeDefined()
      expect(p[1] + p[4] / 2).toBeGreaterThanOrEqual(y + h / 2)
      const base = kit.drum.mock.calls.find(([u,, v, w]) => u === p[0] && v === z && w > .18)
      expect(base[1] - base[4] / 2).toBeCloseTo(0, 5)
      expect(p[1] - p[4] / 2).toBeLessThanOrEqual(base[1] + base[4] / 2)
    }
    expect(kit.blocked(x, z)).toBe(true)
  }
  expect(kit.blocked(0, -1.36)).toBe(false)
})

test('the west room piers carry the sconces and prints touch the plaster', () => {
  diningFurniture(kit)
  const boxes = kit.box.mock.calls
  const mounts = boxes.filter(([x, y,, w, h]) => x > 8.96 && y > 1.8 && y < 2 && h > .25 && w > .05)
  const prints = mounts.filter(([, , , , h]) => h > .7)
  const sconces = mounts.filter(([, , , , h]) => h < .4)
  expect(prints).toHaveLength(3)
  expect(sconces).toHaveLength(3)
  for (const [x,,, w] of prints) expect(x + w / 2).toBeGreaterThanOrEqual(9.095)
  for (const [x,, z, w] of sconces) {
    const pier = boxes.find(([u,, v,, h]) => u > 9 && h > 3 && v === z)
    expect(pier[0] + pier[3] / 2).toBeGreaterThanOrEqual(9.095)
    expect(x + w / 2).toBeGreaterThanOrEqual(pier[0] - pier[3] / 2)
  }
})

test('the front grab-and-go monitor hangs from the red soffit above the walkable aisle', () => {
  servery(kit)
  const face = kit.assembly.children.find(p => p.isMesh && p.position.x < -4.2 &&
    p.position.z > -5 && p.position.z < -3 && p.position.y > 2 && p.geometry?.parameters?.height > .67)
  expect(face).toBeDefined()
  const { min, max } = new Box3().setFromObject(face, true)
  expect(min.y).toBeGreaterThan(2.03)
  expect(max.y).toBeLessThan(3.18)
  const mast = kit.drum.mock.calls.find(([x,, z, w]) => Math.abs(x - face.position.x) < .04 &&
    Math.abs(z - face.position.z) < .09 && w < .07)
  expect(mast[1] - mast[4] / 2).toBeLessThanOrEqual(max.y + .03)
  expect(mast[1] + mast[4] / 2).toBeGreaterThanOrEqual(3.182)
})

test('the downlights project through the lower edge of the red canopy', () => {
  servery(kit)
  kit.finish()
  kit.assembly.updateMatrixWorld()
  const lights = kit.drum.mock.calls.filter(([x, y, z,,,,, material]) =>
    x < -3 && y > 3 && z < -2.7 && z > -6.5 && material === 'light')
  expect(lights.length).toBeGreaterThanOrEqual(4)
  for (const [x,,z] of lights) {
    const ray = new Raycaster(new Vector3(x, 2.99, z), new Vector3(0, 1, 0))
    const first = ray.intersectObjects(kit.assembly.children)[0]
    expect(first.object.material.name).toBe('light')
    expect(first.point.y).toBeLessThan(3.182)
  }
})

test('the dining end wall has a warm continuous light cove clear of the monitor and frames', () => {
  diningFurniture(kit)
  servery(kit)
  const cove = kit.box.mock.calls.find(([x, y,,, , d,, finish]) =>
    x > 8.6 && y > 3.1 && d > 6.55 && finish === 'light')
  expect(cove).toBeDefined()
  expect(cove[1] + cove[4] / 2).toBeLessThan(3.56)
  const panel = kit.assembly.children.find(m => m.position.x > 8.65 && m.position.y > 2.3)
  expect(panel).toBeDefined()
  const { min, max } = new Box3().setFromObject(panel)
  expect(max.y).toBeLessThan(cove[1] - cove[4] / 2)
  expect(min.y).toBeGreaterThan(2.22)
  expect(max.x).toBeLessThan(9.06)
  expect(panel.rotation.y).toBeCloseTo(-Math.PI / 2)
})

test('the carpet alternates pile direction at tile seams instead of mirroring on each row', () => {
  const tile = document.createElement('canvas')
  const b = tile.getContext('2d')
  const put = vi.spyOn(b, 'putImageData')
  const c = document.createElement('canvas').getContext('2d')
  vi.spyOn(document, 'createElement').mockReturnValueOnce(tile)
  carpet(c, [])
  const { data } = put.mock.calls[0][0]
  const { width } = tile
  expect(width).toBeGreaterThan(1)
  expect(data.length).toBe(width * width * 4)
  const size = width / 2
  const energy = (left, top) => {
    let horizontal = 0, vertical = 0
    for (let x = left; x < left + size - 1; x++) for (let y = top; y < top + size - 1; y++) {
      const p = (x + width * y) * 4
      horizontal += Math.abs(data[p] - data[p + 4])
      vertical += Math.abs(data[p] - data[p + 4 * width])
    }
    return horizontal - vertical
  }
  expect(energy(0, 0) * energy(size, 0)).toBeLessThan(0)
  expect(energy(0, 0) * energy(0, size)).toBeLessThan(0)
})
