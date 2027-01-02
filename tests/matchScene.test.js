// The court as it is drawn: lines, goals, ball, rings, trail and arrow.
import { describe, expect, test } from 'vitest'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { matchView } from '../src/matchPlay/view.js'
import { edgeArrow } from '../src/matchPlay/arrow.js'
import { toPitch, toWorld } from '../src/gameplay/soccer.js'
import { court } from '../src/match/court.js'
import { event, match, see, set } from './matchSceneRig.js'

const slope = (x, z) => 2 + 0.002 * x + 0.001 * z

function drawn(s = match(), { quality = 'high', ground = slope, options } = {}) {
  const scene = new Scene()
  scene.userData.graphics = quality
  const screen = matchView(scene, ground)
  const draw = (next = s, more = options) => screen.draw(see(next, more), 1 / 60)
  draw()
  const named = (name) => scene.getObjectByName(name)
  return { scene, screen, draw, named }
}

/** Every vertex of a mesh, in court coordinates with its height over ground. */
function points(mesh, ground = slope, pitch = 0) {
  const at = mesh.geometry.attributes.position
  return Array.from({ length: at.count }, (_, i) => {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const [u, v] = toPitch(pitch, x, z)
    return { u, v, over: y - ground(x, z) }
  })
}

const visible = (scene) => {
  const list = []
  scene.traverseVisible((o) => (o.isMesh || o.isLine) && list.push(o))
  return list
}

describe('matchView', () => {
  test('adds nothing before a match', () => {
    const scene = new Scene()
    matchView(scene, slope).hide()
    expect(scene.children).toHaveLength(0)
  })

  for (const format of [2, 3, 5]) {
    test(`paints the lines of ${format} a side on the ground, with goals to match`, () => {
      const field = court(0, format)
      const { named } = drawn(match({ format }))
      const lines = points(named('match lines'))
      expect(lines.every((q) => q.over > 0.005 && q.over < 0.08)).toBe(true)
      expect(Math.max(...lines.map((q) => q.u))).toBeCloseTo(field.halfLength, 0)
      expect(Math.max(...lines.map((q) => q.v))).toBeCloseTo(field.halfWidth, 0)
      const nets = points(named('match nets'))
      expect(Math.max(...nets.map((q) => q.u))).toBeCloseTo(field.halfLength + field.netDepth, 2)
      expect(Math.min(...nets.map((q) => q.u))).toBeCloseTo(-field.halfLength - field.netDepth, 2)
      expect(Math.max(...nets.map((q) => Math.abs(q.v)))).toBeCloseTo(field.goalHalf, 2)
      expect(Math.max(...nets.map((q) => q.over))).toBeCloseTo(field.goalHeight, 1)
      expect(named('match posts').count).toBeGreaterThanOrEqual(6)
    })
  }

  test('leaves the painted pitch and its goals to themselves', () => {
    const { named } = drawn(match({ format: 'full' }))
    expect(named('match lines')).toBeUndefined()
    expect(named('match nets')).toBeUndefined()
  })

  test('draws a new court when the match moves to another', () => {
    const { named, draw, scene } = drawn()
    draw(match({ format: 5 }))
    expect(Math.max(...points(named('match lines')).map((q) => q.u))).toBeCloseTo(25, 0)
    expect(scene.getObjectsByProperty('name', 'match lines')).toHaveLength(1)
  })

  test('puts the ball over the ground with its shadow beneath, and rolls it', () => {
    const s = { ...match(), ball: { u: 3, v: 2, h: 1.2, du: 0, dv: 0, dh: 0 } }
    const { named, draw } = drawn(s)
    const [x, z] = toWorld(0, 3, 2)
    const ball = named('match ball')
    expect(ball.position.x).toBeCloseTo(x)
    expect(ball.position.y).toBeCloseTo(slope(x, z) + 1.2)
    expect(named('match shadow').position.y).toBeLessThan(slope(x, z) + 0.1)
    const before = ball.quaternion.clone()
    draw({ ...s, tick: 101, ball: { ...s.ball, u: 3.2 } })
    expect(ball.quaternion.angleTo(before)).toBeGreaterThan(0.1)
  })

  test('rings everyone on the court, then me and whom a pass would find', () => {
    let s = set(match(), 4, { offUntil: 500 })
    const { named, draw } = drawn(s)
    expect(named('match rings').count).toBe(6)
    s = set(set(s, 1, { u: 0, v: 0, fu: 1, fv: 0 }), 2, { u: 8, v: 1 })
    draw({ ...s, owner: 1, ball: { ...s.ball, u: 0.6 } })
    expect(named('match rings').count).toBe(7)
    draw(s, { me: -1 })
    expect(named('match rings').count).toBe(5)
  })

  test('rings the gap at a restart and takes it away after', () => {
    const restart = { kind: 'throwin', team: 0, u: 2, v: 12, taker: 1, readyAt: 0, deadline: 900, indirect: false }
    const s = { ...match(), phase: 'restart', restart, ball: { ...match().ball, u: 2, v: 12 } }
    const { named, draw } = drawn(s)
    const ring = named('match restart ring')
    expect(ring.visible).toBe(true)
    for (const q of points(ring)) {
      expect(Math.hypot(q.u - 2, q.v - 12)).toBeGreaterThan(3.7)
      expect(Math.hypot(q.u - 2, q.v - 12)).toBeLessThan(4.1)
      expect(q.over).toBeLessThan(0.15)
    }
    draw(match())
    expect(ring.visible).toBe(false)
  })

  test('trails a fast loose ball, but not on Low', () => {
    const fly = (quality, speed) => {
      const s = { ...match(), ball: { u: 0, v: 0, h: 0.5, du: speed, dv: 0, dh: 0 } }
      const made = drawn(s, { quality })
      for (let i = 1; i < 8; i++)
        made.draw({ ...s, tick: 100 + i, ball: { ...s.ball, u: (speed * i) / 60 } })
      return made.named('match trail')
    }
    expect(fly('high', 22).visible).toBe(true)
    expect(fly('high', 9).visible).toBe(false)
    expect(fly('low', 22)?.visible ?? false).toBe(false)
  })

  test('ripples the net a goal went into, then lets it hang still', () => {
    const s = match()
    const { named, draw } = drawn(s)
    const still = [...named('match nets').geometry.attributes.position.array]
    const moved = () => points(named('match nets')).map((q, i) => ({
      ...q, by: Math.abs(named('match nets').geometry.attributes.position.array[i * 3] - still[i * 3]) +
        Math.abs(named('match nets').geometry.attributes.position.array[i * 3 + 2] - still[i * 3 + 2]),
    })).filter((q) => q.by > 0.01)
    const scored = { ...s, phase: 'goal', ball: { ...s.ball, u: 19, v: 1, h: 1 }, events: [event(1, 'goal', { u: 19, v: 1 })] }
    draw({ ...scored, tick: 101 })
    draw({ ...scored, tick: 106 })
    expect(moved().length).toBeGreaterThan(0)
    expect(moved().every((q) => q.u > 0)).toBe(true)
    draw({ ...scored, tick: 400 })
    expect(moved()).toHaveLength(0)
  })

  test('takes few draw calls', () => {
    const s = { ...match({ format: 5 }), ball: { u: 0, v: 0, h: 1, du: 22, dv: 0, dh: 0 } }
    expect(visible(drawn(s).scene).length).toBeLessThanOrEqual(14)
  })

  test('hides everything when the match ends, and shows it for the next', () => {
    const { scene, screen, draw } = drawn()
    screen.hide()
    expect(visible(scene)).toHaveLength(0)
    draw()
    expect(visible(scene).length).toBeGreaterThan(4)
  })
})

