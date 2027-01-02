import { expect, test, vi } from 'vitest'
import { Box3, Matrix4, Raycaster, Vector3 } from 'three'
import { visits, data, ui } from './visitFixture'
import { hasInterior, photoCount, photoSubjects, photoGroups } from '../src/map/photoCatalog'
import { interior, roomType } from '../src/interiors/interiors'
import { places } from '../src/map/places'
import { atRoomExit, crossesExit } from '../src/interiors/roomBoundary'
import { lectureHeight } from '../src/world/lectures/lectureTiers'

const east = { code: '033E' }
const build = () => {
  const hall = interior(east)
  expect(hall?.title).toMatch(/Feynman.*201/)
  return hall
}

test('East Bridge 201 uses the renovated hall photo set, separate from the historical office', () => {
  expect(hasInterior(east)).toBe(true)
  expect(photoCount(east)).toBe(11)
  expect(photoGroups(east).map((g) => g.count)).toEqual([9, 2])
  expect(photoSubjects(east)).toContain('2026')
  expect(photoSubjects(east)).toMatch(/Feynman/)
  expect(roomType(east)).toMatch(/Feynman.*201/)
  expect(roomType({ code: '047' })).toContain('office')
  expect(hasInterior({ code: '033W' })).toBe(false)
})

test('enter through the 1920 portal and walk back out the right-hand door', () => {
  const onset = { x: -43.75, z: 146, yaw: -1.57, pitch: 0.08 }
  const p = { ...onset }
  const games = { running: false, open: vi.fn() }
  const campus = places(p, { stop() {} }, null, { ...data, visits }, vi.fn(), {})
  const place = visits.find((v) => v.code === '033E')
  expect(campus.update(games, 0, false, null, place)).toBe(place)
  expect(ui.$('#interact').textContent).toMatch(/^Enter .*Feynman/)
  campus.interact()
  expect(campus.location()?.code).toBe('033E')
  for (let i = 0; i < 14 && campus.inside; i++) {
    campus.walk(0.15, 0)
    campus.update(games, 0, true)
  }
  expect(campus.inside).toBe(false)
  expect(p).toMatchObject(onset)
})

test('both right exits work and rear-centre is a bank of chairs, not a default door', () => {
  const hall = build()
  try {
    expect(hall.blocked(hall.spawn.x, hall.spawn.z)).toBe(false)
    expect(atRoomExit(hall, hall.spawn)).toBe(false)
    for (const [x, z, door] of [
      [6.25, -4.34, true],
      [6.25, 5.18, true],
      [6.25, 0, false],
      [-6.25, 5.18, false],
      [0, 6.48, false],
    ]) {
      expect(atRoomExit(hall, { x, z })).toBe(door)
      expect(crossesExit(hall.exitZone, x, z)).toBe(door)
    }
  } finally {
    hall.dispose()
  }
})

test('the stepped banks share their rise with both side aisles and the level cross-aisle', () => {
  const hall = build()
  try {
    const clear = (x, z) => {
      if (hall.blocked(x, z)) throw Error('blocked at ' + x + ', ' + z)
    }
    for (const s of [-1, 1]) {
      for (let z = -4.36; z < 6.48; z += 0.05) {
        clear(s * 5.73, z)
        expect(hall.eyeHeight(s * 5.73, z)).toBeCloseTo(lectureHeight('033E', s * 5.73, z) + 1.66)
      }
      expect(hall.blocked(s * 2.54, -5.38)).toBe(true)
    }
    for (let x = -5.72; x < 5.72; x += 0.04) {
      clear(x, -4.16)
      clear(x, 1.18)
      // Both full 25 cm tiles in the center of the cross-aisle must
      // accommodate a visitor, including the lower edge of each tile.
      for (const z of [1, 1.25, 1.5]) clear(x, z)
    }
    for (let z = -6.38; z < -4; z += 0.04) clear(0, z)
    expect(hall.blocked(0, -0.05)).toBe(true)
    expect(hall.blocked(0, 3)).toBe(true)
    expect(hall.eyeHeight(0, 0.82)).toBeCloseTo(hall.eyeHeight(0, 1.51))
    expect(hall.eyeHeight(0, 6.46)).toBeGreaterThan(5)
    expect(hall.eyeHeight(0, -5.3)).toBe(1.66)
  } finally {
    hall.dispose()
  }
})

