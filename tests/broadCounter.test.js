import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Matrix4, Raycaster, Vector3 } from 'three'
import { broadCafe } from '../src/interiors/diningSpaces'
import { roomKit } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

let k, room
beforeEach(() => {
  stubRoomCanvas()
  k = { ...roomKit(32375), w: 5.5, d: 7, h: 3.65, dayPanes: [] }
  k.box = vi.fn(k.box)
  room = broadCafe(k)
  k.finish()
  k.assembly.updateMatrixWorld(true)
})
afterEach(() => {
  k?.dispose()
  vi.unstubAllGlobals()
})

function scan(y, z) {
  const ray = new Raycaster(new Vector3(.1, y, z), new Vector3(-1, 0, 0), 0, 3)
  return ray.intersectObject(k.assembly).filter(hit => hit.object.material.name !== 'light')
}

test('the case front encloses all three pastry shelves including their top edges', () => {
  const shelves = k.box.mock.calls.filter(([x, y, z, w, h, d]) =>
    x < -1 && x > -2 && Math.abs(z - 2.41) < .1 && w > .43 && h < .04 && d > 1.8 && y > .5)
  expect(shelves).toHaveLength(3)
  for (const [x, y, z, w, h] of shelves) {
    for (const shift of [-.84, -.28, .28, .84]) {
      const [front] = scan(y + h / 2 - .001, z + shift)
      expect(front.object.material.name).toBe('glass')
      expect(front.point.x - (x + w / 2)).toBeGreaterThan(.015)
    }
  }
})

test('two open chilled wells sit below the trays, with a screened service end', () => {
  for (const z of [-.7, -2.8]) {
    expect(scan(.68, z)[0].point.x).toBeLessThan(-1.52)
    expect(scan(1, z)[0].point.x).toBeGreaterThan(-1.17)
    expect(k.blocked(-1.2, z)).toBe(true)
  }
  expect(scan(1.45, -4.25)[0].object.material.name).toBe('glass')
})

test('both end panes enclose the case, cabinets meet and the well trim covers the full opening', () => {
  for (const s of [-1, 1]) {
    const start = new Vector3(-1.48, .776, 2.41 + 1.09 * s)
    const ray = new Raycaster(start, new Vector3(0, 0, -s), 0, .08)
    expect(ray.intersectObject(k.assembly)[0]?.object.material.name).toBe('glass')
    for (const z of [.27, -1.87]) for (const x of [-1.378, -1.822]) {
      const down = new Raycaster(new Vector3(x, .673, z + s * .98), new Vector3(0, -1, 0), 0, .32)
      expect(down.intersectObject(k.assembly)[0]?.point.y).toBeGreaterThan(.368)
    }
  }
  for (const z of [1.34, -.8, -2.94]) expect(scan(.243, z)[0]?.point.x).toBeGreaterThan(-1.25)
})

test('the counter supports the fridges, pastry lighting and exit push bars', () => {
  const boxes = k.box.mock.calls
  const coolers = boxes.filter(([x, y, , w, h]) => x < -4.7 && y > 1.4 && y < 2 && w > .6 && h > 1)
  const [, stone, , , thickness] = boxes.find(([x, , , , , , , finish]) =>
    x < -4.7 && finish === 'granite')
  expect(coolers).toHaveLength(2)
  for (const [, y, , , h] of coolers) expect(y - h / 2).toBeCloseTo(stone + thickness / 2, 3)
  const strips = boxes.filter(([x, , z, , , , , f]) => f === 'light' && x < -2 && z === 2.41)
  expect(strips).toHaveLength(3)
  for (const [, , , , , d] of strips) expect(d / 2).toBeGreaterThanOrEqual(1.024)
  const door = k.dayPanes.find(p => p.position.z > k.d - .2)
  const hardware = k.assembly.getObjectByName('box metal')
  const matrix = new Matrix4(), mounts = []
  for (let i = 0; i < hardware.count; i++) {
    hardware.getMatrixAt(i, matrix)
    const { y, z } = new Vector3().setFromMatrixPosition(matrix)
    const { x: w, z: d } = new Vector3().setFromMatrixScale(matrix)
    if (z > 6.7 && y < 1.5 && w < .05 && d > .1) mounts.push(z + d / 2)
  }
  expect(mounts).toHaveLength(4)
  for (const z of mounts) expect(z).toBeGreaterThanOrEqual(door.position.z)
})

