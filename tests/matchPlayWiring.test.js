// matchPlay: the one object main.js talks to.
import { describe, expect, test } from 'vitest'
import { PerspectiveCamera, Scene } from 'three'
import { matchPlay } from '../src/matchPlay/index.js'
import { SAVE_KEY } from '../src/matchPlay/save.js'
import { FLAGS } from '../src/match/wire.js'
import { court, yawFromFace } from '../src/match/court.js'
import { toPitch, toWorld } from '../src/gameplay/soccer.js'
import { memory } from './matchPlayRig.js'
import { field, game } from './matchPlayWiringRig.js'

describe('before a match', () => {
  test('is idle and asks for nothing', () => {
    const { match, frame } = game()
    expect(match.active).toBe(false)
    expect(frame()).toBe(false)
    expect(match.speed(true)).toBeNull()
    expect(match.moveYaw()).toBeNull()
    expect(match.ownsCamera()).toBe(false)
    expect(match.busy()).toBe(false)
    expect(match.people()).toEqual([])
    expect(match.blocks(0, 0)).toBe(false)
  })

  test('offers one near a pitch, on foot, and G opens the setup card', () => {
    const { match, bag, press, world, p } = game()
    expect(match.offer()[0]).toBe('Play a match')
    match.offer()[1]()
    expect(bag.opened.choice).toMatchObject({ pitch: 0, format: 3, level: 0, minutes: 3, walls: false, team: 0 })
    bag.opened = null
    expect(press('KeyG')[0]).toBe(true)
    expect(bag.opened).not.toBeNull()
    expect(press('Space')[0]).toBe(false)
    world.mode = 1
    expect(match.offer()).toBeUndefined()
    world.mode = 0
    Object.assign(p, { x: 900, z: 900 })
    expect(match.offer()).toBeUndefined()
    expect(press('KeyG')[0]).toBe(false)
  })
})

