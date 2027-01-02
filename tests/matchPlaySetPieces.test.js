// Set pieces on screen: the penalty camera, the taker's aim, the offside line,
// the sin bin, the setup switches and the sounds.
import { describe, expect, test } from 'vitest'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { matchCamera } from '../src/matchPlay/camera.js'
import { matchView } from '../src/matchPlay/view.js'
import { matchBody } from '../src/matchPlay/body.js'
import { matchMovement } from '../src/matchPlay/movement.js'
import { matchSetup } from '../src/matchPlay/setup.js'
import { matchSound } from '../src/matchPlay/sound.js'
import { toPitch, toWorld } from '../src/gameplay/soccer.js'
import { court, yawFromFace } from '../src/match/court.js'
import { SPEED } from '../src/match/config.js'
import { FLAGS } from '../src/match/wire.js'
import { fieldOfView } from '../src/engine/lens.js'
import { button, byId, click, fakeRoot, find } from './matchDomRig.js'
import { memory } from './matchPlayRig.js'
import { event, match, see, set } from './matchSceneRig.js'

const field = court(0, 3)
const ground = () => 0
const goalward = (team) => yawFromFace(0, team ? -1 : 1, 0)
const penalty = (team, more = {}) => ({
  kind: 'penalty', team, u: (team ? -1 : 1) * (field.halfLength - field.spot), v: 0,
  taker: team ? 4 : 1, readyAt: 200, deadline: 460, indirect: false, person: true, latest: 800, ...more,
})
const spotKick = (team, more = {}) =>
  match({ phase: 'restart', restart: penalty(team), ball: { u: penalty(team).u, v: 0, h: 0.17, du: 0, dv: 0, dh: 0 }, ...more })

describe('the penalty camera', () => {
  function framed(s, aspect = 16 / 9, camera = matchCamera(ground)) {
    const seen = see(s)
    const cam = new PerspectiveCamera(fieldOfView(0, aspect), aspect, 0.2, 1000)
    const [x, z] = toWorld(0, s.players[1].u, s.players[1].v)
    camera.update(cam, seen, 1, { x, z })
    cam.updateMatrixWorld()
    return { cam, camera, seen }
  }
  const onScreen = (cam, u, v, h = 0) => {
    const [x, z] = toWorld(0, u, v)
    const q = new Vector3(x, h, z).project(cam)
    return Math.abs(q.x) < 1 && Math.abs(q.y) < 1 && q.z < 1
  }

  test.each([[16 / 9], [9 / 19.5], [2.1]])('has the ball, both posts and the bar in view at %f', (aspect) => {
    for (const team of [0, 1]) {
      const end = team ? -1 : 1
      const { cam } = framed(spotKick(team), aspect)
      expect(onScreen(cam, penalty(team).u, 0, 0.17)).toBe(true)
      for (const v of [-field.goalHalf, field.goalHalf]) {
        expect(onScreen(cam, end * field.halfLength, v, 0)).toBe(true)
        expect(onScreen(cam, end * field.halfLength, v, field.goalHeight)).toBe(true)
      }
    }
  })

  test('looks at the goal being shot at, for the side defending it too', () => {
    const camera = matchCamera(ground)
    expect(camera.yaw(see(spotKick(1)))).toBeCloseTo(goalward(1))
    expect(camera.yaw(see(spotKick(0)))).toBeCloseTo(goalward(0))
    expect(camera.yaw(see(spotKick(1), { me: -1 }))).toBeCloseTo(goalward(1))
  })

  test('holds while the kick is in flight, then goes back', () => {
    const camera = matchCamera(ground)
    camera.yaw(see(spotKick(1)))
    const later = (tick) => see(match({ phase: 'live', tick }))
    expect(camera.yaw(later(130))).toBeCloseTo(goalward(1))
    expect(camera.yaw(later(400))).toBeCloseTo(goalward(0))
  })

  test('stays at the goal between the kicks of a shootout', () => {
    const camera = matchCamera(ground)
    const shootout = { taken: [[], []], kick: null }
    camera.yaw(see(spotKick(1, { shootout })))
    const shown = see(match({ phase: 'shootout', tick: 900, shootout }))
    expect(camera.yaw(shown)).toBeCloseTo(goalward(1))
  })

  test('forgets when reset, and for a new match', () => {
    const camera = matchCamera(ground)
    camera.yaw(see(spotKick(1)))
    camera.reset()
    expect(camera.yaw(see(match({ phase: 'live', tick: 101 })))).toBeCloseTo(goalward(0))
    camera.yaw(see(spotKick(1)))
    expect(camera.yaw(see(match({ id: 'other', phase: 'live', tick: 101 })))).toBeCloseTo(goalward(0))
  })
})

