// What playtests found wrong on the screen: the hidden ball, the net after a
// restart, blind passes, invisible walls, throw-ins run back out, and tackles
// that showed nothing.
import { describe, expect, test } from 'vitest'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { matchView } from '../src/matchPlay/view.js'
import { matchCamera } from '../src/matchPlay/camera.js'
import { hides } from '../src/matchPlay/arrow.js'
import { figurePoser } from '../src/matchPlay/poses.js'
import { SAVE_KEY } from '../src/matchPlay/save.js'
import { setRestart } from '../src/match/restarts.js'
import { assign, createMatch } from '../src/match/state.js'
import { V } from '../src/match/config.js'
import { yawFromFace } from '../src/match/court.js'
import { toPitch, toWorld } from '../src/gameplay/soccer.js'
import { event, match, see, set } from './matchSceneRig.js'
import { field, game } from './matchPlayWiringRig.js'
import { memory, rig } from './matchPlayRig.js'

const flat = () => 0

describe('the ball behind my own figure', () => {
  const feet = new Vector3(0, 0, 0)
  const eye = new Vector3(0, 9, 10)

  test('is known to be hidden only while I stand between it and the eye', () => {
    expect(hides(eye, new Vector3(0, 0.1, -0.8), feet)).toBe(true)
    expect(hides(eye, new Vector3(0, 0.1, 0.8), feet)).toBe(false)
    expect(hides(eye, new Vector3(1.5, 0.1, -0.8), feet)).toBe(false)
    expect(hides(eye, new Vector3(0, 0.1, -12), feet)).toBe(false)
  })

  test('is seen from steeply enough above', () => {
    const s = set(match(), 1, { u: 0, v: 0 })
    const cam = new PerspectiveCamera(58, 16 / 9, 0.2, 1000)
    const [px, pz] = toWorld(0, 0, 0)
    matchCamera(flat).update(cam, see(s), 1 / 60, { x: px, z: pz })
    const down = -cam.rotation.x
    expect(down).toBeGreaterThan((44 * Math.PI) / 180)
    expect(cam.position.y).toBeGreaterThanOrEqual(13)
    // And the far goal mouth is still in the picture, clear of the scoreboard.
    cam.updateMatrixWorld()
    const [x, z] = toWorld(0, field.halfLength, 0)
    expect(new Vector3(x, 0, z).project(cam).y).toBeLessThan(0.7)
  })

  test('gets a marker over it, and shows well through the figure', () => {
    const scene = new Scene()
    matchView(scene, flat).draw(see(match()))
    expect(scene.getObjectByName('match beacon')).toBeDefined()
    const through = scene.getObjectByName('match ball').children[0]
    expect(through.material.opacity).toBeGreaterThanOrEqual(0.8)
  })
})

describe('the court as drawn', () => {
  const drawn = (s) => {
    const scene = new Scene()
    const screen = matchView(scene, flat)
    screen.draw(see(s))
    return { scene, screen, draw: (next) => screen.draw(see(next)) }
  }

  test('hangs the net still again in a new match', () => {
    const s = match()
    const { scene, draw } = drawn(s)
    const nets = () => [...scene.getObjectByName('match nets').geometry.attributes.position.array]
    const still = nets()
    const scored = { ...s, phase: 'goal', tick: 7200, ball: { ...s.ball, u: 19, v: 0, h: 1 }, events: [] }
    draw(scored)
    draw({ ...scored, events: [event(1, 'goal', { u: 19 })] })
    draw({ ...scored, tick: 7206 })
    expect(nets()).not.toEqual(still)
    draw({ ...s, id: 'again', tick: 0 })
    draw({ ...s, id: 'again', tick: 60 })
    const after = nets()
    expect(after.every(Number.isFinite)).toBe(true)
    after.forEach((x, i) => expect(Math.abs(x - still[i])).toBeLessThan(1e-3))
  })

  test('has boards round an arena, and none otherwise', () => {
    const open = drawn(match()).scene
    expect(open.getObjectByName('match walls')).toBeUndefined()
    const s = match()
    const walled = drawn({ ...s, opts: { ...s.opts, walls: true } }).scene
    const at = walled.getObjectByName('match walls').geometry.attributes.position
    const heights = Array.from({ length: at.count }, (_, i) => at.getY(i))
    expect(Math.max(...heights)).toBeGreaterThan(0.3)
    expect(Math.max(...heights)).toBeLessThan(0.8)
  })

  test('tints the match court to set it apart from the painted pitch', () => {
    const turf = drawn(match()).scene.getObjectByName('match turf')
    expect(turf.material.transparent).toBe(true)
  })

  test('points to each outfield team mate, for when they are off screen', () => {
    const { scene } = drawn(match({ format: 5 }))
    const arrows = scene.getObjectsByProperty('name', 'match mate arrow')
    expect(arrows.filter((a) => a.visible)).toHaveLength(3)
  })
})

describe('a diving keeper', () => {
  test('has his arms out almost as soon as the dive starts', () => {
    const roll = (since) => {
      const s = set(match({ tick: 100 }), 3, {
        u: 17, v: 0, fu: -1, fv: 0, dive: { start: 100 - since, until: 160 - since, u: 17, v: 2, h: 1 },
      })
      const keeper = figurePoser(flat)(see(s)).find((f) => f.person.slot === 3)
      return Math.abs(keeper.person.roll)
    }
    expect(roll(3)).toBeGreaterThan(0.8)
  })
})

/** A saved match resumed, at a restart of mine or whatever patch says. */
function resumed(build) {
  const storage = memory()
  const made = assign(createMatch({ seed: 4, tick: 100, format: 3, pitch: 0 }), 1, 'you')
  const state = build({ ...made, phase: 'live', played: 100 })
  storage.setItem(SAVE_KEY, JSON.stringify({ v: V, at: 5_000_000, state }))
  const g = game({ storage })
  g.bag.offered.on.resume()
  g.frame()
  return g
}

