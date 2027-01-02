import { test, expect } from 'vitest'
import {
  approach,
  barrelSpan,
  carried,
  carriageSpan,
  deckHalf,
  deckHeight,
  deckReach,
  fall,
  fallAt,
  fallTime,
  grip,
  gripHeight,
  lift,
  liftAt,
  liftPose,
  liftTime,
  muzzle,
  raisedAfter,
  releaseAngle,
  restAngle,
  stations,
  trail,
  trunnion,
  turn,
} from '../src/gameplay/cannonTip'

const riser = 0.24,
  stride = 0.12,
  drop = restAngle()

test('the raised spine climbs from the bricks to the muzzle in walkable strides', () => {
  // The lead-in meets the bricks beyond the reach of the last slab.
  expect(approach).toBeGreaterThan(3.15 + 0.22)
  expect(deckHeight(approach)).toBe(0)
  expect(deckHeight(approach + 0.01)).toBeUndefined()
  expect(deckHeight(muzzle - 0.01)).toBeUndefined()
  expect(deckHeight(muzzle)).toBeGreaterThan(3)
  for (let v = approach; v - stride >= muzzle; v -= stride)
    expect(Math.abs(deckHeight(v - stride) - deckHeight(v)), String(v)).toBeLessThan(riser)
})

test('only the barrel turns, and it comes to rest with its muzzle on the paving', () => {
  expect(drop).toBeGreaterThan(1.2)
  expect(drop).toBeLessThan(1.5)
  // The rim touches the bricks about a metre and a half in front of the axle.
  const [low] = barrelSpan(-1.6, -1.3, drop)
  expect(Math.abs(low)).toBeLessThan(0.09)
  expect(barrelSpan(-2.4, -1.8, drop)).toBeUndefined()
  // The breech swings up and the trunnion stays where it was.
  expect(barrelSpan(0.9, 1.2, drop)[1]).toBeGreaterThan(2.5)
  expect(turn(trunnion, drop)).toEqual(trunnion)
  // A lower apron in front lets it tip a little further.
  expect(restAngle(() => -0.05)).toBeGreaterThan(drop)
  // Carriage and trail keep one fixed outline at every angle.
  const fixed = carriageSpan(0, 0.3)
  expect(fixed[0]).toBeLessThan(0.62)
  expect(fixed[1]).toBeGreaterThan(1.68)
  expect(carriageSpan(2.7, 3)[1]).toBeLessThan(0.3)
  expect(carriageSpan(-1, -0.5)).toBeUndefined()
  expect(carriageSpan(stations.at(-1)[0] + 0.01, 4)).toBeUndefined()
  // Throughout the swing the barrel clears the axle bed between the cheeks.
  for (let angle = 0; angle <= drop; angle += 0.05) expect(barrelSpan(-0.1, 0.33, angle)[0]).toBeGreaterThan(0.8)
})

test('the fallen barrel is a ramp from the bricks while the trail stays walkable', () => {
  // The trail no longer reaches the lifted breech.
  expect(deckHeight(trail.at(-1)[0], drop, true)).toBeCloseTo(0.511)
  expect(deckHeight(1.6, drop, true)).toBeUndefined()
  expect(deckHeight(approach, drop, true)).toBe(0)
  // Bricks lead onto the muzzle only once it has landed.
  const [tip, top] = turn([muzzle, deckHeight(muzzle)], drop)
  expect(top).toBeLessThan(riser)
  expect(deckHeight(tip - 0.3, drop, true)).toBeLessThan(top)
  expect(deckHeight(tip - 0.3, drop)).toBeUndefined()
  for (let v = tip - 0.4; v + stride < 0.9; v += stride)
    expect(Math.abs(deckHeight(v + stride, drop, true) - deckHeight(v, drop, true)), String(v)).toBeLessThan(riser)
  // Midway the rider is still carried.
  expect(deckHeight(-1.2, drop / 2)).toBeGreaterThan(1.2)
})

test('the barrel starts slowly, lands, rebounds twice and then stays down', () => {
  expect(fallAt(0, drop)).toBe(0)
  expect(fallAt(0.3, drop)).toBeLessThan(0.02)
  expect(fallAt(fall.swing, drop)).toBeCloseTo(drop)
  expect(fallAt(fall.swing + fall.bounce / 2, drop)).toBeCloseTo(drop - 0.06)
  expect(fallAt(fallTime, drop)).toBe(drop)
  expect(fallAt(fallTime + 600, drop)).toBe(drop)
  let previous = 0
  for (let t = 0; t <= fall.swing; t += 1 / 60) {
    const angle = fallAt(t, drop)
    expect(angle).toBeGreaterThanOrEqual(previous)
    expect(angle).toBeLessThanOrEqual(drop + 1e-9)
    previous = angle
  }
})