test('points at the ball only for someone in the match', () => {
  const { named, draw } = drawn()
  expect(named('match arrow').visible).toBe(true)
  draw(match(), { me: -1 })
  expect(named('match arrow').visible).toBe(false)
  draw(match(), {})
  expect(named('match arrow').visible).toBe(true)
})

describe('edgeArrow', () => {
  const cam = new PerspectiveCamera(58, 2, 0.2, 100)
  cam.updateMatrixWorld()
  const at = (x, y, z) => edgeArrow(cam, new Vector3(x, y, z))

  test('is not wanted while the ball is on screen', () => {
    expect(at(0, 0, -10)).toBeNull()
    expect(at(8, 3, -10)).toBeNull()
  })

  test('sits at the edge and points at a ball off to one side', () => {
    const right = at(40, 0, -10)
    expect(right.x).toBeCloseTo(0.88)
    expect(right.y).toBeCloseTo(0)
    expect(right.angle).toBeCloseTo(0)
    const left = at(-40, 0, -10)
    expect(left.x).toBeCloseTo(-0.88)
    expect(Math.abs(left.angle)).toBeCloseTo(Math.PI)
    const above = at(0, 40, -10)
    expect(above.y).toBeCloseTo(0.72)
    expect(above.angle).toBeCloseTo(Math.PI / 2)
  })

  test('points the right way for a ball behind the camera', () => {
    expect(at(3, 0, 10).x).toBeCloseTo(0.88)
    expect(at(-3, 0, 10).x).toBeCloseTo(-0.88)
    expect(at(0, 0, 10).y).toBeCloseTo(-0.72)
  })
})
