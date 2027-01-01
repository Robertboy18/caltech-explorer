import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import landmarks from '../public/data/landmarks.json'
import { inside } from '../src/gameplay/geo'
import { stopIndex } from '../src/map/routes'
import { streetObjects } from '../src/world/grounds/streets'
import { quantumLab } from '../src/world/quantum/quantumLab'

test('Chester sign pole sits on concrete clear of both roads', () => {
  const posts = []
  streetObjects(
    {
      box() {},
      cyl(x, y, z) {
        if (Math.hypot(x - 69, z + 380) < 4) posts.push([x, z])
      },
    },
    () => 0,
  )
  expect(posts).toHaveLength(1)
  const covers = (kind) =>
    data.surfaces.some(
      ([type, ring, ...holes]) =>
        type === kind &&
        inside(ring, ...posts[0]) &&
        !holes.some((h) => inside(h, ...posts[0])),
    )
  expect(covers('Path')).toBe(true)
  expect(covers('Road')).toBe(false)
})

test('both Chester links reach IMSS on the east side of Building 10', () => {
  const i = stopIndex('#imss')
  expect(stopIndex('#innovation')).toBe(i)
  expect(landmarks[i].name).toBe('Caltech IMSS')
  expect(
    data.buildings.some(
      (o) => o.code === '010' && inside(o.p, landmarks[i].x, landmarks[i].z),
    ),
  ).toBe(true)
  expect(landmarks[i].walk[0]).toBeGreaterThan(landmarks[i].x)
})

test('AWS glazing turns the lobby corner and stops before the rear wing', () => {
  const panes = []
  quantumLab(
    {
      shape() {},
      box(x, y, z, d, h, w, color, angle) {
        if (color === '#415c6b') panes.push({ x, z, w, angle })
      },
    },
    () => 0,
  )
  const front = panes.find((p) => p.angle === 0)
  const side = panes.find((p) => p.angle === Math.PI / 2)
  expect(front.z + front.w / 2).toBeCloseTo(side.z, 1)
  expect(side.x - side.w / 2).toBeCloseTo(front.x, 1)
  expect(side.x + side.w / 2).toBeLessThan(265)
  expect(panes).toHaveLength(2)
})
