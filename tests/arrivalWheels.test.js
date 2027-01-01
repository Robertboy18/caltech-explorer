import { expect, test } from 'vitest'
import { data, visits } from './visitFixture'
import { inside } from '../src/gameplay/geo'
import { oval } from '../src/world/athletics/athletics'
import { createContacts } from '../src/gameplay/contacts'
import { bikeRadius, canRide, tyreRadius } from '../src/gameplay/motion'

test('the Wilson 315 approach lines up with the porch from the paved walk', () => {
  const place = visits.find((v) => v.code === '122')
  const [x, z] = place.walk
  // The district outline overlaps the small L-shaped walk in front of 315.
  const path = data.surfaces.find(
    ([tag, p]) => tag === 'Path' && inside(p, -269, -294) && !inside(p, -264, -295),
  )
  const onWalk = (u, v) => inside(path[1], u, v)
  expect(
    canRide(
      x,
      z,
      Math.atan2(place.x - x, z - place.z),
      () => 0,
      (u, v) => !onWalk(u, v),
    ),
  ).toBe(true)
  const stair = z + ((place.z - z) * (-272.73 - x)) / (place.x - x)
  expect(Math.abs(stair + 293.92)).toBeLessThan(0.5)
})

// Real contacts reported by the full scene. Isolate the horizontal clearance
// so a misplaced directory point fails even without terrain or a WebGL context.
test.each([
  ['South Field', (c) => c.box(-117.535, 460.885, 4.63, 0.38, -oval[2], 0, 0.7)],
  ['Wilson 315 (Student', (c) => c.box(-265.95, -295.31, 0.16, 1.31, 0, 0, 1.04)],
  ['Dabney Hall', (c) => c.circle(3.323, 74.916, 0.704, 0, 2.827)],
])('%s arrival leaves room for the bicycle frame and both wheels', (name, placeContact) => {
  const c = createContacts()
  placeContact(c)
  const target = visits.find((v) => v.name.startsWith(name))
  const [x, z] = target.walk
  const yaw = Math.atan2(target.x - x, z - target.z)
  expect(c.hits(x, z, 0.22, 0, 1.7)).toBe(false)
  const blocked = (a, b, wheel) => c.hits(a, b, wheel ? tyreRadius : bikeRadius, 0, 1.7)
  expect(canRide(x, z, yaw, () => 0, blocked)).toBe(true)
})
