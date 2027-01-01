import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Box3, Raycaster, Vector3 } from 'three'
import { finishRoom } from '../src/interiors/roomCache'
import { redDoor } from '../src/world/hameetman/redDoor'
import { roomKit } from '../src/interiors/roomKit'
import { hameetmanSpaces } from '../src/world/hameetman/hameetmanRooms'
import { storeLobby } from '../src/world/hameetman/storeLobby'
import { westStair } from '../src/world/hameetman/hameetmanWest'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

function upperView(check) {
  const [, w, d, h, build] = hameetmanSpaces[9]
  const k = { ...roomKit(31466), w, d, h, dayPanes: [] }
  k.box = vi.fn(k.box)
  try {
    const { ramp } = build(k)
    check(k.box.mock.calls, ramp(0, -2), k)
  } finally {
    k.dispose()
  }
}

test('both flights connect to one shared return and descend to the lobby floor', () => {
  upperView((boxes, floor, k) => {
    const steps = boxes.filter(([, y, z, width, height, depth]) =>
      z < 0 && y < 0 && width > .24 && width < .38 && height < .21 && depth > 1.1,
    ).sort((a, b) => b[1] - a[1])
    // Seen from the top, the upper run hugs the glass. The return
    // passes on the room side of it, towards the lower lobby.
    const nearest = steps.filter(s => s[2] > -2.4)
    const farthest = steps.filter(s => s[2] < -2.4)
    expect(nearest.length).toBeGreaterThanOrEqual(9)
    expect(farthest.length).toBeGreaterThanOrEqual(9)
    const turn = boxes.find(([x, y,, width, height, depth]) =>
      x > 2 && Math.abs(y - floor / 2) < .35 && width > 1 && height < .3 && depth > 2.5)
    expect(turn).toBeDefined()
    const top = s => s[1] + s[4] / 2
    const heights = [0, ...farthest.map(top), top(turn), ...nearest.map(top), floor]
    for (let i = 1; i < heights.length; i++) {
      expect(heights[i - 1] - heights[i]).toBeGreaterThan(.12)
      expect(heights[i - 1] - heights[i]).toBeLessThan(.2)
    }
    for (const flight of [farthest, nearest.reverse()]) {
      for (const [i, step] of flight.entries()) {
        const next = flight[i + 1] ?? turn
        expect(step[0] + step[3] / 2).toBeCloseTo(next[0] - next[3] / 2, 2)
        expect(Math.abs(step[2] - turn[2]) + step[5] / 2).toBeLessThanOrEqual(turn[5] / 2)
        expect(k.blocked(step[0], step[2])).toBe(true)
      }
    }
  })
})

test('the stair has two pairs of inclined handrails following opposing pitches', () => {
  upperView(boxes => {
    const rails = boxes.filter(([, , z, w, h, d,, finish,,, tilt]) =>
      z < 0 && w > 3 && h > .034 && h < .08 && d < .09 && finish === 'metal' && Math.abs(tilt) > .35)
    for (const side of [-1, 1]) expect(rails.filter(r => r[10] * side > 0)).toHaveLength(2)
  })
})

test.each([50.985, 53.33])('west jamb closes the slot at z=%f below the transom', z => {
  const boxes = [], panes = []
  westStair({ box: (...b) => boxes.push(b) }, .31, { quad: (a, b, c) => panes.push([a, b, c]) })
  const covered = boxes.some(([x, y, at, w, h, depth]) =>
    Math.abs(x - 114.07) < w / 2 + .06 && Math.abs(y - 1.2) <= h / 2 && Math.abs(at - z) <= depth / 2)
  const glazed = panes.some(([a, b, c]) =>
    Math.abs(a[0] - 114.07) < .1 && a[1] < 1.2 && c[1] > 1.2 && a[2] < z && b[2] > z)
  expect(covered || glazed).toBe(true)
})

test('the lobby and upper gallery show the same flights and tall screened window', () => {
  const lower = roomKit(51)
  const boxes = [], fixture = lower.fixture
  lower.fixture = (...args) => {
    const f = fixture(...args)
    const box = f.box
    f.box = (...part) => {
      boxes.push(part)
      box(...part)
    }
    return f
  }
  try {
    const light = storeLobby(lower)
    const west = lower.assembly.children.find(m => m.position.x > 11 && m.position.z < -14
      && m.rotation.y < -1 && m.geometry.parameters?.height > 7)
    expect(west).toBeDefined()
    upperView((upper, floor, k) => {
      const treads = parts => parts.filter(([, , z, w, h, d]) =>
        z < 0 && w > .24 && w < .38 && h < .21 && d > 1.1)
      expect(treads(boxes).map(([x, y, z]) => [x, (y + floor).toFixed(4), z]))
        .toEqual(treads(upper).map(([x, y, z]) => [x, y.toFixed(4), z]))
      const glass = k.dayPanes.find(m => m.geometry.parameters.width > 7)
      expect(glass.geometry.parameters.height).toBeCloseTo(west.geometry.parameters.height)
      expect(glass.position.y).toBeCloseTo(west.position.y + floor)
    })
    light(1)
    const day = west.material.color.r
    light(0)
    expect(west.material.color.r).toBeLessThan(day * .25)
  } finally {
    lower.dispose()
  }
})

