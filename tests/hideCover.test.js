import { describe, expect, test } from 'vitest'
import raw from '../public/data/campus.json'
import landmarks from '../public/data/landmarks.json'
import cover from '../src/gameplay/hideCover.json'
import { hideCover, solidsOf } from '../src/gameplay/hideCover'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { broadSite } from '../src/world/broad/broadCafe'
import { instituteBeds } from '../src/world/beckman/institute'
import { terraceBeds } from '../src/world/keck/keckEngineering'
import { waterEdges } from '../src/gameplay/water'
import { directory } from '../src/map/directory'
import { placeBuilding } from '../src/world/kit/foundations'
import { approaches } from '../src/wayfinding/approaches'
import { areas, inArea } from '../src/rules/hide'
import { crowding, doorsOf, families, footprint, judge } from '../scripts/hide-rules.mjs'
import { gardenFloor } from '../src/world/grounds/associatesPlan'

// The same preparation as src/main.js.
const data = structuredClone(raw)
broadSite(data)
terraceBeds(data)
instituteBeds(data)
data.paths = alignPaths(data.paths)
// The entrance list wants each building's box. Heights play no part here.
for (const building of data.buildings) placeBuilding(building, () => 0)
const entries = directory(landmarks, data.buildings, waterEdges(data))
  .flatMap((place) => approaches(place))
  .filter((goal) => goal.entry)
  .map((goal) => goal.position)
const { pieces } = cover
// No legal soil beside anywhere to crouch: these two rely on the hedges and
// walls that are already built.
const unplanted = ['wilson', 'catalina']

describe('natural cover', () => {
  test('the Garden of the Associates retains its open terrace, chairs and lower walk',()=>{
    const overlaps=pieces.filter(p=>footprint(p).some(([x,z])=>gardenFloor(x,z)))
    expect(overlaps.map(p=>p.id)).toEqual([])
  })
  test('there is plenty of it, in every area', () => {
    expect(pieces.length).toBeGreaterThanOrEqual(130)
    for (const area of areas.filter((a) => !unplanted.includes(a.id))) {
      const own = pieces.filter((p) => p.area === area.id)
      // Linde's soil mostly lies away from its walls, so it holds the fewest.
      expect(own.length, area.id).toBeGreaterThanOrEqual(6)
      for (const p of own) expect(inArea(area, p.pocket[0], p.pocket[1]), p.id).toBe(true)
    }
    expect(new Set(pieces.map((p) => p.id)).size).toBe(pieces.length)
  })

  test('stands on soil, clear of paths, doors, cart stops and cart routes', () => {
    const wrong = judge(data, doorsOf(data, entries))
    // Raw campus surfaces still label the table terrace as lawn.
    for(const [x,z] of [[6.2,10.6],[18.96,14.37],[3,18]])
      expect(wrong.clear(x,z)).toBe(false)
    // The old lawns-5 hedge was outside the wall but inside the bench clearance.
    const besideBench={kind:'hedge', shape:'bar', x:23.35, z:33.8, yaw:1.571, length:5, depth:.9, height:1.85,
      pocket:[24.5,34.5,-3.142]}
    expect(wrong(besideBench)).toContain('too close to the Garden of the Associates')
    const found = pieces.flatMap((p) => wrong(p).map((why) => `${p.id}: ${why}`))
    expect(found).toEqual([])
    // Painting the ground and indexing the campus takes a few seconds.
  }, 90000)

  test('pockets are spread out and no family repeats side by side', () => {
    expect(crowding(pieces)).toEqual([])
  })

  test('mixes families, lengths and heights', () => {
    for (const kind of Object.keys(families)) {
      const own = pieces.filter((p) => p.kind === kind)
      // Bin enclosures are rarest: more would look odd on a campus, and some
      // of the newer areas have nowhere one would fit.
      expect(own.length, kind).toBeGreaterThanOrEqual(pieces.length * (kind === 'screen' ? 0.06 : 0.08))
      expect(new Set(own.map((p) => p.length)).size, kind).toBeGreaterThanOrEqual(3)
      expect(new Set(own.map((p) => p.height)).size, kind).toBeGreaterThanOrEqual(3)
    }
  })

  test('every piece is solid to walk into, has a tall core and carries foliage', () => {
    for (const piece of pieces) {
      const drawn = [], solids = [], shrubs = []
      const batch = {
        box: (...a) => drawn.push(a),
        shape: () => {},
        cyl: () => {},
        quad: () => {},
        contacts: { box: (...a) => solids.push(a) },
        steps: { shrubs },
      }
      hideCover(batch, () => 2, [piece])
      // contacts.box(x, z, width, depth, yaw, bottom, top)
      const solid = solids.find(([, , w, , , bottom, top]) => w >= piece.length - 0.01 && bottom <= 2 && top - 2 >= 1.5)
      expect(solid, piece.id).toBeTruthy()
      // And every arm and bin of a corner or bay is solid where it is drawn.
      const c = Math.cos(piece.yaw),
        s = Math.sin(piece.yaw)
      for (const [a, b, w, d] of solidsOf(piece)) {
        const x = piece.x + a * c + b * s,
          z = piece.z - a * s + b * c
        expect(
          solids.some(([u, v, wide, deep]) => Math.hypot(u - x, v - z) < 0.01 && wide >= w - 0.01 && deep >= d - 0.01),
          `${piece.id} part at ${a} ${b}`,
        ).toBe(true)
      }
      // box(x, y, z, width, height, depth): one face of it hides by itself.
      const core = drawn.find(([, y, , w, h]) => w >= piece.length * 0.7 && y - h / 2 <= 2.01 && y + h / 2 - 2 >= 1.5)
      expect(core, piece.id).toBeTruthy()
      if (piece.kind !== 'screen') expect(shrubs.length, piece.id).toBeGreaterThanOrEqual(4)
    }
  })

  test('draws the same each time', () => {
    const draw = () => {
      const out = []
      const log = (...a) => out.push(a.filter((v) => typeof v === 'number'))
      hideCover({ box: log, shape: log, cyl: log, quad: log, contacts: { box: log }, steps: { shrubs: out } }, () => 0, pieces.slice(0, 12))
      return JSON.stringify(out)
    }
    expect(draw()).toBe(draw())
  })
})
