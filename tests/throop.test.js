import { test, expect } from 'vitest'
import { Scene, Vector3 } from 'three'
import { gardenCanopy, gardenDetails } from '../src/world/throop/throopGarden'
import { kelloggClock, kelloggFace } from '../src/world/throop/throopClock'
import { porchClock } from '../src/world/houses/sharedEntry'
import { inside } from '../src/engine/polygons'
import { createContacts } from '../src/gameplay/contacts'
import campus from '../public/data/campus.json'

test('the Kellogg face points north and ticks clockwise when approached from the pond', () => {
  const scene = new Scene()
  const tick = porchClock(scene, kelloggClock, Math.PI, 2.07)
  const face = scene.children[0]
  tick(3, 0)
  expect(face.getWorldDirection(new Vector3()).z).toBeCloseTo(-1)
  const [short, long] = face.children
  const tip = (hand) => {
    hand.geometry.computeBoundingBox()
    const box = hand.geometry.boundingBox
    return hand.localToWorld(new Vector3(0, box.max.y, box.min.z))
  }
  const [x, y, z] = kelloggClock
  expect(tip(short).x).toBeLessThan(x)
  expect(tip(long).y).toBeGreaterThan(y)
  expect(tip(long).z).toBeLessThan(z)
  tick(0, 30)
  expect(tip(long).y).toBeLessThan(y)
  const pts = []
  kelloggFace({
    quad(a, b, c, d) {
      pts.push(a, b, c, d)
    },
    box() {},
  })
  expect(pts.every(([u, v, w]) => u > 20 && u < 25 && v > 7 && v < 12 && w <= 127.72)).toBe(true)
  expect(Math.min(...pts.map((p) => p[2]))).toBeGreaterThan(tip(long).z)
})

test('the garden additions keep the fork, bridges and shore open', () => {
  const beds = campus.surfaces.filter(
    ([kind, p]) =>
      kind === 'Planting beds' && p.some(([x, z]) => x > -10 && x < 40 && z > 50 && z < 130),
  )
  const inBed = (x, z) =>
    beds.some(([, p, ...holes]) => inside(p, x, z) && !holes.some((h) => inside(h, x, z)))
  function clear(x, z, r) {
    for (let i = 0; i < 36; i++) {
      const t = (i * Math.PI) / 18
      expect(inBed(x + Math.sin(t) * r, z + Math.cos(t) * r), [x, z, r].join(',')).toBe(true)
    }
  }
  const shrubs = [],
    contacts = createContacts()
  gardenDetails(
    {
      steps: { shrubs },
      shape() {},
      cyl() {},
      box() {},
      quad() {},
      contacts: {
        circle(x, z, r, lo, hi) {
          clear(x, z, r)
          contacts.circle(x, z, r, lo, hi)
        },
      },
    },
    () => 0,
  )
  for (const [x, z, , h, , , fork, spread] of gardenCanopy)
    clear(x, z, h * spread * (fork ? 0.08 : 0.04))
  expect(shrubs.length).toBeGreaterThan(0)
  for (const [x, , z] of shrubs) expect(inBed(x, z)).toBe(true)
  expect(contacts.hits(28.59, 90.45, 0.24, 0, 1.8)).toBe(true)
  for (const [x, z] of [
    [31.56, 90.45],
    [28.2, 104.12],
    [16.96, 95.96],
    [14.59, 93.75],
    [7.68, 105.41],
  ])
    expect(contacts.hits(x, z, 0.5, 0, 1.8)).toBe(false)
})
