// Presses into actions.
import { describe, expect, test } from 'vitest'
import { matchControls } from '../src/matchPlay/controls.js'
import { button, byId, click, event, fakeRoot, finger, showing } from './matchDomRig.js'

const me = { slot: 1, u: 0, v: 0 }

/** A live match in which I am slot 1. */
function view(more = {}) {
  return {
    phase: 'live', paused: null, me: 1, owner: -1, restart: null,
    players: [{ slot: 0, u: -17, v: 0 }, me], ball: { u: 10, v: 0 }, ...more,
  }
}

function rig({ root = fakeRoot() } = {}) {
  const world = { now: 1000, sprint: false, yaw: 0.5 }
  const acts = []
  const controls = matchControls({
    root,
    act: (action) => (acts.push(action), true),
    aim: () => world.yaw,
    sprint: () => world.sprint,
  }, { clock: () => world.now })
  return { controls, acts, world, root }
}

describe('keys', () => {
  test('Space charges a shot and lets it go, aimed where the player runs', () => {
    const { controls, acts, world } = rig()
    controls.tick(view({ owner: 1 }))
    expect(controls.charge()).toBeNull()
    controls.down('Space', false)
    expect(controls.charge()).toBe(0)
    world.now += 350
    expect(controls.charge()).toBeCloseTo(0.5)
    controls.down('Space', true)
    expect(acts).toEqual([])
    world.yaw = 1.5
    controls.up('Space')
    expect(acts).toEqual([{ kind: 'shot', yaw: 1.5, power: expect.closeTo(0.5) }])
    expect(controls.charge()).toBeNull()
    controls.up('Space')
    expect(acts).toHaveLength(1)
  })

  test('power stops at full', () => {
    const { controls, acts, world } = rig()
    controls.down('Space', false)
    world.now += 5000
    expect(controls.charge()).toBe(1)
    controls.up('Space')
    expect(acts[0].power).toBe(1)
  })

  test('F passes with the ball or one arriving, else calls for it', () => {
    const { controls, acts } = rig()
    controls.tick(view({ owner: 3 }))
    controls.down('KeyF', false)
    controls.tick(view({ owner: 1 }))
    controls.down('KeyF', false)
    controls.tick(view({ ball: { u: 1.5, v: 0 } }))
    controls.down('KeyF', false)
    controls.tick(view({ phase: 'restart', restart: { mine: true, kind: 'corner' } }))
    controls.down('KeyF', false)
    expect(acts.map((a) => a.kind)).toEqual(['call', 'pass', 'pass', 'pass'])
  })

  test('a spectator never counts as holding a loose ball', () => {
    const { controls, acts } = rig()
    controls.tick(view({ me: -1, owner: -1 }))
    controls.down('KeyF', false)
    expect(acts[0].kind).toBe('call')
  })

  test('R lobs, Q tackles even at a sprint, and only C slides', () => {
    const { controls, acts, world } = rig()
    controls.down('KeyR', false)
    controls.down('KeyQ', false)
    world.sprint = true
    controls.down('KeyQ', false)
    controls.down('KeyQ', true)
    controls.down('KeyC', false)
    controls.down('KeyC', true)
    controls.down('KeyW', false)
    expect(acts.map((a) => a.kind)).toEqual(['lob', 'tackle', 'tackle', 'slide'])
    expect(acts.every((a) => a.power === 0 && a.yaw === 0.5)).toBe(true)
  })

  test('a charge is dropped without a kick on cancel, pause or a stoppage', () => {
    const { controls, acts } = rig()
    for (const stop of [
      () => controls.cancel(),
      () => controls.tick(view({ paused: 'menu' })),
      () => controls.tick(view({ phase: 'goal' })),
      () => controls.tick(view({ phase: 'fulltime' })),
      () => controls.hide(),
    ]) {
      controls.down('Space', false)
      stop()
      expect(controls.charge()).toBeNull()
      controls.up('Space')
    }
    controls.down('Space', false)
    controls.tick(view({ phase: 'countdown' }))
    expect(controls.charge()).not.toBeNull()
    expect(acts).toEqual([])
  })
})

