import { expect, test } from 'vitest'
import {
  atlasPositions,
  clearControls,
  mapPoint,
  bearing,
  clusters,
  participants,
} from '../src/together/markers'

const outdoor = { room: '', x: 0, y: 0, z: 0 }
const map = { x: 0, z: 0, r: 128 }
const players = [
  { id: 1, slot: 0, look: 4, pose: outdoor },
  { id: 2, slot: 1, look: 3, pose: { ...outdoor, x: 64 } },
  { id: 3, slot: 2, look: 3, pose: { ...outdoor, x: 1, room: '043-b' } },
  { id: 4, slot: 3, look: 1, pose: outdoor, away: true },
  { id: 5, slot: 4, look: 1, pose: null },
]
const pin = (key) => (key === '043-b' ? { x: 50, z: 40, label: 'Fairchild · B' } : undefined)

test('a bearing clears the cart action and sprint stick without crossing the viewport', () => {
  const controls = [
    { left: 110, right: 270, top: 589, bottom: 632 },
    { left: 22, right: 115, top: 659, bottom: 754 },
  ]
  expect(clearControls(136, 622, 844, controls)).toBe(563)
  expect(clearControls(136, 480, 844, controls)).toBe(480)
})
test('the passenger sees incoming cart positions while the driver uses local steering', () => {
  const state = { players, carts: [{ driver: 1, passenger: 2, x: 119, z: 24 }] }
  expect(participants(state, 1)[0]).toMatchObject({ localDriver: true, coRider: true })
  expect(participants(state, 2)[0]).toMatchObject({
    localDriver: false,
    coRider: true,
    pose: { x: 119, z: 24 },
  })
})

test('room markers use identities rather than colors and omit absent players and self', () => {
  const list = participants({ players, carts: [] }, 1)
  expect(list.map((p) => p.name)).toEqual(['Comet', 'Pulsar'])
  expect(list[0].color).toBe(list[1].color)
  expect(participants(null, 1)).toEqual([])
})

test('campus and indoor coordinates never mix', () => {
  expect(mapPoint(players[2].pose, map, pin)).toMatchObject({
    x: 50 / 256,
    z: 40 / 256,
    label: 'Fairchild · B',
  })
  expect(mapPoint(players[2].pose, { ...map, room: '043' }, pin)).toBeUndefined()
  expect(mapPoint(players[2].pose, { ...map, room: '043-b' }, pin)).toMatchObject({
    x: 1 / 256,
    z: 0,
  })
  expect(mapPoint(outdoor, { ...map, room: '043' }, pin)).toBeUndefined()
  expect(mapPoint({ ...outdoor, room: 'unknown' }, map, pin)).toBeUndefined()
})
test('minimap clamps to its circular rim while the atlas respects zoom and pan', () => {
  expect(mapPoint(players[1].pose, { ...map, x: 40, r: 48 }, pin).x).toBe(0.25)
  const far = { ...outdoor, x: 230, z: 230 }
  expect(mapPoint(far, map, pin)).toBeUndefined()
  const rim = (x) => mapPoint({ ...outdoor, x }, { ...map, mini: true }, pin)
  expect(rim(128).angle).toBeUndefined()
  expect(rim(128.001)).toMatchObject({ x: 0.5, angle: Math.PI / 2 })
  const pt = mapPoint(far, { ...map, mini: true }, pin)
  expect(Math.hypot(pt.x, pt.z)).toBeCloseTo(0.5)
  expect(pt.angle).toBeCloseTo(0.75 * Math.PI)
})
test('camera relative bearing follows turns without jumping at north', () => {
  expect(bearing(1, 0, Math.PI / 2)).toBeCloseTo(0)
  expect(bearing(0, -1, Math.PI / 2)).toBeCloseTo(-Math.PI / 2)
  expect(bearing(0, 1, -Math.PI)).toBeCloseTo(0)
  expect(bearing(0, -1, 2 * Math.PI - 0.01)).toBeCloseTo(0.01)
})
test('shared carts and dense markers retain both identities', () => {
  const set = participants({ players, carts: [{ driver: 2, passenger: 3, x: 74, z: 9 }] }, 1)
  expect(set[1].pose).toMatchObject({ room: '', x: 74, z: 9 })
  const grouped = clusters(
    set.map((p) => ({ ...p, x: p.pose.x, z: p.pose.z })),
    10,
    10,
  )
  expect(grouped).toHaveLength(1)
  expect(grouped[0].names).toEqual(['Comet', 'Pulsar'])
})

