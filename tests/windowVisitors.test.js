import * as T from 'three'
import { expect, test, vi } from 'vitest'
import { visitors } from '../src/together/peers'
import { carts } from '../src/gameplay/carts'

test('a driver outside a window updates on the window clock, even on the final frame', () => {
  const scene = new T.Scene()
  const room = { scene: new T.Scene(), cam: new T.PerspectiveCamera() }
  const fleet = carts(
    scene,
    () => 0,
    () => false,
    true,
  )
  const car = fleet.models[0]
  car.occupied = true
  const windowPosition = car.position.clone().add(new T.Vector3(0, 2, 6))
  const rooms = { location: () => ({ current: room }), windowPosition }
  const peers = visitors({ scene, rooms, fleet })
  const me = { room: '017', x: 0, z: 0, y: 1.65 }
  const pose = {
    room: '',
    x: car.position.x,
    z: car.position.z,
    y: 0,
    yaw: car.yaw,
    mode: 2,
    pitch: 0,
  }
  const state = { players: [{ id: 2, slot: 1, look: 1, pose }], carts: [{ driver: 2 }] }
  const tag = { remove: vi.fn() }
  vi.stubGlobal('document', {
    createElement: () => tag,
    querySelector: () => ({ append: vi.fn() }),
  })
  try {
    peers.sync(state, 1)
    peers.advance(state, 1, 0.06)
    expect(peers.draw(state, me, 0, 0.06)).toBe(true)
    const rider = scene.children.at(-1)
    expect(rider).not.toBe(fleet.models.at(-1))
    expect(room.scene.children).toHaveLength(0)
    peers.labels(state)
    expect(tag.hidden).toBe(true)
    expect(rider.parent).toBe(scene)
    peers.painted()
    pose.z -= 0.5
    pose.yaw = 0.05
    // Movement does not invalidate the whole room on every interpolation.
    expect(peers.advance(state, 1, 0.06)).toBe(false)
    expect(peers.draw(state, me, 60, 0.06)).toBe(false)
    expect(car.position.z).toBeCloseTo(pose.z)
    expect(car.steer).not.toBe(0)
    expect(peers.windowChanged).toBe(true)
    peers.painted()
    peers.advance(state, 1, 0.06)
    peers.draw(state, me, 120, 0.06)
    expect(Math.abs(car.steer)).toBe(0)
    expect(peers.windowChanged).toBe(true)
    peers.painted()
    peers.advance(state, 1, 0.06)
    peers.draw(state, me, 180, 0.06)
    expect(peers.windowChanged).toBe(false)
    state.carts = []
    pose.mode = 1
    peers.advance(state, 1, 0.06)
    peers.draw(state, me, 190, 0.06)
    peers.painted()
    peers.advance(state, 1, 0.06)
    expect(peers.draw(state, me, 210, 0.06)).toBe(false)
    expect(peers.windowChanged).toBe(false)
    pose.x += 9
    peers.advance(state, 1, 0.06)
    peers.draw(state, me, 230, 0.06)
    expect(peers.windowChanged).toBe(true)
    peers.painted()
    // Looking away releases the visitor without waking an idle interior.
    rooms.windowPosition = undefined
    peers.draw(state, me, 240, 0.06)
    expect(rider.visible).toBe(false)
    pose.z -= 1
    expect(peers.advance(state, 1, 0.06)).toBe(false)
    expect(peers.draw(state, me, 300, 0.06)).toBe(false)
    expect(peers.windowChanged).toBe(false)
    peers.sync(null, 1)
    expect(tag.remove).toHaveBeenCalledOnce()
    expect(rider.parent).toBeNull()
  } finally {
    vi.unstubAllGlobals()
  }
})

test('an explicit jump across stacked landings never interpolates through the floor', () => {
  const peers = visitors({})
  const pose = { x:73, z:-324, y:4.13, mode:0, room:'', yaw:0, pitch:0 }
  const player = { id:2, pose }, state = { players:[player], carts:[] }
  peers.sync(state,1)
  peers.advance(state,1,1/60)
  player.pose = { ...pose, y:11.66 }
  peers.jump(2)
  peers.advance(state,1,1/60)
  expect(peers.position(2).y).toBe(11.66)
  expect(peers.velocity(2)).toBeUndefined()
  player.pose = { ...player.pose, x:73.4 }
  peers.advance(state,1,1/60)
  expect(peers.position(2).x).toBeGreaterThan(73)
  expect(peers.position(2).x).toBeLessThan(73.4)
})
