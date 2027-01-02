// What a hide-and-seek round does to moving about: the crouch, the limits on a
// player, how far cover is drawn and how the avatar and camera stoop.
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import * as T from 'three'
import { avatars } from '../src/gameplay/avatar'
import { chaseCamera, squatDrop } from '../src/gameplay/bike'
import { clipped, fairCover, ranges } from '../src/engine/distance'
import { hide } from '../src/gameplay/hide'
import { crouch } from '../src/gameplay/hide/crouch'
import { areaFor, gait, keepInArea } from '../src/rules/hide'

const area = areaFor('linde')
let source
function play(round) {
  source = { round: () => round, tag() {} }
  hide.use(source)
}
afterEach(() => {
  hide.release(source)
  crouch.set(false)
  fairCover(false)
})

describe('crouch', () => {
  test('toggles on and off and forgets the body heading', () => {
    crouch.toggle()
    expect(crouch.on).toBe(true)
    crouch.heading(1.2, false)
    crouch.toggle()
    expect(crouch.on).toBe(false)
    expect(crouch.body).toBeNull()
  })

  test('a still hider keeps its body while the view turns, and moving steers it', () => {
    crouch.set(true)
    expect(crouch.heading(0.4, false)).toBe(0.4)
    expect(crouch.heading(2.0, false)).toBe(0.4)
    expect(crouch.heading(1.1, true)).toBe(1.1)
    expect(crouch.heading(-2.0, false)).toBe(1.1)
  })

  test('a seeker, and anyone standing, faces where they are told', () => {
    expect(crouch.heading(0.3, false)).toBe(0.3)
    crouch.set(true)
    expect(crouch.heading(0.3, false, false)).toBe(0.3)
    expect(crouch.heading(2.3, false, false)).toBe(2.3)
    expect(crouch.body).toBeNull()
  })
})

describe('the limits of a round', () => {
  test('changes nothing with no round on', () => {
    const p = { x: 900, z: 900 }
    expect(hide.restricted()).toBe(false)
    expect(hide.active()).toBe(false)
    expect(hide.speed(true)).toBeUndefined()
    expect(hide.offer()).toBeNull()
    expect(hide.constrain(p)).toBe(false)
    expect(p).toEqual({ x: 900, z: 900 })
  })

  test('keeps a player inside the play area', () => {
    play({ phase: 'seeking', role: 'hider', area })
    const p = { x: area.x + area.r + 12, z: area.z }
    expect(hide.constrain(p)).toBe(true)
    expect(Math.hypot(p.x - area.x, p.z - area.z)).toBeLessThan(area.r)
    expect([p.x, p.z]).toEqual(keepInArea(area, area.x + area.r + 12, area.z))
    expect(hide.constrain(p)).toBe(false)
  })

  test('holds a blindfolded seeker still and keeps a crouch at its own pace', () => {
    play({ phase: 'hiding', role: 'seeker', area })
    expect(hide.speed(true)).toBe(0)
    play({ phase: 'seeking', role: 'seeker', area })
    expect(hide.speed(true)).toBe(gait.run)
    play({ phase: 'seeking', role: 'hider', area })
    expect(hide.speed(true)).toBe(gait.walk)
    expect(Math.min(hide.speed(true), gait.crouch)).toBe(gait.crouch)
  })
})

describe('cover during a round', () => {
  // One plant at the origin, drawn to 96 m normally and 54 m on a low level.
  function shrub(cover) {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1)
    mesh.setMatrixAt(0, new T.Matrix4())
    return clipped(mesh, 96, 54, cover)
  }
  const seen = (mesh, away, low, maximum) => {
    mesh.userData.range(new T.Vector3(away, 0, 0), low, maximum)
    return mesh.visible
  }

  test('each level keeps its own distance with no round on', () => {
    const mesh = shrub(true)
    expect(seen(mesh, 80, true, false)).toBe(false)
    expect(seen(mesh, 80, false, false)).toBe(true)
    expect(seen(mesh, 120, false, true)).toBe(true)
  })

  test('every level draws cover equally far in a round', () => {
    const mesh = shrub(true)
    fairCover(true)
    for (const [low, maximum] of [[true, false], [false, false], [false, true]]) {
      expect(seen(mesh, 90, low, maximum)).toBe(true)
      expect(seen(mesh, 110, low, maximum)).toBe(false)
    }
  })

  test('other planting and fittings keep their distances', () => {
    const mesh = shrub(false)
    fairCover(true)
    expect(seen(mesh, 80, true, false)).toBe(false)
    expect(seen(mesh, 120, false, true)).toBe(true)
  })

  test('says when it changes, and the next cull applies it without a step', () => {
    const scene = new T.Scene()
    scene.userData.graphics = 'performance'
    const mesh = shrub(true)
    scene.add(mesh)
    const cull = ranges(scene)
    const eye = new T.Vector3(80, 0, 0)
    cull(eye, true, null)
    expect(mesh.visible).toBe(false)
    expect(fairCover(true)).toBe(true)
    expect(fairCover(true)).toBe(false)
    cull(eye, true, null)
    expect(mesh.visible).toBe(true)
    expect(fairCover(false)).toBe(true)
    cull(eye, true, null)
    expect(mesh.visible).toBe(false)
  })
})