test('the minimap keeps a fixed world position until the pin crosses the actual rim', () => {
  const fixed = { ...outdoor, x: 123, z: 7 }
  for (const x of [0, 5, 38, 70, 123, 240]) {
    const pt = mapPoint(fixed, { ...map, x, mini: true }, pin)
    expect(pt.angle).toBeUndefined()
    expect(x + pt.x * 256).toBe(123)
    expect(pt.z * 256).toBe(7)
  }
})

test('the same compass bearing follows pitch while ground and flight anchors separate', async () => {
  const { PerspectiveCamera } = await import('three')
  const { screenPoint, compassOffset } = await import('../src/together/markers')
  const cam = new PerspectiveCamera(60, 1, 0.1, 1000)
  cam.position.y = 15
  for (const pitch of [-0.1, 0, 0.1]) {
    cam.rotation.set(pitch, 0, 0, 'YXZ')
    cam.updateMatrixWorld()
    const project = (y) => screenPoint({ x: 0, y, z: -100 }, cam, 0.42, 0.42)
    expect(project(2).z).toBeGreaterThan(0.5)
    expect(project(30).z).toBeLessThan(0.5)
    expect(project(2).x).toBe(0.5)
  }
  for (const pitch of [-1.1, -0.8, 0.8, 1.1]) {
    cam.rotation.x = pitch
    cam.updateMatrixWorld()
    const marker = screenPoint({ x: 0, y: pitch < 0 ? 100 : -80, z: -5 }, cam, 0.42, 0.42)
    expect(marker.z).toBeCloseTo(pitch < 0 ? 0.08 : 0.92)
  }
  expect(compassOffset(Math.PI / 4)).toBe(57)
  expect(compassOffset(-Math.PI / 2)).toBe(-114)
})

test('both scarf tails retain the woven bands when recoloured and reset', async () => {
  const { Object3D, Scene } = await import('three')
  const { avatars } = await import('../src/gameplay/avatar')
  const { scarf } = await import('../src/together/peers')
  const avatar = avatars(new Object3D(), new Scene())
  const tint = scarf(avatar)
  const ribbons = avatar.models.map((model) => model.children.find((m) => m.userData.tintScarf))
  const original = ribbons.map((m) => m.geometry.attributes.color.array.slice())
  tint(2)
  ribbons.forEach((m, i) => {
    const dyed = m.geometry.attributes.color.array
    expect(dyed.some((value, j) => value !== original[i][j])).toBe(true)
    expect(dyed.some((value, j) => value === original[i][j])).toBe(true)
  })
  tint()
  ribbons.forEach((m, i) => expect(m.geometry.attributes.color.array).toEqual(original[i]))
})

test('atlas names do not cover other pins on the same side of the map', () => {
  const pins = [
    { x: 100, y: 122, width: 130 },
    { x: 130, y: 100, width: 94 },
  ]
  const offsets = atlasPositions(pins, 400).map((point) => point.dy)
  const centers = pins.map(({ y }, i) => y + offsets[i])
  expect(Math.abs(centers[0] - centers[1])).toBeGreaterThanOrEqual(32)
  for (const center of centers)
    for (const pin of pins) expect(Math.abs(center - pin.y)).toBeGreaterThanOrEqual(25)
})
