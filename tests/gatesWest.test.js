import { describe, expect, it } from 'vitest'
import { isBulb } from '../src/engine/lighting'
import { gatesWest, oliveLabFace } from '../src/world/galcit/oliveLabs.js'

const L = 15.19,
  h = 12.6,
  base = -1.3113,
  steel = '#29272a',
  trim = '#d6c9b7',
  cream = '#ede5da'
const floor = gatesWest.floorY - base,
  top = floor + gatesWest.height
const capTop = top + gatesWest.head + gatesWest.cap

function record(i, code = '044', length = L) {
  const planes = [],
    boxes = []
  const drawn = oliveLabFace(
    { code, base, h },
    i,
    length,
    (u, v, w, H, d, color) => planes.push({ u, v, w, H, d, color }),
    (u, v, w, H, d, D, color) => boxes.push({ u, v, w, H, d, D, color }),
  )
  return { drawn, planes, boxes }
}

// Every surface as a rectangle with its frontmost depth.
const surfaces = ({ planes, boxes }) => [
  ...planes.map((p) => ({ left: p.u, right: p.u + p.w, low: p.v, high: p.v + p.H, front: p.d })),
  ...boxes.map((b) => ({
    left: b.u - b.w / 2,
    right: b.u + b.w / 2,
    low: b.v - b.H / 2,
    high: b.v + b.H / 2,
    front: b.d + b.D / 2,
  })),
]
const near = (a, b) => Math.abs(a - b) < 1e-6

// light() draws a steel frame with a matching sill below it.
const windows = ({ boxes }) =>
  boxes
    .filter(
      (f) =>
        f.color === steel &&
        boxes.some(
          (s) =>
            s.color === trim &&
            near(s.u, f.u) &&
            near(s.w, f.w + 0.09) &&
            near(s.v, f.v - f.H / 2 - 0.02),
        ),
    )
    .map((f) => ({ u: f.u, v: f.v, w: f.w - 0.14, H: f.H - 0.14 }))

describe('Gates–Thomas west elevation', () => {
  const west = record(15)

  it('has three wide windows and an aligned narrow pair, with no basement lights', () => {
    const found = windows(west)
    expect(west.drawn).toBe(true)
    expect(found).toHaveLength(5)
    const expected = [
      [3.45, 3.075, 2.35],
      [3.45, 6.32, 2.35],
      [3.45, 9.72, 2.35],
      [9.03, 6.32, 1.02],
      [9.03, 9.72, 1.02],
    ]
    expected.forEach(([u, v, w], j) => {
      expect(found[j].u).toBeCloseTo(u, 6)
      expect(found[j].v).toBeCloseTo(v, 6)
      expect(found[j].w).toBeCloseTo(w, 6)
      expect(found[j].H).toBeCloseTo(2.2, 6)
    })
  })

  it('divides the wide windows into six columns and five rows', () => {
    const bars = west.planes.filter((p) => p.color === steel && p.u > 2.2 && p.u + p.w < 4.7)
    expect(bars.filter((p) => near(p.H, 2.2))).toHaveLength(3 * 5)
    const rows = west.planes.filter((p) => p.color === steel && near(p.w, 2.35))
    expect(rows).toHaveLength(3 * 4)
  })

  it('cuts the portal out of the wall plane', () => {
    const wall = west.planes.filter((p) => p.d === 0 && p.color === cream)
    expect(wall).toHaveLength(4)
    const area = wall.reduce((sum, p) => sum + p.w * p.H, 0)
    expect(area).toBeCloseTo(L * (h + 4) - gatesWest.mouth * gatesWest.height, 6)
  })

  it('keeps the clear width open to recessed, closed doors', () => {
    for (const du of [-1.08, -0.7, -0.09, 0, 0.09, 0.7, 1.08])
      for (const dv of [0.05, 0.6, 1.08, 1.9, 2.24, 2.5, 2.7]) {
        const u = gatesWest.u + du,
          v = floor + dv
        const hits = surfaces(west).filter(
          (s) => s.left < u && s.right > u && s.low < v && s.high > v,
        )
        expect(hits.length).toBeGreaterThan(0)
        expect(Math.max(...hits.map((s) => s.front))).toBeLessThan(-0.3)
      }
  })

  it('splays both reveals symmetrically to the clear width', () => {
    const jambs = west.boxes.filter((b) => b.color === cream && near(b.H, gatesWest.height))
    expect(jambs).toHaveLength(8)
    for (const s of [-1, 1]) {
      const inner = jambs
        .filter((b) => Math.sign(b.u - gatesWest.u) === s)
        .sort((a, b) => b.d - a.d)
        .map((b) => Math.abs(b.u - gatesWest.u) - b.w / 2)
      for (let k = 1; k < inner.length; k++) expect(inner[k]).toBeLessThan(inner[k - 1])
      expect(inner.at(-1)).toBeCloseTo(gatesWest.clear / 2, 6)
    }
  })

  it('runs the belt across the wall and stops it at the portal', () => {
    const belt = west.boxes
      .filter((b) => near(b.v, 1.9) && b.color === cream)
      .sort((a, b) => a.u - b.u)
    expect(belt).toHaveLength(2)
    expect(belt[0].u - belt[0].w / 2).toBeCloseTo(0, 6)
    expect(belt[0].u + belt[0].w / 2).toBeCloseTo(gatesWest.u - gatesWest.mouth / 2, 6)
    expect(belt[1].u - belt[1].w / 2).toBeCloseTo(gatesWest.u + gatesWest.mouth / 2, 6)
    expect(belt[1].u + belt[1].w / 2).toBeCloseTo(L, 6)
  })

  it('flanks the portal with two sconces and leaves the wall beyond blank', () => {
    const glass = west.boxes.filter((b) => b.color === '#fff3d4')
    const centers = [...new Set(glass.map((b) => b.u.toFixed(3)))]
    expect(centers).toEqual(['7.200', '10.860'])
    expect(glass).toHaveLength(6)
    expect(glass.every(b => isBulb(b.color))).toBe(true)
    const beyond = surfaces(west).filter((s) => s.left > 10.97)
    expect(beyond).toHaveLength(0)
  })

  it('leaves the sign area clear and stays within the projection limit', () => {
    expect(capTop + base).toBeCloseTo(2.815, 6)
    const inSign = surfaces(west).filter(
      (s) =>
        s.left < gatesWest.u + 1 &&
        s.right > gatesWest.u - 1 &&
        s.low < capTop + 0.45 - 1e-6 &&
        s.high > capTop + 1e-6,
    )
    expect(inSign).toHaveLength(1)
    expect(inSign[0].front).toBe(0)
    for (const s of surfaces(west)) expect(s.front).toBeLessThanOrEqual(0.275)
  })
})

