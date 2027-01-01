// The room counts arrivals at stops it knows itself, so visitors send only a
// stop's key. The table is made from the same directory and approaches the
// simulator walks to. After moving a door, rebuild it with:
//   UPDATE_TOUR_STOPS=1 npx vitest run tests/tourStops.test.js
import { expect, test } from 'vitest'
import { readFileSync, writeFileSync } from 'node:fs'
import campus from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { waterEdges } from '../src/gameplay/water'
import { bounds } from '../src/gameplay/geo'
import { catsNumber } from '../src/map/housing'
import { directory } from '../src/map/directory'
import { approaches } from '../src/wayfinding/approaches'
import { tourKey, tourStops } from '../src/map/tourProgress'
import { expand, network } from '../src/wayfinding/grid'
import { caltechWalk } from '../src/gameplay/tours/preset'

const file = new URL('../src/gameplay/tours/stops.json', import.meta.url)
const buildings = campus.buildings.map((b) => ({
  ...b,
  bounds: bounds(b.p),
  cat: catsNumber(bounds(b.p)),
  top: b.h,
  base: 0,
}))
const places = directory(points, buildings, waterEdges(campus))
const metre = (v) => Math.round(v * 100) / 100
// The previous local release (848cafd) walked to the rear outbuilding
// of 315 S Wilson. Count that visit while an older tab stays open, but
// never offer it for a new ride. Keep the two arrival circles separate.
function arrivals(place) {
  const active = approaches(place).map((goal) => goal.position.map(metre))
  if (active.length && place.code === '122') active.push([-299.09, -296.25])
  return active
}
const made = Object.fromEntries(
  places
    .map((place) => [
      tourKey(place),
      {
        name: place.name.split(' | ')[0].trim(),
        ...(place.code ? { code: place.code } : {}),
        at: arrivals(place),
      },
    ])
    .filter(([, stop]) => stop.at.length),
)

test('the stop table matches the directory and its approaches', () => {
  if (process.env.UPDATE_TOUR_STOPS) writeFileSync(file, JSON.stringify(made) + '\n')
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(made)
})

test('every key fits a room command and every stop has a readable name', () => {
  for (const [key, stop] of Object.entries(made)) {
    expect(key).toMatch(/^[a-z0-9-]{1,32}$/)
    expect(stop.name).toMatch(/^\S.{0,99}$/)
  }
})

test('the Caltech walk is the booklet order, and each stop can be walked to', () => {
  expect(caltechWalk).toEqual([...tourStops.keys()])
  const links = expand(readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url)))
  for (const key of caltechWalk) {
    const open = made[key].at.some((at) => network(links, at, false, 3.5).length)
    expect(open, key).toBe(true)
  }
})
