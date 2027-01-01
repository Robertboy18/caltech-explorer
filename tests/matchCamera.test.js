// The match camera: fixed toward the goal I attack, following me and the ball.
import { describe, expect, test } from 'vitest'
import { PerspectiveCamera, Vector3 } from 'three'
import { matchCamera } from '../src/matchPlay/camera.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { yawFromFace } from '../src/match/court.js'
import { fieldOfView } from '../src/engine/lens.js'
import { match, see, set } from './matchSceneRig.js'

const ground = () => 0

function scene({ me = [0, 0], ball = [2, 0], aspect = 16 / 9, patch = {}, slot = 1 } = {}) {
  let s = set(match(patch), slot, { u: me[0], v: me[1] })
  s = { ...s, ball: { ...s.ball, u: ball[0], v: ball[1] } }
  const view = see(s, { me: slot })
  const cam = new PerspectiveCamera(fieldOfView(0, aspect), aspect, 0.2, 1000)
  const [x, z] = toWorld(0, me[0], me[1])
  return { s, view, cam, p: { x, z } }
}

function place(options) {
  const camera = matchCamera(ground)
  const made = scene(options)
  camera.update(made.cam, made.view, 1 / 60, made.p)
  made.cam.updateMatrixWorld()
  return { ...made, camera }
}

/** Where a court point lands on the screen. */
function screen(cam, u, v, h = 0) {
  const [x, z] = toWorld(0, u, v)
  return new Vector3(x, h, z).project(cam)
}

const inside = (q) => Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1

describe('matchCamera.yaw', () => {
  test('looks toward the goal my team attacks, and turns with the ends', () => {
    const camera = matchCamera(ground)
    expect(camera.yaw(scene().view)).toBeCloseTo(yawFromFace(0, 1, 0))
    expect(camera.yaw(scene({ slot: 4 }).view)).toBeCloseTo(yawFromFace(0, -1, 0))
    expect(camera.yaw(scene({ patch: { sides: [-1, 1], period: 2 } }).view))
      .toBeCloseTo(yawFromFace(0, -1, 0))
  })

  test('has nothing to show in a lobby or without a court', () => {
    const camera = matchCamera(ground)
    expect(camera.yaw(scene({ patch: { phase: 'lobby' } }).view)).toBeNull()
    expect(camera.yaw({ phase: 'live' })).toBeNull()
    expect(camera.yaw(undefined)).toBeNull()
  })

  test('looks across the court for a spectator', () => {
    const view = see(match(), { me: -1 })
    expect(matchCamera(ground).yaw(view)).toBeCloseTo(yawFromFace(0, 0, -1))
  })
})

describe('matchCamera.update', () => {
  test('sits behind and above, with the goal I attack up the screen', () => {
    const { cam } = place()
    expect(cam.position.y).toBeCloseTo(13.5)
    // 8 m behind the focus, which is 0.65 me and 0.35 ball.
    const [x, z] = toWorld(0, 0.7 - 8, 0)
    expect(cam.position.x).toBeCloseTo(x)
    expect(cam.position.z).toBeCloseTo(z)
    expect(screen(cam, 18, 0).y).toBeGreaterThan(screen(cam, 0, 0).y)
    expect(screen(cam, 0, 0).x).toBeCloseTo(0)
    expect(inside(screen(cam, 0, 0))).toBe(true)
    expect(inside(screen(cam, 2, 0))).toBe(true)
  })

  test.each([16 / 9, 390 / 844, 2.4])('keeps me in the picture when the ball is far ahead, aspect %f', (aspect) => {
    const { cam } = place({ me: [-15, 0], ball: [17, 0], aspect })
    const feet = screen(cam, -15, 0), head = screen(cam, -15, 0, 1.8)
    expect(inside(feet)).toBe(true)
    expect(inside(head)).toBe(true)
    expect(feet.y).toBeGreaterThan(-0.85)
    // The focus still leans toward the ball.
    expect(feet.y).toBeLessThan(0)
  })

  test('pulls back, and no more than 8 m, when the ball is behind me', () => {
    const near = place({ me: [6, 0], ball: [8, 0] }).cam.position.y
    const behind = place({ me: [6, 0], ball: [-8, 0] })
    expect(behind.cam.position.y).toBeGreaterThan(near)
    expect(inside(screen(behind.cam, -8, 0))).toBe(true)
    const far = place({ me: [17, 0], ball: [-18, 0] }).cam.position.y
    expect(far).toBeCloseTo((13.5 * 19) / 11)
  })

  test('stands further off on a tall screen, up to 1.6 times', () => {
    const phone = place({ aspect: 390 / 844 }).cam.position.y
    expect(phone).toBeCloseTo(13.5 * 1.6)
    expect(place({ aspect: 1 }).cam.position.y).toBeCloseTo(13.5)
    expect(place({ aspect: 0.8 }).cam.position.y).toBeCloseTo(13.5 * 1.25)
  })

  test('keeps me on a tall screen when the ball is far to one side', () => {
    const { cam } = place({ me: [-4, 9], ball: [-3, -12], aspect: 390 / 844 })
    expect(Math.abs(screen(cam, -4, 9, 1).x)).toBeLessThan(0.9)
  })

  test('eases after the ball, and reset starts in place', () => {
    const { camera, cam, p } = place()
    const before = cam.position.clone()
    const moved = scene({ ball: [12, 6] }).view
    camera.update(cam, moved, 1 / 60, p)
    const step = cam.position.distanceTo(before)
    const settled = place({ ball: [12, 6] }).cam.position
    expect(step).toBeGreaterThan(0)
    expect(step).toBeLessThan(settled.distanceTo(before) * 0.2)
    for (let i = 0; i < 180; i++) camera.update(cam, moved, 1 / 60, p)
    expect(cam.position.distanceTo(settled)).toBeLessThan(0.01)
    camera.reset()
    camera.update(cam, scene().view, 1 / 60, p)
    expect(cam.position.distanceTo(before)).toBeLessThan(1e-6)
  })

  test('snaps rather than swings when the ends change', () => {
    const { camera, cam, p } = place()
    const view = scene({ patch: { sides: [-1, 1], period: 2 } }).view
    camera.update(cam, view, 1 / 60, p)
    const fresh = matchCamera(ground), other = cam.clone()
    fresh.update(other, view, 1 / 60, p)
    expect(cam.position.distanceTo(other.position)).toBeLessThan(1e-6)
  })

  test('stays above rising ground', () => {
    const camera = matchCamera(() => 3)
    const { cam, view, p } = scene()
    camera.update(cam, view, 1 / 60, p)
    expect(cam.position.y).toBeCloseTo(16.5)
  })

  test('shows a spectator the ball from the side', () => {
    const view = see({ ...match(), ball: { u: 9, v: -3, h: 0.17, du: 0, dv: 0, dh: 0 } }, { me: -1 })
    const cam = new PerspectiveCamera(58, 16 / 9, 0.2, 1000)
    matchCamera(ground).update(cam, view, 1 / 60, { x: 0, z: 0 })
    cam.updateMatrixWorld()
    expect(inside(screen(cam, 9, -3))).toBe(true)
    expect(screen(cam, 12, 0).x).not.toBeCloseTo(screen(cam, 6, 0).x)
    expect(cam.position.y).toBeGreaterThan(8)
  })
})