describe('a match', () => {
  test('starts on the pitch, hides the free ball and remembers the choice', () => {
    const { match, start, world, p, settings, said, last, bag } = game()
    world.mode = 1
    start({ minutes: 5 })
    expect(match.active).toBe(true)
    expect(world.visits).toHaveLength(1)
    expect(world.visits[0]).toMatchObject({ room: '', pitch: 0 })
    expect(Math.abs(toPitch(0, p.x, p.z)[0])).toBeLessThan(field.halfLength)
    expect(world.suspended.at(-1)).toBe(0)
    expect(said('sound.unlock')).toHaveLength(1)
    expect(last('view.draw')[1]).toMatchObject({ phase: 'countdown', minutes: 5 })
    expect(last('figures.draw')[1].phase).toBe('countdown')
    expect(last('hud.update')[2]).toMatchObject({ charge: null, muted: false })
    expect(JSON.parse(settings.getItem('caltech.matchChoice'))).toMatchObject({ minutes: 5 })
    bag.opened = null
    match.setup()
    expect(bag.opened).toBeNull()
  })

  test('moves a player already on foot nearby, keeping their keys, and tells the room', () => {
    let jumps = 0
    const { match, start, world, p } = game({ room: () => ({ jump: () => jumps++ }) })
    start()
    expect(world.visits).toEqual([])
    expect(Math.abs(toPitch(0, p.x, p.z)[0])).toBeLessThan(field.halfLength)
    expect(jumps).toBe(1)
    expect(match.active).toBe(true)
  })

  test('says so when it cannot be set up', () => {
    const { match, start, world } = game()
    start({ format: 4 })
    expect(match.active).toBe(false)
    expect(world.notices).toHaveLength(1)
  })

  test('sets the pace: jog, sprint, carrying, charging', () => {
    const { match, start, run, bag } = game()
    start()
    expect(match.speed(false)).toBe(5.5)
    expect(match.speed(true)).toBe(8)
    bag.charge = 0.5
    expect(match.speed(false)).toBeCloseTo(5.5 * 0.7)
    bag.charge = null
    run(0.1)
    expect(match.busy()).toBe(true)
  })

  test('leaves pace and movement alone on a bike', () => {
    const { match, start, world, bag } = game()
    start()
    bag.yaw = 1.2
    expect(match.moveYaw()).toBe(1.2)
    world.mode = 2
    expect(match.speed(false)).toBeNull()
    expect(match.moveYaw()).toBeNull()
  })

  test('takes the camera when the camera module has one, and V gives it back', () => {
    const { match, start, bag, press, said } = game()
    start()
    expect(match.ownsCamera()).toBe(false)
    expect(press('KeyV')[0]).toBe(false)
    bag.yaw = 0.3
    const cam = new PerspectiveCamera()
    expect(match.ownsCamera()).toBe(true)
    match.camera(cam, 0.016)
    expect(said('camera.update')).toHaveLength(1)
    expect(press('KeyV')[0]).toBe(true)
    expect(match.ownsCamera()).toBe(false)
    expect(match.moveYaw()).toBeNull()
    match.camera(cam, 0.016)
    expect(said('camera.update')).toHaveLength(1)
  })

  test('swallows the keys that would leave it, and passes movement on', () => {
    const { match, start, press, said } = game()
    start()
    for (const code of ['Digit1', 'Digit2', 'Digit3', 'KeyP', 'KeyG']) expect(press(code)[0]).toBe(true)
    for (const code of ['KeyW', 'ArrowLeft', 'ShiftLeft', 'KeyM']) expect(press(code)[0]).toBe(false)
    const [handled, event] = press('Space')
    expect(handled).toBe(true)
    expect(event.prevented).toBe(true)
    for (const code of ['KeyF', 'KeyR', 'KeyQ', 'KeyC']) press(code)
    expect(said('controls.down').map(([, code]) => code)).toEqual(['Space', 'KeyF', 'KeyR', 'KeyQ', 'KeyC'])
    match.keyup({ code: 'Space' })
    match.keyup({ code: 'KeyW' })
    expect(said('controls.up')).toEqual([['controls.up', 'Space']])
    match.cancelHold()
    expect(said('controls.cancel').length).toBeGreaterThan(0)
  })

  test('Escape pauses with the menu, freezing the player, and again resumes', () => {
    const { match, start, press, frame, last } = game()
    start()
    expect(press('Escape')[0]).toBe(true)
    frame()
    expect(last('hud.update')[1].paused).toBe('menu')
    expect(match.speed(false)).toBe(0)
    expect(match.busy()).toBe(false)
    expect(match.offer()[0]).toBe('Resume match')
    press('Escape')
    frame()
    expect(last('hud.update')[1].paused).toBeNull()
    expect(match.offer()).toBeUndefined()
  })

  test('pauses a player who has gone away for a while, and brings them back', () => {
    const { match, start, run, press, last, world, p } = game()
    start()
    run(2, false)
    expect(last('hud.update')[1].paused).toBeNull()
    expect(press('Digit1')[0]).toBe(false)
    run(3, false)
    expect(last('hud.update')[1].paused).toBe('away')
    world.mode = 1
    Object.assign(p, { x: 900, z: 900 })
    expect(match.speed(false)).toBeNull()
    match.offer()[1]()
    expect(world.visits.at(-1).room).toBe('')
    run(0.1)
    expect(last('hud.update')[1].paused).toBeNull()
  })

  test('leaves the bike its brake and the way back to walking', () => {
    const { start, press, world } = game()
    start()
    world.mode = 2
    for (const code of ['Space', 'Digit1', 'KeyF']) expect(press(code)[0]).toBe(false)
    expect(press('Escape')[0]).toBe(true)
  })

  test('teleports rather than moves a player who cannot play when playing again', () => {
    const { start, frame, bag, world } = game()
    start()
    frame(false)
    bag.actions.restart()
    expect(world.visits).toHaveLength(1)
  })

  test('does not count anyone as away once it is over', () => {
    const storage = memory()
    const first = game({ storage })
    first.start({ minutes: 1 })
    first.run(4)
    const kept = JSON.parse(storage.getItem(SAVE_KEY))
    Object.assign(kept.state, { phase: 'live', restart: null, played: 3599, added: 0 })
    kept.state.opts.halves = 1
    storage.setItem(SAVE_KEY, JSON.stringify(kept))
    const { bag, run, last, match } = game({ storage })
    bag.offered.on.resume()
    run(1)
    expect(match.offer()[0]).toBe('Play again')
    run(5, false)
    expect(last('hud.update')[1]).toMatchObject({ phase: 'fulltime', paused: null })
  })

  test('gives the walkers round, the goals to bump into and the restart gap', () => {
    const { match, start, run, p } = game()
    start({ team: 1 })
    expect(match.people()).toHaveLength(5)
    const post = toWorld(0, field.halfLength + field.netDepth / 2, field.goalHalf)
    const mouth = toWorld(0, field.halfLength + 0.5, 0)
    expect(match.blocks(...post)).toBe(true)
    expect(match.blocks(...mouth)).toBe(false)
    run(3.2)
    const [x, z] = toWorld(0, 0.5, 0.5)
    const me = { x, z }
    // Eased out rather than thrown: it takes a few frames.
    match.constrain(me, 1 / 60)
    const [u, v] = toPitch(0, me.x, me.z)
    expect(Math.hypot(u - 0.5, v - 0.5)).toBeLessThan(0.3)
    for (let i = 0; i < 40; i++) match.constrain(me, 1 / 60)
    expect(Math.hypot(...toPitch(0, me.x, me.z))).toBeCloseTo(field.circle)
    const clear = { ...p }
    match.constrain(clear)
    expect(clear).toEqual(p)
  })

  test('sends presses with the way the player is running, else facing', () => {
    const { start, bag, stand, frame, run } = game()
    start()
    run(0.1)
    stand(-5, 0, 0, 1)
    frame()
    expect(bag.hands.aim()).toBeCloseTo(yawFromFace(0, 0, 1))
    for (let i = 1; i <= 3; i++) {
      stand(-5 + i * 0.1, 0, 0, 1)
      frame()
    }
    expect(bag.hands.aim()).toBeCloseTo(yawFromFace(0, 1, 0))
  })

  test('swings my leg when I kick', () => {
    const { start, run, frame, bag, p } = game()
    start()
    run(4.2)
    expect(bag.hands.act({ kind: 'pass', yaw: p.yaw, power: 0 })).toBe(true)
    frame()
    frame()
    expect(p.kick).toBeGreaterThan(0)
    run(0.5)
    expect(p.kick).toBeUndefined()
  })

  test('plays again, and quitting puts everything away', () => {
    const { match, start, run, bag, world, said, storage } = game()
    start()
    run(1)
    bag.actions.restart()
    run(0.1)
    expect(match.active).toBe(true)
    bag.actions.menu()
    bag.actions.resume()
    bag.actions.quit()
    expect(match.active).toBe(false)
    expect(world.suspended.at(-1)).toBeNull()
    for (const name of ['view.hide', 'figures.hide', 'hud.hide', 'controls.hide', 'sound.stop'])
      expect(said(name).length).toBeGreaterThan(0)
    expect(storage.getItem(SAVE_KEY)).toBeNull()
  })

  test('offers to resume after a reload, or to forget it', () => {
    const first = game()
    first.start()
    first.run(4)
    const { storage, world } = first
    const again = game({ storage, clock: undefined })
    expect(again.match.active).toBe(false)
    expect(again.bag.offered.saved.tick).toBeGreaterThan(0)
    again.bag.offered.on.resume()
    again.frame()
    expect(again.match.active).toBe(true)
    const kept = first.last('view.draw')[1]
    expect(toPitch(0, again.p.x, again.p.z)[0]).toBeCloseTo(kept.players[kept.me].u)
    const third = game({ storage })
    third.bag.offered.on.dismiss()
    expect(storage.getItem(SAVE_KEY)).toBeNull()
    expect(world.notices).toEqual([])
  })

  test('accepts the room hooks main.js calls', () => {
    const { match } = game()
    expect(() => {
      match.frame({ type: 'match' })
      match.sync({}, 'id', [])
      match.clear()
      match.leave()
    }).not.toThrow()
  })

  test('runs on the real screen modules', () => {
    const p = { x: 0, z: 0, yaw: 0, pitch: 0 }
    const match = matchPlay({
      scene: new Scene(), ground: () => 0, cam: new PerspectiveCamera(), p, keys: {},
      stickSprint: () => false, room: () => undefined, visit: (at) => Object.assign(p, at),
      modeIs: (mode) => mode === 0, notice: () => {},
    })
    const [x, z] = toWorld(0, 0, 0)
    Object.assign(p, { x, z })
    match.setup()
    expect(match.key({ code: 'KeyW' })).toBe(false)
    expect(match.tick(1000, 1 / 60, true)).toBe(false)
    match.camera(new PerspectiveCamera(), 1 / 60)
    match.cancelHold()
    match.leave()
    expect(FLAGS.stunned).toBe(1)
  })
})