describe('touch buttons', () => {
  test('are there only during a match, and read by what they would do', () => {
    const { controls, root } = rig()
    expect(byId(root, 'matchPad')).toBeUndefined()
    controls.show()
    controls.show()
    const pad = byId(root, 'matchPad')
    expect(showing(pad)).toBe(true)
    expect(root.children).toHaveLength(1)
    controls.tick(view())
    expect(['Call', 'Tackle', 'Shoot'].every((text) => button(pad, text))).toBe(true)
    controls.tick(view({ owner: 1 }))
    expect(['Pass', 'Lob', 'Shoot'].every((text) => button(pad, text))).toBe(true)
    controls.tick(view({ phase: 'restart', restart: { mine: true, kind: 'throwin' } }))
    expect(button(pad, 'Throw')).toBeDefined()
    controls.hide()
    expect(byId(root, 'matchPad')).toBeUndefined()
  })

  test('are put away while a card is up', () => {
    const { controls, root } = rig()
    controls.show()
    const pad = byId(root, 'matchPad')
    for (const [more, shown] of [
      [{ paused: 'menu' }, false], [{ paused: 'away' }, false], [{ phase: 'fulltime' }, false],
      [{ phase: 'halftime' }, true], [{}, true],
    ]) {
      controls.tick(view(more))
      expect(showing(pad)).toBe(shown)
    }
  })

  test('Shoot charges under a second finger, and lets go on release', () => {
    const { controls, root, acts, world } = rig()
    controls.show()
    const shoot = button(root, 'Shoot')
    const down = finger(7)
    shoot.onpointerdown(down)
    expect(down.prevented).toBe(true)
    expect(shoot.captured).toEqual([7])
    world.now += 700
    shoot.onpointerup(finger(3))
    expect(acts).toEqual([])
    shoot.onpointerup(finger(7))
    expect(acts).toEqual([{ kind: 'shot', yaw: 0.5, power: 1 }])
    shoot.onlostpointercapture(finger(7))
    expect(acts).toHaveLength(1)
  })

  test('sliding off Shoot, or losing the finger, takes it back', () => {
    const { controls, root, acts } = rig()
    controls.show()
    const shoot = button(root, 'Shoot')
    shoot.onpointerdown(finger(1))
    shoot.onpointerup(finger(1, 300, 30))
    shoot.onpointerdown(finger(2))
    shoot.onpointercancel(finger(2))
    expect(controls.charge()).toBeNull()
    expect(acts).toEqual([])
  })

  test('the others act as the finger lands', () => {
    const { controls, root, acts, world } = rig()
    controls.show()
    controls.tick(view())
    button(root, 'Call').onpointerdown(finger(1))
    button(root, 'Tackle').onpointerdown(finger(2))
    // Sprinting does not turn a tackle into a slide: that has its own button.
    world.sprint = true
    button(root, 'Tackle').onpointerdown(finger(3))
    button(root, 'Slide').onpointerdown(finger(6))
    expect(showing(button(root, 'Slide'))).toBe(true)
    controls.tick(view({ owner: 1 }))
    expect(showing(button(root, 'Slide'))).toBe(false)
    button(root, 'Pass').onpointerdown(finger(4))
    button(root, 'Lob').onpointerdown(finger(5))
    expect(acts.map((a) => a.kind)).toEqual(['call', 'tackle', 'tackle', 'slide', 'pass', 'lob'])
  })

  test('a screen reader can press them, but a touch does not count twice', () => {
    const { controls, root, acts } = rig()
    controls.show()
    click(button(root, 'Shoot'))
    click(button(root, 'Call'))
    button(root, 'Call').onclick(event({ detail: 1 }))
    expect(acts.map((a) => a.kind)).toEqual(['shot', 'call'])
    expect(acts[0].power).toBe(0)
  })

  test('works with no page at all', () => {
    const { controls, acts } = rig({ root: null })
    controls.show()
    controls.tick(view({ owner: 1 }))
    controls.down('KeyF', false)
    controls.hide()
    expect(acts).toHaveLength(1)
  })
})
