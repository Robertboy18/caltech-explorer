import { expect, test } from 'vitest'
import { acceptMove } from '../rooms/motion'
import { createWorld } from '../rooms/world'
import { staticBlock, nearDetail, stemBlock, ground } from '../rooms/playfield'
import { canRide } from '../src/gameplay/motion'

const x = 21.373203509195378,
  z = -230.98856997256564,
  r = 0.2736700823552751
const touches = (u, v, extra) => Math.hypot(u - x, v - z) <= r + extra

test.each([0, 2])('keep redirected arrivals clear of the trunk by path 50, mode %s', (mode) => {
  const player = { id: 1 }
  const target = {
    x: 21.37,
    z: -230.34,
    y: ground(21.37, -230.34),
    yaw: -1.57,
    pitch: 0,
    mode,
    room: '',
  }
  const room = {
    players: [player, { id: 2, pose: target }],
    world: createWorld(Date.UTC(2026, 11, 28)),
    carts: [],
  }
  // A player already moving can hug this side. Only the room-selected
  // substitute must test for the stem and both ends of a bike.
  expect(nearDetail(x, z, 2)).toBe(false)
  expect(staticBlock(target.x, target.z)).toBe(false)
  const clear = ({ x, z, yaw }) =>
    mode === 2
      ? canRide(x, z, yaw, ground, (a, b, w) => touches(a, b, w ? 0.365 : 0.36))
      : !touches(x, z, 0.22)
  expect(clear(target)).toBe(true)
  const { pose, correct } = acceptMove(room, player, { ...target }, 2000, true)
  expect(correct).toBe(true)
  expect(Math.hypot(pose.x - target.x, pose.z - target.z)).toBeGreaterThan(0.58)
  expect(clear(pose), JSON.stringify(pose)).toBe(true)
})

test('the survey keeps ground-level contacts and rounds outwards even at a tile seam', async () => {
  const { surveyTrunks } = await import('../scripts/room-stems.mjs')
  const seen = [],
    trunks = []
  const collector = surveyTrunks({ circle: (...contact) => seen.push(contact) }, () => 2, trunks)
  collector.circle(-8.0049, 15.9951, 0.277, 1.96, 6)
  collector.circle(-7.3, 18, 0.13, 5.1, 9)
  collector.circle(2.4, 15, 0.12, -1, 1)
  expect(seen).toHaveLength(3)
  expect(trunks).toHaveLength(1)
  const [[u, v, w]] = trunks
  expect([u, v]).toEqual([-800, 1600])
  expect(w / 100).toBeGreaterThanOrEqual(0.277 + Math.hypot(0.0049, 0.0049))
  expect(w / 100).toBeLessThan(0.3)
})

test('a rounded tangent does not depend on which side the room checks', () => {
  // The measured root is packed at (-72.09,-136.77) with a .24 m radius.
  for (const side of [-1, 1]) {
    expect(stemBlock(-72.09, -136.77 + side * 0.46, 0.22)).toBe(true)
    expect(stemBlock(-72.09, -136.77 + side * 0.47, 0.22)).toBe(false)
  }
})
