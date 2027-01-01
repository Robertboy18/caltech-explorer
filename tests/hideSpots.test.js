import { describe, expect, test } from 'vitest'
import cover from '../src/gameplay/hideCover.json'
import listed from '../rooms/hideSpots.json'
import survey from '../rooms/hideSight.json'
import { staticBlock } from '../rooms/playfield'
import { areas, inArea } from '../src/rules/hide'
import { clearRay, readArea, sightOf } from '../src/rules/hideSight'
import { parkingSpots } from '../src/gameplay/cartStops'
import { hiddenShare, readViews } from '../scripts/hide-reach.mjs'
import { fromSolids } from '../scripts/hide-rules.mjs'

// Mostly open grass, small courts and narrow strips hold fewer places.
const fewest = { baxter: 8, chen: 12, wilson: 12, throop: 12, catalina: 8 }
// How well a place itself hides: without the server's benefit of the doubt.
const sees = sightOf(survey, { strict: true })
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
// How far the nearest viewpoint is, and the ground height as the survey has it
// close by: the middle one, as a terrace may start within a stride.
const ground = (views, x, z) => {
  const near = views.map((v) => [Math.hypot(v.x - x, v.z - z), v.y]).sort((a, b) => a[0] - b[0])
  const heights = near.filter(([d]) => d < 4).map(([, y]) => y).sort((a, b) => a - b)
  return [near[0][0], heights[heights.length >> 1] ?? near[0][1]]
}

describe.each(areas)('hiding places in $name', (area) => {
  const { base, gather, spots } = listed.areas[area.id]
  const views = readViews(area, survey.areas[area.id])

  test('has a seeker start and a gather point on open ground, well apart', () => {
    expect(Math.hypot(base[0] - gather[0], base[1] - gather[1])).toBeGreaterThanOrEqual(25)
    for (const [x, z, yaw] of [base, gather]) {
      expect(inArea(area, x, z)).toBe(true)
      expect(Number.isFinite(yaw)).toBe(true)
      expect(staticBlock(x, z)).toBe(false)
      // Room for everybody who starts there: a clear 5 m square holds at least
      // four points of the 2 m viewpoint lattice.
      expect(views.filter((v) => Math.abs(v.x - x) <= 2.5 && Math.abs(v.z - z) <= 2.5).length).toBeGreaterThanOrEqual(4)
    }
  })

  test('has spots 8 m apart, inside the area and standable', () => {
    expect(spots.length).toBeGreaterThanOrEqual(fewest[area.id] ?? 16)
    expect(new Set(spots.map((s) => s.id)).size).toBe(spots.length)
    for (const [i, spot] of spots.entries()) {
      expect(inArea(area, spot.x, spot.z), spot.id).toBe(true)
      expect(staticBlock(spot.x, spot.z), spot.id).toBe(false)
      // Check the current geometry too. A stale playfield could still
      // agree with a stale list after a planter or hedge has moved.
      const close = cover.pieces.filter(p=>fromSolids(p,spot.x,spot.z)<.22)
      expect(close.map(p=>p.id),spot.id).toEqual([])
      expect(ground(views, spot.x, spot.z)[0], spot.id).toBeLessThan(4)
      expect(Math.abs(ground(views, spot.x, spot.z)[1] - spot.y), spot.id).toBeLessThan(1.5)
      for (const [x, z] of parkingSpots) expect(Math.hypot(spot.x - x, spot.z - z), spot.id).toBeGreaterThan(2.2)
      for (const other of spots.slice(0, i)) expect(apart(spot, other), `${spot.id} ${other.id}`).toBeGreaterThanOrEqual(8)
    }
  })

  test('hides a crouched body from four fifths of the ground around it', () => {
    const open = spots
      .map((spot) => [spot.id, hiddenShare(sees, area.id, views, { ...spot, crouch: true })])
      .filter(([, share]) => share < 0.8)
    expect(open).toEqual([])
  })

  test('was surveyed with the cover that stands there now', () => {
    const grid = readArea(survey.areas[area.id])
    for (const piece of cover.pieces.filter((p) => p.area === area.id)) {
      // Straight through the piece from front to back, at waist height.
      const v = [Math.sin(piece.yaw), Math.cos(piece.yaw)],
        y = ground(views, ...piece.pocket)[1] + 1
      const end = (s) => [piece.x + v[0] * s * (piece.depth / 2 + 1.2), y, piece.z + v[1] * s * (piece.depth / 2 + 1.2)]
      expect(clearRay(grid, end(1), end(-1)), piece.id).toBe(false)
    }
  })

  test('names cover that is really there', () => {
    for (const spot of spots.filter((s) => s.cover)) {
      const piece = cover.pieces.find((p) => p.id === spot.cover)
      expect(piece, spot.id).toBeTruthy()
      expect(piece.kind).toBe(spot.kind)
      expect(Math.hypot(spot.x - piece.pocket[0], spot.z - piece.pocket[1]), spot.id).toBeLessThan(2.5)
    }
  })
})

test('there are many places to hide', () => {
  // Neighbouring areas overlap: a place listed by two of them counts once.
  const distinct = areas
    .flatMap((a) => listed.areas[a.id].spots)
    .reduce((kept, spot) => (kept.some((other) => apart(spot, other) < 8) ? kept : [...kept, spot]), [])
  expect(distinct.length).toBeGreaterThanOrEqual(300)
})