test('the five round dispensers have pale metal inserts and recessed hubs', () => {
  for (let i = -2; i <= 2; i++) {
    const z = -4.46 + i * .198
    const [outer] = scan(.856, z + .064)
    const [ring] = scan(.856, z + .039)
    const [hub] = scan(.856, z)
    expect(ring.point.x).toBeGreaterThan(outer.point.x)
    expect(ring.object.material.name).toBe('metal')
    expect(hub.point.x).toBeLessThan(ring.point.x)
  }
})

test('the shield uprights miss the full tray width and the bottle shelf touches the tiled wall', () => {
  const boxes = k.box.mock.calls
  const posts = boxes.filter(([x, , z, , h]) => x > -1.4 && x < -1.18 && z < -2 && h > .68)
  const trays = boxes.filter(([, y, , w]) => y > 1.1 && y < 1.14 && w > .38 && w < .4)
  expect(posts).toHaveLength(2)
  expect(trays).toHaveLength(10)
  for (const [, , z, , , d] of posts) for (const [, , v, , , width] of trays)
    expect(Math.abs(z - v)).toBeGreaterThan((d + width) / 2 + .024)
  const [x, , , w] = boxes.find(([u, , , , h, d]) => u < -5 && h < .05 && d > 3)
  const tile = k.assembly.children.find(m => m.position.x < -5 && m.geometry.parameters.width > 8)
  expect(x - w / 2).toBeLessThanOrEqual(tile.position.x)
})

test('the payment display has a support reaching its stone top', () => {
  const boxes = k.box.mock.calls
  // Count the metal enclosure once, without double counting its LCD.
  const screens = boxes.filter(([x, y, , w, h, d, , finish]) => finish === 'metal' &&
    x > -2.3 && x < -1 && y > 1.15 && y < 1.6 && w < .11 && h > .17 && d > .24 && d < .7)
  expect(screens).toHaveLength(1)
  for (const [x, y, z, , h] of screens) {
    const under = boxes.filter(([a, b, c, w, , d]) =>
      Math.abs(a - x) <= w / 2 && Math.abs(c - z) <= d / 2 && b < y)
    const [, base,, , thick] = under.find(([, , , , , , , finish]) => finish === 'granite')
    expect(under.some(([, b, , , height]) =>
      b - height / 2 <= base + thick / 2 + .001 && b + height / 2 >= y - h / 2)).toBe(true)
  }
})

test('the paired patio doors retain a clear exit and share the room-owned courtyard map', () => {
  expect(room.customDoor).toBe(true)
  expect(k.dayPanes.length).toBeGreaterThanOrEqual(3)
  const door = k.dayPanes.find(p => p.position.z > k.d - .2)
  expect(door.geometry.parameters.width).toBeGreaterThan(2)
  expect(new Vector3(0, 0, 1).applyQuaternion(door.quaternion).z).toBeCloseTo(-1)
  for (const pane of k.dayPanes) {
    expect(pane.material.onBeforeCompile).not.toBe(Object.getPrototypeOf(pane.material).onBeforeCompile)
    expect(pane.material.map).toBe(door.material.map)
  }
  expect(k.blocked(0, 6.6)).toBe(false)
  expect(k.blocked(room.spawn.x, room.spawn.z)).toBe(false)
  expect(k.seats).toHaveLength(12)
  const dispose = vi.spyOn(door.material.map, 'dispose')
  k.dispose()
  k = null
  expect(dispose).toHaveBeenCalledTimes(1)
})