describe('other elevations', () => {
  it('keeps the regular Gates–Thomas modules on every other return', () => {
    const regular = record(1),
      pitch = L / 4
    expect(regular.planes.filter((p) => p.d === 0)).toEqual([
      { u: 0, v: -4, w: L, H: h + 4, d: 0, color: cream },
    ])
    const expected = [0, 1, 2, 3].flatMap((j) =>
      [0.67, 2.96, 6.32, 9.72].map((v) => [pitch * (j + 0.5), v]),
    )
    expect(windows(regular).map(({ u, v }) => [u, v])).toEqual(expected)
    for (let i = 2; i <= 20; i++) if (i !== gatesWest.edge) expect(record(i)).toEqual(regular)
  })

  it('does not apply the west elevation to edge 15 of another laboratory', () => {
    const other = record(15, '045')
    expect(other.planes).toEqual([{ u: 0, v: -4, w: L, H: h + 4, d: 0, color: cream }])
    expect(other.boxes).toHaveLength(1)
  })
})

it('beds the steel sash and projecting sill in the west wall', () => {
  const { boxes } = record(gatesWest.edge)
  const pieces = boxes.filter((b) => b.w >= 1.13 && (near(b.H, 2.34) || near(b.H, 0.09)))
  expect(pieces).toHaveLength(10)
  for (const { d, D, H } of pieces) {
    expect(d - D / 2).toBeLessThanOrEqual(0.00001)
    expect(d + D / 2).toBeCloseTo(near(H, 0.09) ? 0.215 : 0.13)
  }
})

it('keeps the small west identification plate under the north sconce and clear of the opening', () => {
  const { boxes } = record(gatesWest.edge)
  const plaque = boxes.find(p => p.color === '#3a3028' && p.u < gatesWest.u && p.v > floor + 1)
  expect(plaque).toBeDefined()
  expect(plaque.u + plaque.w / 2).toBeLessThan(gatesWest.u - gatesWest.mouth / 2)
  expect(plaque.v - plaque.H / 2).toBeGreaterThan(1.95)
  expect(plaque.v + plaque.H / 2).toBeLessThan(floor + 1.5)
})