test('every offered chair faces the demonstration area, reachable from a stair and releasable', () => {
  const hall = build()
  try {
    const { seating } = hall
    expect(seating.seats.length).toBe(26)
    for (const seat of seating.seats) {
      const from = { x: seat.x + 0.65 * Math.sign(seat.x), z: seat.z }
      expect(hall.blocked(from.x, from.z)).toBe(false)
      expect(hall.blocked(seat.x, seat.z)).toBe(true)
      expect(atRoomExit(hall, from)).toBe(false)
      expect(seat.y).toBeCloseTo(hall.eyeHeight(from.x, from.z) - 0.46)
      expect(seat.yaw * seat.x).toBeLessThan(0)
      seating.action(from)[1]()
      expect(seating.seat).toBe(seat)
      seating.action(from)[1]()
      expect(seating.seat).toBeUndefined()
    }
  } finally {
    hall.dispose()
  }
})

test('the coffered hall uses bounded geometry and releases all meshes on eviction', () => {
  const hall = build()
  try {
    let triangles = 0,
      meshes = 0
    hall.scene.traverse((m) => {
      if (!m.isMesh) return
      meshes++
      triangles += ((m.count ?? 1) * (m.geometry.index?.count ?? m.geometry.attributes.position.count)) / 3
    })
    expect(meshes).toBeLessThan(34)
    expect(triangles).toBeLessThan(52000)
    expect(hall.windows).toBeUndefined()
  } finally {
    hall.dispose()
  }
  expect(hall.scene.children).toHaveLength(0)
})

test('the rear gallery dial advances with the simulation and skips unchanged minutes', () => {
  const hall = build()
  try {
    const dial = hall.scene.getObjectByName('East Bridge · dial').material.map
    const observed = []
    const ctx = dial.image.getContext('2d')
    const hands = vi.spyOn(ctx, 'rotate')
    const numbers = vi
      .spyOn(ctx, 'fillText')
      .mockImplementation((...p) => observed.push([ctx.fillStyle, ...p]))
    const minute = Date.parse('2026-07-22T15:42:00-07:00') / 60000
    hall.display.update(minute)
    const version = dial.version
    // May 2026 event photographs show white hour numerals on black.
    expect(observed).toHaveLength(12)
    expect(observed[11]).toEqual(['#fffbed', '12', expect.closeTo(0), -69])
    const angles = () => hands.mock.calls.map(([angle]) => angle % (2 * Math.PI))
    expect(angles()).toEqual([expect.closeTo((3.7 * Math.PI) / 6), expect.closeTo((42 * Math.PI) / 30)])
    numbers.mockRestore()
    hall.display.update(minute)
    expect(dial.version).toBe(version)
    expect(angles()).toHaveLength(2)
    hall.display.update(minute + 1)
    expect(dial.version).toBe(version + 1)
    expect(angles()[3]).toBeCloseTo((43 * Math.PI) / 30)
    hands.mockRestore()
  } finally {
    hall.dispose()
  }
})

test('the chalk example stays on exposed slate, clear of screen, tracks and tray', () => {
  const create = document.createElement
  const labels = []
  const spy = vi.spyOn(document, 'createElement').mockImplementation((tag) => {
    const node = create(tag)
    node.getContext('2d').fillText = (text, x, y) => {
      if (node.width === 1536 && node.height === 512) labels.push([text, x, y])
    }
    return node
  })
  try {
    build().dispose()
    expect(labels.map(([text]) => text)).toEqual(expect.arrayContaining(['x = R cos θ', 'y = R sin θ']))
    for (const [, x, y] of labels) {
      expect(y).toBeGreaterThan(287)
      expect(y).toBeLessThan(485)
      expect(x % 512).toBeGreaterThan(18)
      expect(x % 512).toBeLessThan(468)
    }
  } finally {
    spy.mockRestore()
  }
})

