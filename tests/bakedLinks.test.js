import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { hideCover } from '../src/gameplay/hideCover'
import { campus, expand, offsets, tile, waypoint } from '../src/wayfinding/grid'
import { parkingBarrier, streetCars } from '../src/world/grounds/parking'

// The network is baked from the built campus. Anything solid added after the
// last bake leaves directions leading through it; the live check then rejects
// the line and the visitor gets no route. Rebake with scripts/bake-ways.mjs.
const links = expand(readFileSync('src/wayfinding/links.bin'), campus.width * campus.height)
const steps = offsets(campus)

// Baked links near (x, z) which pass through whatever `solid` reports.
function through(x, z, reach, solid) {
  const found = []
  for (let a = Math.floor(x - reach); a <= x + reach; a++)
    for (let c = Math.floor(z - reach); c <= z + reach; c++) {
      const k = tile(a, c)
      for (const shift of [0, 4])
        for (let j = 0; j < 4; j++) {
          if (!((links[k] >> shift) & (1 << j))) continue
          const [p, q] = waypoint(k),
            [u, v] = waypoint(k + steps[j])
          if ([0, 0.25, 0.5, 0.75, 1].some((t) => solid(p + (u - p) * t, q + (v - q) * t)))
            found.push(`${a},${c}${shift ? ' bike' : ''}`)
        }
    }
  return found
}

test('no baked link runs through a car parked along a street', () => {
  expect(streetCars.length).toBeGreaterThan(100)
  const found = streetCars.flatMap((car) => through(car.x, car.z, 4, (x, z) => parkingBarrier(x, z, 0, 0.2)))
  expect(found).toEqual([])
})

test('no baked link runs through the hiding cover', () => {
  const contacts = createContacts()
  const boxes = []
  const known = {
    contacts: { box: (...args) => (boxes.push(args), contacts.box(...args)), circle: () => {} },
  }
  const batch = new Proxy(known, { get: (target, key) => (key in target ? target[key] : () => {}) })
  hideCover(batch, () => 0)
  expect(boxes.length).toBeGreaterThan(190)
  const found = boxes.flatMap(([x, z, width, depth]) =>
    through(x, z, Math.hypot(width, depth) / 2 + 2, (u, v) => contacts.hits(u, v, 0.2, 0.3, 1.2)),
  )
  expect(found).toEqual([])
})
