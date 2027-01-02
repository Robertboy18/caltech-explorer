import { describe, expect, it, vi } from 'vitest'
import campus from '../public/data/campus.json'
import { downs } from '../src/world/other/downs'
import {
  bays, downsHeights, downsPeak, downsRoof, downsSections, lowDeck, mappedStub, panelLift, plan, rim,
  riser, solarFields, surveyRows,
} from '../src/world/other/downsLevels'
import { placeBuilding } from '../src/world/kit/foundations'
import { arrays, panelBanks } from '../src/world/kit/roofDetails'
import { buildingIndex, inside, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { flightBlocked } from '../src/gameplay/navigation'
import { flightPanels } from '../scripts/flight-panels.mjs'
import { grid } from './terrainFixture'
import { roofSamples } from './roofSamples'
import { batchTop } from './drawnRoof'

// The planter hedges are the only part of the model drawn elsewhere.
vi.mock('../src/world/grounds/walkDetails', async original => ({ ...await original(), hedge() {} }))

const lab = structuredClone(campus.buildings.find(o => o.code === '047'))
placeBuilding(lab, grid.elevation)
const at = buildingIndex([lab])
const crown = lab.base + lab.h
const soffit = lab.base + 4.365

const blocked = (x, z, eye) => Boolean(flightBlocked(at, () => false, grid.elevation, x, z, eye))
const settled = (x, z, eye) => {
  const ground = grid.elevation(x, z)
  return ground + settledAltitude(at, grid.elevation, { x, z, alt: eye - ground })
}

function draw(o = lab) {
  const boxes = []
  downs(
    {
      box: (x, y, z, w, h, d) => boxes.push({
        west: x - w / 2, east: x + w / 2, bottom: y - h / 2, top: y + h / 2,
        north: z - d / 2, south: z + d / 2,
      }),
    },
    o,
    grid.elevation,
  )
  return boxes
}
const boxes = draw()

const over = (list, x, z) =>
  list.filter(b => x > b.west && x < b.east && z > b.north && z < b.south)
const topAt = (list, x, z) => Math.max(...over(list, x, z).map(b => b.top))
// Height of the first open gap above the lowest solid, or the very top.
function solidTo(list, x, z) {
  const column = over(list, x, z).sort((a, b) => a.bottom - b.bottom)
  let y = column[0].bottom
  for (const b of column) {
    if (b.bottom > y + 1e-6) return y
    y = Math.max(y, b.top)
  }
  return y
}

describe('Downs roof levels', () => {
  it('draws the surveyed low decks and the higher centre', () => {
    expect(solarFields.map(f => f.deck)).toEqual([12.19, 16.35, 12.19])
    for (const f of solarFields)
      for (const x of [f.west + .01, (f.west + f.east) / 2, f.east - .01])
        for (const z of [f.north + .01, 169.65, f.south - .01])
          expect(topAt(boxes, x, z)).toBeCloseTo(f.deck, 6)
    for (const [x, z, y] of [
      [70.99, 169, 12.19], [71.01, 169, 16.35], [96.94, 169, 16.35], [96.96, 169, 12.19],
      [84, 163.37, 12.19], [84, 163.39, 16.35], [84, 175.94, 16.35], [84, 175.96, 12.19],
    ])
      expect(topAt(boxes, x, z)).toBeCloseTo(y, 6)
  })

  it('leaves the perimeter coping standing around the recess', () => {
    expect(crown + rim.thick / 2).toBeCloseTo(13.743, 2)
    for (const x of [43.02, 50, 73, 84, 110, 115.54])
      for (const z of [162.12, 162.3, 177, 177.18])
        expect(topAt(boxes, x, z)).toBeCloseTo(crown + .07, 6)
    expect(topAt(boxes, 43.4, 169)).toBeCloseTo(lowDeck, 6)
  })

  it('has no open space under the decks, riser or rim', () => {
    for (const [x, z] of [[59, 170], [84, 170], [106, 170], [71.01, 163.39], [84, 162.2], [84, 177.1]]) {
      expect(Math.min(...over(boxes, x, z).map(b => b.bottom))).toBeCloseTo(lab.base - 2, 6)
      expect(solidTo(boxes, x, z)).toBeCloseTo(topAt(boxes, x, z), 6)
    }
  })

  it('never draws one roof level twice in the same place', () => {
    for (const level of [lowDeck, riser.top, 12.35, crown + .07]) {
      const tops = boxes.filter(b => Math.abs(b.top - level) < .004)
      expect(tops.length).toBeGreaterThan(0)
      for (const [i, a] of tops.entries())
        for (const b of tops.slice(i + 1)) {
          const w = Math.min(a.east, b.east) - Math.max(a.west, b.west)
          const d = Math.min(a.south, b.south) - Math.max(a.north, b.north)
          expect(w > 1e-6 && d > 1e-6).toBe(false)
        }
    }
  })

  it('lays all three solar fields on their own decks, clear of the coping', () => {
    const panels = panelBanks(lab)
    expect(arrays['047']).toHaveLength(3)
    expect(panels).toHaveLength(8 * (12 + 13 + 9))
    for (const field of solarFields) {
      const own = panels.filter(p => p.x > field.west && p.x < field.east)
      expect(own.length).toBeGreaterThan(70)
      expect(new Set(own.map(p => p.y))).toEqual(new Set([field.deck]))
    }
    expect(downsPeak).toBeCloseTo(riser.top + panelLift)
    expect(lab.top).toBe(downsPeak)
  })
})

describe('Downs upper bays', () => {
  it('ends all four projecting fronts on the surveyed lower roofs', () => {
    expect(bays.map(b => [b.west, b.east, b.face, b.n])).toEqual([
      [49.5, 71.75, 158.05, 12], [77.5, 99.5, 158.17, 12],
      [49.5, 71.75, 179.34, 12], [77.5, 106.25, 179.47, 16],
    ])
    for (const { west, east, face, wall } of bays) {
      const x = (west + east) / 2, z = (face + wall) / 2
      expect(topAt(boxes, x, z)).toBeCloseTo(12.35, 6)
      expect(Math.min(...over(boxes, x, z).map(b => b.bottom))).toBeCloseTo(soffit, 6)
    }
    // The dark tree east of the north bay is not a lower glazed wing.
    for (const [x, z] of [[100, 159], [105, 159], [73, 178.5], [48.8, 178.5], [107, 178.5]])
      expect(over(boxes, x, z)).toEqual([])
  })

  it('fills the mapped centre shaft from grade and caps it between the bays', () => {
    expect(mappedStub(lab.p)).toEqual(lab.p.slice(7, 11))
    for (const z of [158.7, 160, 161.9]) {
      expect(solidTo(boxes, 73, z)).toBeCloseTo(12.35, 6)
      expect(Math.min(...over(boxes, 73, z).map(b => b.bottom))).toBeCloseTo(lab.base - 2, 6)
    }
    expect(over(boxes, 73, 158.5)).toEqual([])
    // Without the survey ring there is no shaft and no floating cap.
    expect(over(draw({ ...lab, p: undefined }), 73, 159)).toEqual([])
  })

  it('lowers the ribbons to the surveyed rows on every side', () => {
    const faces = new Map()
    for (const b of boxes) {
      if (Math.abs(b.top - b.bottom - .98) > 1e-6) continue
      const face = b.east - b.west > b.south - b.north ? (b.north > 169 ? 'S' : 'N')
        : (b.west > 79 ? 'E' : 'W')
      if (!faces.has(face)) faces.set(face, new Set())
      faces.get(face).add(((b.top + b.bottom) / 2).toFixed(2))
    }
    expect(faces.size).toBe(4)
    for (const rows of faces.values())
      expect([...rows].sort()).toEqual(surveyRows.map(y => y.toFixed(2)).sort())
  })
})

describe('Downs flight, rain and sight', () => {
  it('rests over the solar modules and the low decks', () => {
    expect(roofAt(lab, 82, 169)).toBeCloseTo(riser.top + panelLift)
    expect(blocked(82, 169, 17.6)).toBe(true)
    expect(blocked(82, 169, 18.74)).toBe(false)
    expect(settled(82, 169, 17.6)).toBeCloseTo(riser.top + panelLift + 2)
    for (const x of [59, 110]) expect(blocked(x, 169, 14.49)).toBe(false)
  })

  it('stops a flight in the centre shaft from grade to its cap', () => {
    for (const eye of [grid.elevation(74, 160) + 1.5, 2, 8, 12.9]) expect(blocked(74, 160, eye)).toBe(true)
    expect(blocked(74, 160, 14.4)).toBe(false)
  })

  it('blocks only the upper storeys under the projecting bays', () => {
    for (const [x, z] of [[58, 160], [50, 161], [60, 178], [88, 179.25]]) {
      expect(blocked(x, z, grid.elevation(x, z) + 1.6), `low ${x}`).toBe(false)
      expect(blocked(x, z, 5), `wall ${x}`).toBe(true)
      expect(blocked(x, z, 14.35), `above ${x}`).toBe(false)
      expect(settled(x, z, 12)).toBeCloseTo(14.35)
      expect(at.shelter(x, z, grid.elevation(x, z))).toBeCloseTo(12.35)
    }
  })

  it('meets the window sills only within their own bands', () => {
    for (const [x, z] of [[58, 157.65], [88, 179.9]]) {
      for (const row of surveyRows) expect(blocked(x, z, row + .9), `${x} ${row}`).toBe(true)
      // Between two rows the wall face is the only thing there.
      expect(blocked(x, z, surveyRows[0] + 2.4)).toBe(false)
      expect(blocked(x, z, grid.elevation(x, z) + 1.6)).toBe(false)
    }
    for (const x of [42.6, 116])
      expect(at.roofContact(x, 167, surveyRows[1] - .2, surveyRows[1] + .2)).toBeCloseTo(surveyRows[1] + .6625)
  })

  it('blocks the glazed link and leaves the drive under it open', () => {
    const ground = grid.elevation(37.45, 173.7)
    expect(blocked(37.45, 173.7, ground + 2)).toBe(false)
    expect(blocked(37.45, 173.7, 7.3)).toBe(true)
    expect(settled(37.45, 173.7, 7.3)).toBeCloseTo(13.445)
    expect(blocked(37.45, 173.7, 12.6)).toBe(false)
    expect(at.shelter(37.45, 173.7, ground)).toBeCloseTo(11.445)
  })

  it('splits a sightline at the bays and the link', () => {
    for (const [from, to] of [
      [{ x: 60, y: 5, z: 150 }, { x: 60, y: 5, z: 161 }],
      [{ x: 37, y: 8, z: 160 }, { x: 37, y: 8, z: 190 }],
    ]) {
      expect(obscured(at, from, { ...to, z: to.z + 30 })).toBe(true)
      expect(obscured(at, { ...from, y: 30 }, { ...to, y: 30, z: to.z + 30 })).toBe(false)
    }
    // A steep view crosses the link between two of its edges.
    expect(obscured(at, { x: 37, y: -2, z: 168 }, { x: 37, y: 24, z: 180 })).toBe(true)
  })

  it('reuses the outlines that every sightline splits at', () => {
    expect(downsSections(lab)).toBe(downsSections(lab))
    expect(downsHeights(lab)).toBe(downsHeights(lab))
  })

  it('keeps the room server no stricter than the browser', () => {
    // The emitter needs its two anchor buildings beside this one.
    const buildings = structuredClone(campus.buildings.filter(o => ['014', '047', '057'].includes(o.code)))
    for (const o of buildings) placeBuilding(o, grid.elevation)
    const panels = flightPanels(buildings, grid.elevation).filter(([l, r, t, d, bottom]) =>
      l >= 31 && r <= 106.3 && t >= 157 && d <= 181 && bottom > -2)
    // Four bays and the link.
    expect(panels).toHaveLength(5)
    for (const [l, r, t, d, bottom, top] of panels)
      for (const x of [l + .01, (l + r) / 2, r - .01])
        for (const z of [t + .01, (t + d) / 2, d - .01])
          for (const eye of [bottom - .2, (bottom + top) / 2, top + .9]) {
            if (eye < grid.elevation(x, z) - 1) continue
            expect(blocked(x, z, eye), `${x},${z},${eye}`).toBe(true)
          }
  })

  it('draws no surface above the height that flight and rain use', () => {
    const { wall, glass, extras } = roofSamples('047')
    const top = batchTop(wall, glass, extras)
    const high = [], far = []
    for (let x = 42.6; x < 116; x += .61)
      for (let z = 157.9; z < 180; z += .47) {
        const drawn = top(x, z), roof = roofAt(lab, x, z)
        // Open ground beside the bays draws nothing to compare.
        const covered = inside(lab.p, x, z) || bays.some(b => x > b.west && x < b.east &&
          z > Math.min(b.face, b.wall) && z < Math.max(b.face, b.wall))
        if (!covered) continue
        if (drawn > roof + .1) high.push([x.toFixed(2), z.toFixed(2), drawn.toFixed(2), roof.toFixed(2)])
        // Gaps between solar modules sit one panel lift under the envelope.
        // The mapped ring also has half-metre offsets that are not drawn.
        const sliver = (x < plan.west && z < 166.42) ||
          (z < plan.north && !bays.some(b => x > b.west && x < b.east) && !(x > 71.09 && x < 78.6))
        if (!sliver && roof - drawn > panelLift + .1)
          far.push([x.toFixed(2), z.toFixed(2), drawn.toFixed(2), roof.toFixed(2)])
      }
    expect(high.slice(0, 8)).toEqual([])
    expect(far.slice(0, 8)).toEqual([])
    expect(downsRoof(lab, 82, 169)).toBeCloseTo(riser.top + panelLift)
  }, 30000)
})