test('the ceiling and lobby beams leave the west stair open to the high roof', () => {
  const room = finishRoom(redDoor(0))
  try {
    room.model.updateMatrixWorld(true)
    const boxes = room.model.children.filter(m => m.isInstancedMesh && m.name.startsWith('box '))
    const up = new Vector3(0, 1, 0)
    for (const p of [[11.21, 4.1, -19.51], [10.51, 3.975, -17.73], [11.21, 4.28, -19.934],
      [10.35, 3.6, -17.73], [10.35, 3.6, -19.934]]) {
      const hit = new Raycaster(new Vector3(...p), up).intersectObjects(boxes)[0]
      expect.soft(hit?.point.y).toBeGreaterThan(7)
      expect.soft(hit?.point.y).toBeLessThan(8.4)
    }
    const back = new Raycaster(new Vector3(10.21, 2.14, -14.29), new Vector3(0, 0, 1))
    expect(back.intersectObjects(boxes)[0]?.point.z).toBeCloseTo(-14.23, 2)
  } finally {
    room.dispose()
  }
})

test('the west pane dims from both viewpoints and recovers after leaving the room', () => {
  const room = finishRoom(redDoor(0))
  try {
    const pane = room.model.children.find(m => m.position.x > 11 && m.geometry?.parameters?.height > 7)
    expect(pane).toBeDefined()
    room.windowLight(0)
    expect.soft(pane.material.color.r).toBeLessThan(.25)
    room.light(1, false)
    expect(pane.material.color.r).toBeGreaterThan(.7)
    room.light(0, true)
    expect(pane.material.color.r).toBeLessThan(.25)
    room.windowLight(1)
    expect(pane.material.color.r).toBeGreaterThan(.7)
  } finally {
    room.dispose()
  }
})

test('the head of the stairs meets the well cap without overlapping it', () => {
  upperView((boxes, _, k) => {
    const cap = boxes.find(([x, y,,,h]) => x === -k.w / 2 && y < 0 && h > 3)
    const bridge = boxes.find(([x, y, z, w, h, d]) =>
      x < -1.4 && z < -2 && Math.abs(y + h / 2) < .001 && w > .9 && d > 1.3)
    expect(bridge[0] - bridge[3] / 2).toBeCloseTo(cap[0] + cap[3] / 2, 3)
  })
})

test('the north jamb overlaps the glass edge for oblique views', () => {
  const boxes = []
  westStair({ box: (...b) => boxes.push(b) }, .31, null)
  const ray = new Raycaster(new Vector3(113.995, 1.2, 50.99), new Vector3(1, 0, -1).normalize()).ray
  const closed = boxes.some(([x, y, z, width, height, depth]) => {
    if (Math.abs(x - 114.09) > .12 || Math.abs(z - 51) > .14) return false
    const box = new Box3().setFromCenterAndSize(new Vector3(x, y, z), new Vector3(width, height, depth))
    return ray.intersectsBox(box)
  })
  expect(closed).toBe(true)
})

test('the high bay closes above the store and the head is supported all the way to the deck', () => {
  const room = finishRoom(redDoor(0))
  try {
    room.model.updateMatrixWorld(true)
    const boxes = room.model.children.filter(m => m.isInstancedMesh)
    const end = new Raycaster(new Vector3(8.805, 5, -21.5), new Vector3(0, 0, -1))
    expect.soft(end.intersectObjects(boxes)[0]?.point.z).toBeCloseTo(-21.859, 2)
    for (const x of [8.86, 9.8, 11.2]) {
      const up = new Raycaster(new Vector3(x, 2, -21.16), new Vector3(0, 1, 0))
      expect.soft(up.intersectObjects(boxes)[0]?.point.y).toBeCloseTo(4.026, 2)
    }
    // The far string should not reflect pastries from the café probe.
    const angle = new Raycaster(new Vector3(8.2, .87, -17.9), new Vector3(1, 0, 0))
    const side = angle.intersectObjects(boxes).find(hit => Math.abs(hit.point.x - 8.89) < .06)
    expect(side?.object.material.name).toBe('matte')
  } finally {
    room.dispose()
  }
})