test('a lift follows the hands to their reach, swings past the rest and settles', () => {
  const reach = 1.72,
    release = releaseAngle(reach, drop)
  expect(gripHeight(drop)).toBeLessThan(0.4)
  expect(gripHeight(0)).toBeGreaterThan(2.3)
  expect(gripHeight(release)).toBeCloseTo(reach, 3)
  expect(releaseAngle(1.6, drop)).toBeGreaterThan(release)
  // Even a giant gives the barrel a final shove.
  expect(releaseAngle(9, drop)).toBe(0.12)
  const start = lift.assess + lift.squat + lift.brace
  expect(liftAt(start, drop, release)).toBe(drop)
  expect(liftAt(start + lift.raise, drop, release)).toBeCloseTo(release)
  expect(liftAt(raisedAfter, drop, release)).toBe(0)
  let lowest = 0,
    previous = drop
  for (let t = 0; t <= liftTime; t += 1 / 60) {
    const angle = liftAt(t, drop, release)
    // No jump anywhere, including the hand-over to the free swing.
    expect(Math.abs(angle - previous)).toBeLessThan(0.03)
    lowest = Math.min(lowest, angle)
    previous = angle
  }
  expect(lowest).toBeLessThan(-0.03)
  expect(lowest).toBeGreaterThan(-0.08)
})

test('the lifter squats to the barrel, stands as it rises and dusts off after', () => {
  const reach = 1.72,
    release = releaseAngle(reach, drop),
    at = (t) => liftPose(t, drop, release, reach)
  expect(at(0)).toMatchObject({ crouch: 0, hold: 0 })
  const braced = at(lift.assess + lift.squat)
  expect(braced.crouch).toBeCloseTo(1)
  expect(braced.hold).toBeCloseTo(1)
  expect(braced.hands - gripHeight(drop)).toBeCloseTo(0.06)
  let previous = braced
  for (let t = lift.assess + lift.squat + lift.brace; t < lift.assess + lift.squat + lift.brace + lift.raise; t += 0.05) {
    const pose = at(t)
    // Palms stay under the metal until the arms are straight.
    expect(pose.hands).toBeLessThanOrEqual(reach + 1e-9)
    expect(pose.hands).toBeGreaterThanOrEqual(previous.hands - 1e-9)
    expect(pose.crouch).toBeLessThanOrEqual(previous.crouch + 1e-9)
    if (pose.hands < reach) expect(pose.hands - gripHeight(liftAt(t, drop, release))).toBeCloseTo(0.06)
    previous = pose
  }
  expect(previous.crouch).toBe(0)
  expect(at(raisedAfter - 0.05).hold).toBeCloseTo(0, 1)
  const dusting = at(raisedAfter + lift.dust / 2)
  expect(dusting.brush).toBe(true)
  expect(dusting.hold).toBeCloseTo(1)
  expect(at(liftTime)).toMatchObject({ crouch: 0, hold: 0 })
  // They stand beside the barrel, a little behind the fallen rim.
  expect(grip).toBeGreaterThan(turn([muzzle, deckHeight(muzzle)], drop)[0] + 0.3)
})

test('a rider keeps their place along the barrel as it turns under them', () => {
  // The muzzle end is carried to the fallen muzzle and back again.
  const tip = turn([muzzle, deckHeight(muzzle)], drop)[0]
  expect(carried(muzzle, 0, drop)).toBeCloseTo(tip)
  expect(carried(tip, drop, 0)).toBeCloseTo(muzzle)
  // Nobody on the trail, or beyond either end of the barrel, is moved.
  expect(carried(2.5, 0, 0.1)).toBeUndefined()
  expect(carried(muzzle - 0.05, 0, 0.1)).toBeUndefined()
  // Frame by frame through the fall the rider stays on the spine, moves
  // a little at a time and is set down low enough to step off.
  for (const start of [muzzle, muzzle + 0.62, -0.4]) {
    let v = start,
      angle = 0
    for (let t = 1 / 60; t <= fallTime + 0.02; t += 1 / 60) {
      const next = fallAt(t, drop),
        moved = carried(v, angle, next)
      expect(moved, String(t)).toBeDefined()
      expect(Math.abs(moved - v)).toBeLessThan(0.06)
      expect(deckHeight(moved, next), String(t)).toBeDefined()
      v = moved
      angle = next
    }
    expect(v).toBeCloseTo(carried(start, 0, drop))
    if (start < -1) expect(deckHeight(v, drop, true)).toBeLessThan(0.9)
  }
})

test('the spine is easy to step onto from behind and narrows to the barrel', () => {
  // A walker 0.22 m in radius touches the 0.49 m trail slabs at 0.465 m.
  // Whoever touches the trail is standing on it.
  for (let v = trail.at(-1)[0]; v <= trail[1][0]; v += 0.1) expect(deckReach(v)).toBeCloseTo(0.465)
  // The mouth at the bricks is wider still and closes evenly to the trail.
  expect(deckReach(approach)).toBeCloseTo(0.765)
  expect(deckReach((approach + trail[1][0]) / 2)).toBeCloseTo(0.615)
  // The same width carries on up the ramp to the breech, over the cheeks.
  expect(deckReach(1.4)).toBeCloseTo(0.465)
  // On the barrel the visitor can step clear of its slab in one stride.
  expect(deckReach(1.36)).toBe(deckHalf)
  expect(deckReach(muzzle)).toBe(deckHalf)
  expect(deckHalf).toBeCloseTo(0.1 + 0.22)
})