describe('the taker’s aim', () => {
  const restart = (kind, mine = true) => ({ kind, mine, readyAt: 10 })
  const seen = (kind, mine) => ({
    id: 'a', court: field, events: [], me: 0, players: [{ team: 0, flags: 0 }], tick: 0, restart: restart(kind, mine),
  })

  function aiming(kind) {
    const p = { yaw: goalward(0) }
    const body = matchBody(p)
    body.update(seen(kind), 0, 0.1)
    body.steer(seen(kind), 0, 0, goalward(0), true)
    return { p, body, turn: () => Math.atan2(Math.sin(p.yaw - goalward(0)), Math.cos(p.yaw - goalward(0))) }
  }

  test.each(['penalty', 'freekick'])('left and right turn a %s taker gradually', (kind) => {
    const { body, turn } = aiming(kind)
    expect(body.steer(seen(kind), 0, 1, goalward(0), true)).toEqual([0, 0])
    expect(turn()).toBeGreaterThan(0.02)
    expect(turn()).toBeLessThan(0.2)
    body.steer(seen(kind), 0, -1, goalward(0), true)
    expect(turn()).toBeCloseTo(0)
  })

  test('a penalty cannot be aimed back up the pitch', () => {
    const { body, turn } = aiming('penalty')
    for (let i = 0; i < 100; i++) body.steer(seen('penalty'), 0, 1, goalward(0), true)
    expect(turn()).toBeCloseTo((65 * Math.PI) / 180)
  })

  test('other restarts turn at once, as before', () => {
    const { p, body } = aiming('throwin')
    body.steer(seen('throwin'), 0, 1, goalward(0), true)
    expect(p.yaw).toBeCloseTo(goalward(0) + Math.PI / 2)
  })
})

describe('the sin bin', () => {
  function walker(flags, u, v) {
    const s = set(match(), 1, { u, v })
    const view = see(s)
    const shown = {
      ...view, phase: 'live',
      players: view.players.map((q) => (q.slot === 1 ? { ...q, flags } : q)),
    }
    const p = {}
    const [x, z] = toWorld(0, u, v)
    Object.assign(p, { x, z, yaw: 0 })
    const movement = matchMovement({
      p, keys: {}, modeIs: (m) => m === 0, camera: { yaw: () => null }, body: {}, charge: () => null,
      now: () => ({ shown, host: { constrain: (a, b) => [a, b] }, watching: false, gone: () => false }),
    })
    return { p, movement, at: () => toPitch(0, p.x, p.z) }
  }

  test('walks me off the nearer touchline and keeps me off', () => {
    const { p, movement, at } = walker(FLAGS.off, 3, -2)
    movement.constrain(p, 0.1)
    expect(at()[1]).toBeCloseTo(-3.2)
    for (let i = 0; i < 40; i++) movement.constrain(p, 0.1)
    expect(at()[1]).toBeLessThan(-field.halfWidth - 1)
    expect(at()[0]).toBeCloseTo(3)
  })

  test('leaves me alone when I am not in it', () => {
    const { p, movement, at } = walker(0, 3, -2)
    movement.constrain(p, 0.1)
    expect(at()[1]).toBeCloseTo(-2)
  })

  test('is no crawl, unlike being knocked down', () => {
    expect(walker(FLAGS.off, 0, 0).movement.speed(false)).toBe(SPEED.jog)
    expect(walker(FLAGS.stunned, 0, 0).movement.speed(false)).toBeCloseTo(SPEED.jog * SPEED.stunned)
  })
})

