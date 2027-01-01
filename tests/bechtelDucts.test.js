import { describe, expect, it } from 'vitest'
import { occupied, roofAt } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { ductDepth, eastRacks, residenceDucts, residenceEquipment, roofServices, solarBanks } from '../src/world/bechtel/bechtelRoofPlan'
import { bechtelRoof } from '../src/world/bechtel/bechtelRoof'
import { westRecess, wings } from '../src/world/bechtel/pavilionPlan'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

const home = structuredClone(campus.buildings.find(b => b.code === '014'))
placeBuilding(home, grid.elevation)
const boxes = []
bechtelRoof({ box: (...args) => boxes.push(args), fine: f => f() }, home.base)

const edges = ({ x, z, w, d }) => ({ west: x-w/2, east: x+w/2, north: z-d/2, south: z+d/2 })
// Positive when two footprints are apart, zero in contact, negative in overlap.
const gap = (a, b) => Math.max(
  Math.abs(a.x-b.x) - (a.w+b.w)/2, Math.abs(a.z-b.z) - (a.d+b.d)/2)
const [bend, branch, long] = residenceDucts
const parts = ({ x, z, w, d }) => boxes.filter(([X, , Z]) => Math.abs(X-x) < w/2 && Math.abs(Z-z) < d/2)

describe('Bechtel southwest ducts', () => {
  it.each([
    [bend, 23.7, [23.25, 24.15, -290.85, -282.5]],
    [branch, -290.4, [24.15, 30, -290.85, -289.95]],
    [long, -279.7, [24, 42, -280.15, -279.25]],
  ])('fits the ends of $name to the aerial', (duct, line, [west, east, north, south]) => {
    const fit = edges(duct)
    expect(fit.west).toBeCloseTo(west, 6)
    expect(fit.east).toBeCloseTo(east, 6)
    expect(fit.north).toBeCloseTo(north, 6)
    expect(fit.south).toBeCloseTo(south, 6)
    expect(duct.w > duct.d ? duct.z : duct.x).toBe(line)
    expect(Math.min(duct.w, duct.d)).toBeGreaterThanOrEqual(.7)
    expect(Math.min(duct.w, duct.d)).toBeLessThanOrEqual(1)
  })

  it('closes the elbow without overlapping its two arms', () => {
    expect(gap(bend, branch)).toBeCloseTo(0, 6)
    expect(edges(bend).north).toBeCloseTo(edges(branch).north, 6)
    expect(bend.top).toBe(branch.top)
  })

  it('keeps clear of the panels, services, racks and the separate run', () => {
    const others = [...solarBanks, ...roofServices, ...eastRacks]
    for (const duct of residenceDucts) for (const other of others)
      expect(gap(duct, other), `${duct.name}/${other.name}`).toBeGreaterThan(1)
    expect(gap(long, bend)).toBeGreaterThan(1)
    expect(gap(long, branch)).toBeGreaterThan(1)
  })

  it.each(residenceDucts)('rests $name on the two-storey wings, clear of the recess', duct => {
    const roofs = wings.filter(([, , , , levels]) => Math.abs(levels*3.67+.13-duct.bottom) < 1e-6)
    const { x, z, w, d } = duct
    for (let i = 0; i <= 40; i++) for (let j = 0; j <= 4; j++) {
      const u = x+(w > d ? i/40-.5 : j/4-.5)*w, v = z+(w > d ? j/4-.5 : i/40-.5)*d
      expect(roofs.some(([X, Z, W, D]) =>
        Math.abs(u-X) < W/2+.021 && Math.abs(v-Z) < D/2+.021), `${u}, ${v}`).toBe(true)
      expect(u < westRecess.x && v > westRecess.north && v < westRecess.south, `${u}, ${v}`).toBe(false)
    }
  })

  it.each(residenceDucts)('draws $name at the surveyed top used in flight', duct => {
    const { x, z, w, d, top } = duct
    const drawn = Math.max(...parts(duct).map(([, y, , , h]) => y+h/2))
    expect(Math.abs(drawn-13.045)).toBeLessThan(.09)
    expect(residenceEquipment.some(({ name }) => name === duct.name)).toBe(true)
    for (const s of [-.49, 0, .49]) {
      const u = x+(w > d ? s*w : 0), v = z+(w > d ? 0 : s*d)
      expect(roofAt(home, u, v)).toBeCloseTo(home.base+top, 4)
      expect(roofAt(home, u, v)).toBeCloseTo(drawn, 4)
      expect(occupied([home], u, v, drawn-.03)).toBe(home)
      expect(occupied([home], u, v, drawn+.53)).toBeUndefined()
    }
  })

  it('leaves the deck between the runs at its original height', () => {
    for (const [x, z] of [[25, -286.675], [27, -285], [33, -281]])
      expect(roofAt(home, x, z)).toBeCloseTo(home.base+7.47, 4)
  })

  it.each(residenceDucts)('carries $name on supports between the deck and its underside', duct => {
    const { x, z, w, d, bottom, top } = duct
    const [body, ...supports] = parts(duct)
    expect([body[0], body[2], body[3], body[5]]).toEqual([x, z, w, d])
    const deck = home.base+bottom, underside = home.base+top-ductDepth
    expect(body[1]-body[4]/2).toBeCloseTo(underside, 6)
    expect(underside-deck).toBeGreaterThan(.5)
    expect(supports.length).toBeGreaterThanOrEqual(3)
    for (const [X, y, Z, W, h, D] of supports) {
      expect(y-h/2).toBeLessThan(deck)
      expect(y-h/2).toBeGreaterThan(deck-.14)
      expect(y+h/2).toBeGreaterThan(underside)
      expect(y+h/2).toBeLessThan(home.base+top)
      expect(Math.abs(X-x)+W/2).toBeLessThan(w/2)
      expect(Math.abs(Z-z)+D/2).toBeLessThan(d/2)
    }
  })

  it('uses few boxes for all three runs', () => {
    expect(residenceDucts.flatMap(parts)).toHaveLength(14)
  })
})