test('a wide projecting casing sits above the separate board header', () => {
  const hall = build()
  try {
    hall.scene.updateMatrixWorld(true)
    const face = (x, y) => {
      const ray = new Raycaster(new Vector3(x, y, -6), new Vector3(0, 0, -1))
      return ray.intersectObjects(hall.scene.children, true)[0]?.point.z
    }
    // Visible beyond the outer tracks, unlike the lower board header.
    for (const x of [-4.11, 0, 4.11]) {
      expect(face(x, 4.97)).toBeGreaterThan(-6.61)
      expect(face(x, 4.68)).toBeLessThan(-6.86)
    }
    expect(face(0, 4.45)).toBeGreaterThan(-6.68)
    expect(face(4.11, 4.45)).toBeLessThan(-6.86)
  } finally {
    hall.dispose()
  }
})

test('slate tracks stop at the tray above the lecturing position', () => {
  const hall = build()
  try {
    hall.scene.updateMatrixWorld(true)
    for (const x of [-3.415, -1.138, 1.138, 3.415]) {
      const ray = new Raycaster(new Vector3(x, 1.12, -6), new Vector3(0, 0, -1))
      expect(ray.intersectObjects(hall.scene.children, true)[0].point.z).toBeCloseTo(-6.9)
    }
  } finally {
    hall.dispose()
  }
})

test.each([
  [-4.607, 0.966],
  [5.025, 0.538],
])('the whole frame at z %s stands on a level tread', (z, radius) => {
  const hall = build()
  try {
    for (const edge of [z - radius, z + radius]) {
      expect(hall.eyeHeight(6.25, edge)).toBeCloseTo(hall.eyeHeight(6.25, z))
    }
    const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0), 0, 1.75)
    hall.scene.updateMatrixWorld(true)
    for (let v = -4; v < 6.48; v += 0.083) {
      down.ray.origin.set(5.73, hall.eyeHeight(5.73, v), v)
      const hits = down.intersectObjects(hall.scene.children, true)
      expect(hits[0]?.distance, 'stairs at ' + v).toBeCloseTo(1.66, 1)
    }
  } finally {
    hall.dispose()
  }
})

test('no trim protrudes in front of an exit sign or the door panels', () => {
  const hall = build()
  try {
    hall.scene.updateMatrixWorld(true)
    for (const z of [5.025, -4.607]) {
      const ray = new Raycaster(
        new Vector3(5.63, hall.eyeHeight(5.63, z) - 1.66 + 2.39, z),
        new Vector3(1, 0, 0),
      )
      expect(ray.intersectObjects(hall.scene.children, true)[0]?.object.material.map?.image.width).toBe(160)
    }
    for (const z of [4.71, 4.9, 5.025, 5.29]) {
      const ray = new Raycaster(
        new Vector3(5.63, hall.eyeHeight(5.63, z) - 1.66 + 2.173, z),
        new Vector3(1, 0, 0),
      )
      expect(ray.intersectObjects(hall.scene.children, true)[0]?.point.x).toBeGreaterThan(6.5)
    }
  } finally {
    hall.dispose()
  }
})