const throwIn = () => resumed((s) => {
  const placed = set(s, 1, { u: 3, v: field.halfWidth - 2 })
  return setRestart(placed, { kind: 'throwin', team: 0, u: 3, v: field.halfWidth })
})

describe('taking a restart', () => {
  const up = (g) => g.last('view.draw')[1]

  test('holds me at the spot while the keys only turn me', () => {
    const g = throwIn()
    g.bag.yaw = yawFromFace(0, 1, 0)
    expect(up(g).restart.mine).toBe(true)
    expect(g.match.steer(0, 0)).toEqual([0, 0])
    const before = g.p.yaw
    expect(g.match.steer(0, 1)).toEqual([0, 0])
    expect(g.p.yaw).not.toBeCloseTo(before)
    const me = { x: g.p.x + 2, z: g.p.z }
    g.match.constrain(me)
    expect([me.x, me.z]).toEqual([expect.closeTo(g.p.x), expect.closeTo(g.p.z)])
  })

  test('ignores keys still held from before the whistle until they are let go', () => {
    const g = throwIn()
    g.bag.yaw = yawFromFace(0, 1, 0)
    const facing = g.p.yaw
    for (let i = 0; i < 3; i++) expect(g.match.steer(0, 1)).toEqual([0, 0])
    expect(g.p.yaw).toBeCloseTo(facing)
    g.match.steer(0, 0)
    g.match.steer(1, 0)
    expect(g.p.yaw).toBeCloseTo(g.bag.yaw)
  })
})

describe('a tackle of mine', () => {
  function sliding(kind = 'slide') {
    const g = resumed((s) => ({ ...set(s, 1, { u: 0, v: 0 }), ball: { ...s.ball, u: 10, v: 8 } }))
    g.stand(0, 0, 1, 0)
    g.run(0.1)
    g.bag.yaw = yawFromFace(0, 1, 0)
    expect(g.bag.hands.act({ kind, yaw: yawFromFace(0, 1, 0), power: 0 })).toBe(true)
    g.frame()
    return g
  }

  test('carries me along the lunge and lays me back', () => {
    const g = sliding()
    const [f, s] = g.match.steer(0, -1)
    expect(f).toBeCloseTo(1)
    expect(s).toBeCloseTo(0)
    expect(g.match.speed(false)).toBe(8)
    g.run(0.3)
    expect(g.p.tilt).toBeLessThan(-0.7)
  })

  test('says when it misses, and leaves me tumbled for a moment', () => {
    const g = sliding()
    g.run(0.9)
    expect(g.last('hud.update')[2].cue).toMatch(/Missed/)
    expect(g.p.tilt).toBeGreaterThan(0.5)
    g.run(2)
    expect(g.p.tilt).toBeUndefined()
    expect(g.last('hud.update')[2].cue).toBe('')
  })

  test('leans into a standing tackle', () => {
    const g = sliding('tackle')
    g.run(0.2)
    expect(g.p.tilt).toBeGreaterThan(0.25)
  })

  test('stops posing me once the match is left', () => {
    const g = sliding()
    g.run(0.2)
    g.match.leave()
    expect(g.p.tilt).toBeUndefined()
  })
})

describe('leaving the pitch', () => {
  test('lets a paused player walk off, and brings them back on Resume', () => {
    const g = game()
    g.start()
    g.run(4)
    g.press('Escape')
    g.frame()
    expect(g.match.speed(false)).toBe(0)
    g.p.x += 300
    expect(g.match.speed(false)).toBeNull()
    g.bag.actions.resume()
    g.frame()
    expect(Math.hypot(...toPitch(0, g.p.x, g.p.z))).toBeLessThan(field.halfLength + 2)
  })

  test('after full time ends the match altogether', () => {
    const g = resumed((s) => ({ ...s, opts: { ...s.opts, halves: 1, minutes: 1 }, played: 3590 }))
    g.run(1)
    expect(g.match.active).toBe(true)
    g.p.x += 400
    g.run(5)
    expect(g.match.active).toBe(false)
  })
})

describe('the cards before a match', () => {
  function cards() {
    const log = []
    let open = false
    const setup = () => ({
      get isOpen() { return open },
      open: () => { open = true },
      offerResume: (saved) => { open = true; log.push(saved.id) },
      close: () => { open = false },
      key: () => false,
    })
    return { setup, log, showing: () => open }
  }

  test('go when the player can no longer play', () => {
    const c = cards()
    const g = game({ parts: { setup: c.setup } })
    g.match.setup()
    g.frame()
    expect(c.showing()).toBe(true)
    g.frame(false)
    expect(c.showing()).toBe(false)
  })

  test('offer the saved match again once they can', () => {
    const first = game()
    first.start()
    first.run(4)
    const c = cards()
    const g = game({ storage: first.storage, parts: { setup: c.setup } })
    g.frame()
    g.frame(false)
    expect(c.showing()).toBe(false)
    g.frame()
    expect(c.showing()).toBe(true)
    expect(c.log).toHaveLength(2)
  })
})

describe('coming back to the tab', () => {
  test('finds the match paused with its menu', () => {
    const r = rig()
    r.host.start()
    r.run(0.5)
    r.doc.hidden = true
    r.doc.listeners.visibilitychange()
    r.doc.hidden = false
    r.doc.listeners.visibilitychange()
    expect(r.run(0.5)).toMatchObject({ tick: 30, paused: 'menu' })
    r.host.pause('menu', false)
    r.frame()
    expect(r.frame().tick).toBeGreaterThan(30)
  })
})