describe('lines on the grass', () => {
  function drawn() {
    const scene = new Scene()
    const view = matchView(scene, ground)
    const object = (name) => scene.getObjectByName(name)
    return { view, object }
  }

  test('the offside line shows where it was judged, for a second and a half', () => {
    const { view, object } = drawn()
    const s = match({ phase: 'live', tick: 100 })
    view.draw(see(s))
    expect(object('match offside line').visible).toBe(false)
    const offside = { ...s, events: [event(1, 'offside', { u: 6, v: 2, team: 1 })] }
    view.draw(see(offside))
    const line = object('match offside line')
    expect(line.visible).toBe(true)
    line.geometry.computeBoundingBox()
    const middle = line.geometry.boundingBox.getCenter(new Vector3())
    expect(toPitch(0, middle.x, middle.z)[0]).toBeCloseTo(6, 1)
    view.draw(see({ ...offside, tick: 189 }))
    expect(line.visible).toBe(true)
    view.draw(see({ ...offside, tick: 190 }))
    expect(line.visible).toBe(false)
  })

  test('an aim line leads from the ball when I take a free kick or penalty', () => {
    const { view, object } = drawn()
    const taking = spotKick(0)
    view.draw(see(taking))
    expect(object('match aim line').visible).toBe(true)
    view.draw(see(spotKick(1)))
    expect(object('match aim line').visible).toBe(false)
    view.draw(see(match({ phase: 'live' })))
    expect(object('match aim line').visible).toBe(false)
  })
})

describe('setup switches', () => {
  function rig(choice) {
    const root = fakeRoot()
    const cards = matchSetup(root)
    const started = []
    cards.open(choice, { start: (c) => started.push(c), close() {}, inRoom: false })
    const input = (name) => find(byId(root, 'matchCard'), (n) => n.tagName === 'INPUT' && n.name === name)
    const format = (n) => {
      const radio = find(byId(root, 'matchCard'), (node) => node.name === 'format' && node.value === String(n))
      radio.onchange()
    }
    const flip = (name, on) => {
      input(name).checked = on
      input(name).onchange()
    }
    const start = () => (click(button(byId(root, 'matchCard'), 'Kick off')), started.at(-1))
    return { input, format, flip, start }
  }

  test('offside follows the number of players until it is chosen', () => {
    const { input, format } = rig({ format: 3 })
    expect(input('offside').checked).toBe(false)
    format(5)
    expect(input('offside').checked).toBe(true)
    format(2)
    expect(input('offside').checked).toBe(false)
    expect(input('offside').disabled).toBe(true)
    format(3)
    expect(input('offside').disabled).toBe(false)
  })

  test('a chosen setting is kept, and goes with the choice', () => {
    const { format, flip, start, input } = rig({ format: 5 })
    flip('offside', false)
    format(3)
    format(5)
    expect(input('offside').checked).toBe(false)
    flip('decider', true)
    expect(start()).toMatchObject({ offside: false, decider: true })
  })

  test('the last choice comes back', () => {
    const { input, start } = rig({ format: 3, offside: true, decider: true })
    expect(input('offside').checked).toBe(true)
    expect(input('decider').checked).toBe(true)
    expect(start()).toMatchObject({ offside: true, decider: true })
  })

  test('untouched, neither is sent', () => {
    const choice = rig({ format: 3, decider: 'yes' }).start()
    expect(choice).not.toHaveProperty('offside')
    expect(choice).not.toHaveProperty('decider')
  })
})

describe('whistles and cards', () => {
  function heard(events) {
    let voices = 0
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} })
    const node = (more) => ({ connect: (to) => to, disconnect() {}, ...more })
    const voice = () => node({ start: () => voices++, stop() {}, frequency: param() })
    const ctx = {
      currentTime: 0, sampleRate: 10, state: 'running', destination: node({}),
      createGain: () => node({ gain: param() }), createOscillator: voice, createBufferSource: voice,
      createBiquadFilter: () => node({ frequency: param(), Q: param() }),
      createBuffer: () => ({ getChannelData: () => new Float32Array(30) }),
    }
    const sound = matchSound({ open: () => ({ ctx }), storage: memory(), vibrate() {} })
    sound.unlock()
    const at = (list) => ({ id: 'a', tick: 0, phase: 'live', me: 0, players: [{ team: 0 }], events: list })
    sound.update(at([]))
    sound.update(at(events.map(([kind, power = 0], i) => event(i + 1, kind, { power, team: 0 }))))
    return voices
  }

  test('one stoppage blows the whistle once, however many things it was for', () => {
    expect(heard([['foul'], ['freekick']])).toBe(heard([['foul']]))
  })

  test('a card has a sound of its own over the whistle, a red a longer one', () => {
    const foul = heard([['foul']])
    const yellow = heard([['foul'], ['card', 1], ['freekick']])
    expect(yellow).toBeGreaterThan(foul)
    expect(heard([['foul'], ['card', 2]])).toBeGreaterThan(yellow)
  })
})
