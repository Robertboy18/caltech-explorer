import { expect, test } from 'vitest'
import { chen } from '../src/world/chen/chen'
import { chenTrees, northBay, westBays } from '../src/world/chen/chenCladding'
import { reflects } from '../src/materials/glazing'

// A builder which keeps what Chen asks for and draws nothing.
function record() {
  const boxes = [], beams = [], quads = []
  const batch = {
    box: (...a) => boxes.push(a),
    beam: (...a) => beams.push(a),
    quad: (...a) => quads.push(a),
    cyl() {},
    shape() {},
    tread() {},
    fine: (draw) => draw(),
    steps: { shrubs: [], solids: { box() {}, circle() {} }, add() {} },
  }
  return { batch, boxes, beams, quads }
}

const built = record()
chen(built.batch, { base: 0, foundationDepth: 1 }, () => 0, { box() {} })

const west = -214.97,
  north = -345.19
// Anything standing just outside a face, between the soffit and the roof.
const onWest = ([x, y, z]) => x < west + 0.01 && x > west - 1 && z > -345.1 && z < -308 && y > 5.2 && y < 15
const onNorth = ([x, y, z]) => z < north + 0.01 && z > north - 1 && x > -214.9 && x < -184.1 && y > 5.2 && y < 15

test('the Wilson face is mostly solid red-brown panels with narrow windows near the name wall', () => {
  expect(westBays.reduce((sum, [, w]) => sum + w, 0)).toBeCloseTo(37.48, 2)
  expect(westBays[0][0]).toBe('panel')
  expect(westBays[0][1]).toBeGreaterThan(2.4)
  let u = 0, solid = 0
  for (const [kind, w] of westBays) {
    if (u >= 14) break
    if (kind === 'panel') solid += w
    else expect(w).toBeLessThanOrEqual(2.4)
    u += w
  }
  expect(solid / u).toBeGreaterThan(0.6)
})

test('the louvre blocks and wide glass bays are gone from both faces by the name wall', () => {
  const blades = built.boxes.filter((b) => Math.abs(b[3] - 0.093) < 1e-6 && (onWest(b) || onNorth(b)))
  expect(blades).toHaveLength(0)
  // The old glass was a 1.5 m quad across every bay on both upper floors.
  const bands = built.quads.filter(([a, , c]) => {
    const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2]
    return onWest(mid) || onNorth(mid)
  })
  expect(bands).toHaveLength(0)
  const copper = built.boxes.filter((b) => onWest(b) && reflects(b[6]) === 2 && b[4] > 0.5)
  expect(copper.length).toBeGreaterThan(40)
})

test('fins stay on the Del Mar face, staggered, and never on the panelled front', () => {
  const fins = built.beams.filter(onNorth)
  expect(fins.length).toBeGreaterThan(60)
  expect(new Set(fins.map((f) => Math.round((f[1] - f[4] / 2) * 10))).size).toBeGreaterThan(5)
  expect(built.beams.filter(onWest)).toHaveLength(0)
  // The tall window near the east end is left open above its short fins.
  const open = fins.filter(([x, y]) => x > -184.05 - northBay[1] + 0.2 && x < -184.05 - northBay[0] - 0.2 && y > 7.5)
  expect(open).toHaveLength(0)
})

test('young staked trees stand in front of the panels without piercing them', () => {
  const trees = [], shade = []
  chenTrees(trees, (...disk) => shade.push(disk))
  expect(trees).toHaveLength(2)
  expect(shade).toHaveLength(2)
  for (const [x, z, , h, , , , spread] of trees) {
    // Broadleaf crowns reach about .45 of the instance radius.
    expect(x + 0.45 * h * spread).toBeLessThanOrEqual(west - 0.05)
    expect(x).toBeGreaterThan(-219)
    expect(z).toBeGreaterThan(-344)
    expect(z).toBeLessThan(-320)
    expect(h).toBeGreaterThan(6)
    expect(h).toBeLessThan(10)
  }
})
