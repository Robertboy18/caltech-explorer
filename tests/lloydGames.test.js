import { Box3, Color, Matrix4, Vector3 } from 'three'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { lloyd } from '../src/houseRooms'
import { roomKit } from '../src/roomKit'
import { campusRoom } from '../src/campusRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

const pingPong = { x: -1.85, z: 1.87, w: 1.57, d: 2.73 }
const foosball = { x: 2.66, z: -3.79, w: 1.35, d: 0.9 }

// World bounds of every instance below head height inside one footprint.
function partsIn({ x, z, w, d }) {
  const room = campusRoom('054', 0)
  const parts = []
  const matrix = new Matrix4()
  try {
    room.scene.traverse((mesh) => {
      if (!mesh.isInstancedMesh) return
      mesh.geometry.computeBoundingBox()
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const bounds = new Box3().copy(mesh.geometry.boundingBox).applyMatrix4(matrix)
        const center = bounds.getCenter(new Vector3())
        if (Math.abs(center.x - x) > w / 2 || Math.abs(center.z - z) > d / 2 || center.y > 1.2)
          continue
        const color = new Color()
        mesh.getColorAt(i, color)
        parts.push({ bounds, center, color, size: bounds.getSize(new Vector3()) })
      }
    })
    return parts
  } finally {
    room.dispose()
  }
}

function expectFootprint(parts, { x, z, w, d }) {
  expect(parts.length).toBeGreaterThan(0)
  const all = parts.reduce((box, part) => box.union(part.bounds), new Box3())
  expect(all.min.x).toBeCloseTo(x - w / 2, 3)
  expect(all.max.x).toBeCloseTo(x + w / 2, 3)
  expect(all.min.z).toBeCloseTo(z - d / 2, 3)
  expect(all.max.z).toBeCloseTo(z + d / 2, 3)
  expect(all.min.y).toBeCloseTo(0, 3)
}

test('a blue ping pong table has white edges, a long center line and a net', () => {
  const parts = partsIn(pingPong)
  expectFootprint(parts, pingPong)
  const top = parts.find(
    ({ size, color }) => size.x > 1.56 && size.z > 2.72 && color.b > color.r * 2,
  )
  expect(top).toBeDefined()
  const lines = parts.filter(({ size, color }) => size.y < 0.005 && color.r > 0.5 && color.g > 0.5)
  expect(lines).toHaveLength(5)
  expect(
    lines.filter(({ center, size }) => Math.abs(center.x - pingPong.x) < 0.001 && size.z > 2.6),
  ).toHaveLength(1)
  const net = parts.find(({ size }) => size.x > 1.5 && size.z < 0.03 && size.y > 0.1)
  expect(net.center.z).toBeCloseTo(pingPong.z, 3)
  expect(net.bounds.min.y).toBeCloseTo(top.bounds.max.y, 3)
})

test('a four-legged foosball cabinet has handles projecting from both long sides', () => {
  const parts = partsIn(foosball)
  expectFootprint(parts, foosball)
  expect(parts.filter(({ bounds }) => Math.abs(bounds.min.y) < 0.001)).toHaveLength(4)
  const grips = parts.filter(({ size }) => size.z > 0.1 && size.z < 0.13)
  for (const side of [-1, 1]) {
    const edge = foosball.z + (side * foosball.d) / 2
    expect(
      grips.filter(({ bounds }) => Math.abs((side < 0 ? bounds.min.z : bounds.max.z) - edge) < 0.001),
    ).toHaveLength(4)
  }
})

test('both tables block visitors at their visible edges', () => {
  const room = campusRoom('054', 0)
  try {
    for (const { x, z, w, d } of [pingPong, foosball]) {
      expect(room.blocked(x, z)).toBe(true)
      for (const side of [-1, 1]) {
        // The room keeps a 0.23 m body radius around every solid.
        expect(room.blocked(x + side * (w / 2 + 0.22), z)).toBe(true)
        expect(room.blocked(x, z + side * (d / 2 + 0.22))).toBe(true)
      }
    }
    expect(room.blocked(pingPong.x + pingPong.w / 2 + 0.25, pingPong.z)).toBe(false)
    expect(room.blocked(pingPong.x, pingPong.z - pingPong.d / 2 - 0.25)).toBe(false)
    expect(room.blocked(foosball.x, foosball.z + foosball.d / 2 + 0.25)).toBe(false)
  } finally {
    room.dispose()
  }
})

test('the path to the exit, the viewpoints and the piano stay as before', () => {
  const room = campusRoom('054', 0)
  try {
    let points = 0
    for (const x of [-0.35, 0, 0.35])
      for (let i = 0; -0.29 + i * 0.05 <= room.exit; i++) {
        expect(room.blocked(x, -0.29 + i * 0.05)).toBe(false)
        points++
      }
    expect(points).toBe(336)
    expect(room.spawn).toEqual({ x: -0.89, z: -0.3, yaw: 0.235, pitch: 0.065 })
    expect(room.blocked(-0.89, -0.3)).toBe(false)
    expect(room.blocked(-0.42, 4.52)).toBe(false)
    expect(room.blocked(-3.01, -4.11)).toBe(true)
  } finally {
    room.dispose()
  }
})

test('two breaks in Lloyd’s curtain wall admit light beside the lamp and behind foosball', () => {
  const k = { ...roomKit(54), w:4.85, d:5.8, h:3.46, code:'054', dayPanes:[] }
  lloyd(k)
  const panes = k.dayPanes.filter(p => p.position.z < -5.6).sort((a,b)=>a.position.x-b.position.x)
  expect(panes).toHaveLength(2)
  const [left, right] = panes
  expect(left.position.x + left.geometry.parameters.width/2).toBeLessThan(-1.2)
  expect(left.geometry.parameters.height).toBeGreaterThan(2)
  expect(right.position.x).toBeCloseTo(foosball.x,0)
  expect(right.geometry.parameters.height).toBeGreaterThan(3)
})