describe('the crouching avatar', () => {
  const ground = () => 0
  // The follow camera reads the window height to frame the view.
  beforeAll(() => vi.stubGlobal('innerHeight', 844))
  function actor() {
    const update = avatars(new T.PerspectiveCamera(), new T.Scene())
    const body = update.models[1]
    const draw = (pose, travel = 0, blocked = null) => {
      const p = { x: 0, z: 0, yaw: 0, pitch: 0, frameTime: 1 / 60, ...pose }
      update(0, 0, 0, 1, p, ground, travel, blocked, false, null, { floor: 0, heading: 0 })
      return { p, y: body.position.y, feet: body.userData.feet.map((f) => f.y + body.position.y) }
    }
    return draw
  }

  test('squats as far as the cannon lift, with its feet on the ground', () => {
    const draw = actor()
    const stood = draw({})
    const low = draw({ crouch: true })
    expect(squatDrop).toBeCloseTo(0.46)
    expect(stood.y - low.y).toBeCloseTo(squatDrop)
    for (const [i, height] of low.feet.entries()) expect(height).toBeCloseTo(stood.feet[i])
  })

  test('the local player eases down and a tumble stands on its own pose', () => {
    const draw = actor()
    const stood = draw({}).y
    expect(stood - draw({ crouch: true, squat: 0.5 }).y).toBeCloseTo(squatDrop / 2)
    // The start of a knock, before the body has tipped or bent.
    const knockdown = { age: 0, tilt: 0, yaw: 0 }
    expect(draw({ crouch: true, knockdown }).y).toBeCloseTo(stood)
  })

  test('takes a small stride while moving', () => {
    const gaitOf = (pose) => {
      const update = avatars(new T.PerspectiveCamera(), new T.Scene())
      const body = update.models[1]
      let reach = 0, lift = 0
      for (let i = 0; i < 90; i++) {
        const p = { x: 0, z: 0, yaw: 0, pitch: 0, frameTime: 1 / 60, ...pose }
        update(0, 0, 0, 1, p, ground, gait.crouch / 60, null, false, null, { floor: 0, heading: 0 })
        for (const foot of body.userData.feet) {
          reach = Math.max(reach, Math.abs(foot.z))
          lift = Math.max(lift, foot.y + body.position.y)
        }
      }
      return { reach, lift }
    }
    const walking = gaitOf({}), crouched = gaitOf({ crouch: true })
    expect(crouched.reach).toBeGreaterThan(0.1)
    expect(crouched.reach).toBeLessThan(walking.reach * 0.8)
    expect(crouched.lift).toBeLessThan(walking.lift)
  })

  test.each([
    ['first person', true],
    ['following', false],
  ])('lowers the %s camera by the same drop', (_, firstPerson) => {
    const height = (crouched) => {
      const cam = new T.PerspectiveCamera()
      const update = avatars(cam, new T.Scene())
      const p = { x: 0, z: 0, yaw: 0, pitch: 0.17, frameTime: 1 / 60, firstPerson, crouch: crouched }
      update(0, 0, 0, 1.6, p, ground, 0, () => false, false, null, { floor: 0, heading: 0 })
      return cam.position.y
    }
    expect(height(false) - height(true)).toBeCloseTo(squatDrop)
    if (firstPerson) expect(height(true)).toBeCloseTo(1.23)
  })

  test('leaves the camera function itself alone for everyone standing', () => {
    const cam = new T.PerspectiveCamera()
    chaseCamera({ x: 0, z: 0, yaw: 0, pitch: 0, orbit: 0, firstPerson: true }, cam, ground, () => false, 0)
    expect(cam.position.y).toBeCloseTo(1.69)
  })
})