test('both monitors, cylinders, speakers, clock and AV cart have continuous supports', () => {
  const hall = build()
  try {
    const bounds = []
    hall.scene.updateMatrixWorld(true)
    hall.scene.traverse((m) => {
      if (!m.isInstancedMesh) return
      m.geometry.computeBoundingBox()
      const mat = new Matrix4()
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, mat)
        bounds.push(m.geometry.boundingBox.clone().applyMatrix4(mat.premultiply(m.matrixWorld)))
      }
    })
    const gap = (x, y, z, X, Y, Z) => {
      const region = new Box3(new Vector3(x, y, z), new Vector3(X, Y, Z))
      return bounds.filter((b) => region.intersectsBox(b))
    }
    for (const s of [-1, 1]) {
      // At each wall, check the connection to the body, excluding both
      // the room shell and the screen's projecting corner.
      const x = 5.63 * s,
        u = 4.961 * s
      expect
        .soft(
          gap(x - 0.06, 2.46, -6.89, x + 0.06, 2.75, -6.76).some(
            (b) => b.max.z >= -6.525 && b.min.z <= -6.9,
          ),
        )
        .toBe(true)
      expect
        .soft(
          gap(u - 0.035, 1.06, -6.89, u + 0.035, 1.26, -6.84).some(
            (b) => b.max.z >= -6.79 && b.min.z <= -6.9,
          ),
        )
        .toBe(true)
      expect
        .soft(
          gap(6.66 * s, 3.66, -6.34, 6.66 * s, 3.86, -6.2).some((b) =>
            b.containsPoint(new Vector3(6.601 * s, 3.755, -6.28)),
          ),
        )
        .toBe(true)
    }
    expect
      .soft(gap(-0.04, 5.9, 6.78, 0.04, 6, 6.82).some((b) => b.max.z >= 6.84 && b.min.z <= 6.78))
      .toBe(true)
    const feet = gap(-6.49, 0, -6.326, -5.88, 0.015, -5.6)
    expect.soft(feet).toHaveLength(4)
    const player = gap(-6.19, 1.05, -5.97, -6.18, 1.07, -5.96)[0]
    expect(player.min.y).toBeCloseTo(0.944, 4)
    for (const z of [-4.607, 5.025]) {
      const level = lectureHeight('033E', 5.7, z) + 2.39
      expect
        .soft(gap(6.58, level, z, 6.66, level, z).some((b) => b.max.x >= 6.68 && b.min.x < 6.56))
        .toBe(true)
    }
    // Bring the wall cabinet all the way back to plaster. The display case
    // opposite is freestanding and already supported by the floor.
    expect
      .soft(gap(-5.85, 1.01, -6.88, -5.85, 1.01, -6.78).some((b) => b.min.z <= -6.9 && b.max.z >= -6.76))
      .toBe(true)
  } finally {
    hall.dispose()
  }
})

test('the ceiling lamps are opal bowls hung on stems, with nothing dark under them', () => {
  const hall = build()
  try {
    hall.scene.updateMatrixWorld(true)
    const bowls = hall.scene.getObjectByName('Opal bowl light')
    expect(bowls.count).toBe(20)
    bowls.geometry.computeBoundingBox()
    const matrix = new Matrix4(), ray = new Raycaster()
    const first = (from, towards) => {
      ray.set(from, towards)
      return ray.intersectObjects(hall.scene.children, true)[0]
    }
    for (let i = 0; i < bowls.count; i++) {
      bowls.getMatrixAt(i, matrix)
      const box = bowls.geometry.boundingBox.clone().applyMatrix4(matrix)
      const c = box.getCenter(new Vector3())
      // A dot on the underside made each one read as an eyeball.
      const under = first(new Vector3(c.x, box.min.y - .6, c.z), new Vector3(0, 1, 0))
      expect(under.object).toBe(bowls)
      // Shallow, and far enough below the beams (6.73 m) to show the stem.
      expect(box.max.y - box.min.y).toBeLessThan(.22)
      expect(box.max.y).toBeLessThan(6.43)
      const stem = first(new Vector3(c.x - .6, box.max.y + .12, c.z), new Vector3(1, 0, 0))
      expect(c.x - stem.point.x).toBeLessThan(.06)
    }
  } finally {
    hall.dispose()
  }
})
