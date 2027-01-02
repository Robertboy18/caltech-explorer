import { expect, test } from 'vitest'
import { chargeFor, kickControls } from '../src/gameplay/kickControls'
import { kickVelocity, passVelocity } from '../src/gameplay/soccer'

function rig() {
  const world = { time: 1000, live: true, sprint: false, gap: 1, cancels: 0 }
  const kicks = []
  const shown = { charge: null, pad: false }
  const p = { yaw: 0.4, pitch: 0.1 }
  const controls = kickControls({
    soccer: {
      kick: (who, make) => kicks.push(make()),
      cancel: () => world.cancels++,
      trap: (on) => (world.trap = on),
      nearest: () => world.gap,
    },
    p,
    canKick: () => world.live,
    sprint: () => world.sprint,
    view: { charge: (v) => (shown.charge = v), pad: (v) => (shown.pad = v) },
    clock: () => world.time,
  })
  const after = (ms) => {
    world.time += ms
    return controls.tick()
  }
  return { world, kicks, shown, p, controls, after }
}

test('charge starts after a tap and is full at 0.75 s', () => {
  expect(chargeFor(0)).toBe(0)
  expect(chargeFor(150)).toBe(0)
  expect(chargeFor(450)).toBeCloseTo(0.5)
  expect(chargeFor(750)).toBe(1)
  expect(chargeFor(9000)).toBe(1)
})

test('a tap of Space is the ordinary kick, struck on release', () => {
  const { controls, kicks, after, p, shown } = rig()
  controls.down('Space')
  after(90)
  expect(kicks).toHaveLength(0)
  expect(shown.charge).toBeNull()
  controls.up('Space')
  expect(kicks).toEqual([kickVelocity(p.yaw, p.pitch, false)])
})

test('holding Space fills the bar and kicks harder, ignoring key repeat', () => {
  const { controls, kicks, after, p, shown, world } = rig()
  world.sprint = true
  controls.down('Space')
  after(450)
  expect(shown.charge).toBeCloseTo(0.5)
  controls.down('Space', true)
  after(600)
  expect(shown.charge).toBe(1)
  controls.up('Space')
  expect(shown.charge).toBeNull()
  expect(kicks).toEqual([kickVelocity(p.yaw, p.pitch, true, 1)])
})

test('F passes at once, and only once per press', () => {
  const { controls, kicks, p } = rig()
  controls.down('KeyF')
  controls.down('KeyF', true)
  controls.up('KeyF')
  expect(kicks).toEqual([passVelocity(p.yaw)])
})

test('other keys, and a release with no press, do nothing', () => {
  const { controls, kicks } = rig()
  controls.down('KeyE')
  controls.up('Space')
  expect(kicks).toHaveLength(0)
})

test('nothing is kicked while play is not possible', () => {
  const { controls, kicks, world, shown, after } = rig()
  world.live = false
  controls.down('Space')
  controls.down('KeyF')
  controls.up('Space')
  after(16)
  expect(kicks).toHaveLength(0)
  expect(shown.pad).toBe(false)
  expect(world.cancels).toBeGreaterThan(0)
})

test('mounting up or opening a menu drops a held kick', () => {
  const { controls, kicks, world, shown, after } = rig()
  controls.down('Space')
  after(500)
  world.live = false
  after(16)
  expect(shown.charge).toBeNull()
  world.live = true
  controls.up('Space')
  controls.down('Space')
  after(500)
  controls.up('Space', false)
  controls.down('Space')
  controls.cancel()
  controls.up('Space')
  expect(kicks).toHaveLength(0)
})

test('the charge bar only shows with a ball about', () => {
  const { controls, world, shown, after } = rig()
  world.gap = 40
  controls.down('Space')
  after(500)
  expect(shown.charge).toBeNull()
})

test('the touch buttons show within 5 m, and stay while held', () => {
  const { controls, world, shown, after } = rig()
  world.gap = 5.5
  after(16)
  expect(shown.pad).toBe(false)
  world.gap = 4.9
  after(16)
  expect(shown.pad).toBe(true)
  controls.press()
  world.gap = 9
  after(2000)
  expect(shown.pad).toBe(true)
  controls.release()
  after(16)
  expect(shown.pad).toBe(false)
})

test('the touch buttons linger a second after the ball has gone', () => {
  const { world, shown, after } = rig()
  after(16)
  world.gap = 20
  after(900)
  expect(shown.pad).toBe(true)
  after(200)
  expect(shown.pad).toBe(false)
})

test('a held kick asks for the ball to be trapped, until it is let go', () => {
  const { controls, world } = rig()
  controls.down('Space')
  expect(world.trap).toBe(true)
  controls.up('Space')
  expect(world.trap).toBe(false)
  controls.down('Space')
  controls.cancel()
  expect(world.trap).toBe(false)
})

test('a kick swings the leg once, then rests', () => {
  const { controls, p, after } = rig()
  expect(after(16)).toBe(false)
  controls.kicked()
  expect(after(100)).toBe(true)
  expect(p.kick).toBeGreaterThan(0)
  expect(p.kick).toBeLessThan(1)
  // One more frame to draw the leg back at rest.
  expect(after(500)).toBe(true)
  expect(p.kick).toBeUndefined()
  expect(after(16)).toBe(false)
})
