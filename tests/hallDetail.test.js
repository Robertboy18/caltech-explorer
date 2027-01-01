// Caltech Hall details checked against the 2010, walking-tour and 2022
// photographs: the east pier and ground floor, the stone, lamps, lettering,
// rotunda panes and roof masts.
import { afterAll, expect, test, vi } from 'vitest'
import campus from '../public/data/campus.json'
import { landmark } from '../src/world/kit/campus'
import { placeBuilding } from '../src/world/kit/foundations'
import { inside, occupied } from '../src/gameplay/geo'
import { isWindow, reflects } from '../src/materials/glazing'
import { hallNameplate } from '../src/world/hall/hallFront'
import { hall, pierDepth, pierSpan, westPierSpan } from '../src/world/hall/hallPlan'
import { grid } from './terrainFixture'

const X = -77.5,
  Z = 92
const tower = structuredClone(campus.buildings.find((b) => b.code === '032'))
placeBuilding(tower, grid.elevation)
const { base, poolBase } = tower

const quads = [],
  boxes = []
landmark({
  quad: (a, b, c, d, color, m, room) => quads.push({ v: [a, b, c, d], color, room }),
  box: (x, y, z, w, h, d, color, ry = 0) => boxes.push({ x, y, z, w, h, d, color, ry }),
  cyl() {},
  shape() {},
  uplight() {},
  count: 0,
}, tower)
afterAll(() => vi.unstubAllGlobals())

test('hiding the opaque tower preserves its arcade, return box and entry mats in the campus pass', () => {
  function batch() {
    const parts = [], surfaces = []
    return {parts,surfaces,box:(...p)=>parts.push(p),quad:(...q)=>surfaces.push(q),
      cyl(){},shape(){},uplight(){},count:0}
  }
  const shell = batch(), approach = batch()
  landmark(shell,tower,approach)
  expect(approach.parts.filter(([,,,,h,d])=>h===3.5 && Math.abs(d-.55)<.01)).toHaveLength(8)
  // The four corner columns meet the end bands at 3 m, below the soffit.
  expect(approach.parts.filter(([,y,,,h,d])=>h===2.4 && d===1.5 &&
    Math.abs(y-h/2-base-3)<.01)).toHaveLength(4)
  expect(approach.parts.some(([,y,,,h])=>Math.abs(y-h/2-base-hall.soffit)<.01)).toBe(true)
  expect(approach.parts.filter(p=>p[6]==='#d94b10')).toHaveLength(1)
  expect(shell.parts.filter(p=>p[6]==='#d94b10')).toHaveLength(0)
  expect(approach.surfaces.filter(q=>q[4]==='#34363b')).toHaveLength(8)
  expect(approach.surfaces.filter(q=>q[4]==='#e2e0d8').length).toBeGreaterThan(60)
  expect(shell.parts.length+approach.parts.length).toBe(boxes.length)
  expect(shell.surfaces.length+approach.surfaces.length).toBe(quads.length)
})

// World bounds of a box turned about the vertical axis.
function bounds({ x, y, z, w, h, d, ry, color }) {
  const c = Math.abs(Math.cos(ry)),
    s = Math.abs(Math.sin(ry))
  const u = (c * w + s * d) / 2,
    v = (s * w + c * d) / 2
  return { color, left: x - u, right: x + u, low: y - h / 2, high: y + h / 2, north: z - v, south: z + v }
}
const extent = (points, i) => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))]
const centre = (q) => [0, 1, 2].map((i) => q.v.reduce((sum, p) => sum + p[i], 0) / 4)
const level = (hex) => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0) / 765

test('the east stone pier reaches the pool bed, with a perforated panel at ground floor', () => {
  const core = boxes.map(bounds).find((b) =>
    Math.abs((b.left + b.right) / 2 - (X + 12.62)) < 0.01 && b.high - b.low > 35)
  for (const u of [-pierSpan / 2, 0, pierSpan / 2])
    expect(core.low).toBeLessThan(grid.elevation(X + pierDepth(u, pierSpan), Z + u) - 0.1)
  // Both flanks of both piers, following the side that the photo shows.
  const holes = quads.filter((q) => q.color === '#3d3c3e').map(centre)
  for (const [end, span] of [[-1, westPierSpan], [1, pierSpan]])
    for (const side of [-1, 1]) {
      const own = holes.filter(([x, , z]) => (x - X) * end > 11.5 &&
        Math.abs(z - Z - side * span / 2) < 0.05)
      const check = (panel, cols, rows) => {
        expect(panel).toHaveLength(cols * rows)
        expect(new Set(panel.map(([x]) => x.toFixed(4))).size).toBe(cols)
        expect(new Set(panel.map(([, y]) => y.toFixed(4))).size).toBe(rows)
      }
      const ground = own.filter(([, y]) => y - base < 3)
      if (end < 0) check(ground, 4, 6)
      else {
        check(ground, 3, 9)
        for (let i = 0; i < 9; i++)
          check(own.filter(([, y]) => Math.abs(y - base - (6.6 + i * 4.17)) < 1.2), 3, 7)
      }
    }
})

test('only a low dark recess joins the east pier to the rotunda', () => {
  const link = boxes.map(bounds).filter((b) => b.right > -61 && b.left < -60 &&
    b.north < Z && b.south > Z && b.high - base < 6 && b.south - b.north < 4)
  expect(link.length).toBeGreaterThan(0)
  for (const b of link) {
    expect(b.high - base).toBeLessThan(3.5)
    expect(reflects(b.color)).toBe(0)
  }
  // It runs from inside the pier to the rotunda glazing.
  expect(Math.min(...link.map((b) => b.left))).toBeLessThan(X + pierDepth(0) - 0.3)
  expect(Math.max(...link.map((b) => b.right))).toBeGreaterThan(-59.45)
  // Flight meets the recess and the pier, and nothing invisible above them.
  const at = (x, z, height) => occupied([tower], x, z, base + height)
  expect(at(-61.8, Z, 2)).toBeTruthy()
  expect(at(-61.8, Z, 4.2)).toBeFalsy()
  expect(at(X + 14.7, Z - 3.6, 1.7)).toBeTruthy()
})

test('a dark granite wall fills the ground floor under both east wings', () => {
  // The wet-looking dark panels reflect the court without turning
  // into illuminated windows after dark.
  expect(reflects('#2c2d30')).toBe(23)
  expect(isWindow(reflects('#2c2d30'))).toBe(false)
  const granite = boxes.map(bounds).filter((b) => b.color === '#2c2d30')
  const walls = (end) => granite.filter((b) => Math.abs((b.left + b.right) / 2 - X - end * 10.06) < 0.01)
  for (const [end, reach, pier] of [[1, 7.45, pierSpan / 2], [-1, 6.75, westPierSpan / 2]]) {
    expect(walls(end)).toHaveLength(2)
    for (const b of walls(end)) {
      const out = [b.north, b.south].map((z) => Math.abs(z - Z)).sort((a, c) => a - c)
      expect(out[0]).toBeLessThanOrEqual(pier + 0.01)
      expect(out[1]).toBeCloseTo(reach)
      expect(b.high - base).toBeGreaterThanOrEqual(2.99)
    }
  }
  // The east wall starts below the ground, and inside the mapped outline, so
  // the walk past each corner stays as open as it was.
  for (const b of walls(1))
    for (const z of [b.north, b.south]) {
      expect(b.low).toBeLessThan(grid.elevation(X + 10.06, z) - 0.05)
      expect(inside(tower.p, b.right, z + Math.sign(Z - z) * 0.01)).toBe(true)
    }
  // Panel joints, so that the wall does not read as an opening.
  const seams = boxes.map(bounds).filter((b) => b.color === '#4a4c50')
  expect(seams).toHaveLength(6)
  for (const b of seams) expect(b.right).toBeGreaterThan(walls(1)[0].right)
})

// The stone faces of one pier.
const face = (end) => quads.filter((q) => q.v.every((p) => (p[0] - X) * end > 14.5) &&
  extent(q.v, 1)[0] - base < 45)

test('the stone screen is pale grey, close to the white frame', () => {
  for (const end of [-1, 1]) {
    const slabs = face(end).filter((q) => extent(q.v, 1)[1] - extent(q.v, 1)[0] > 3 &&
      extent(q.v, 2)[1] - extent(q.v, 2)[0] > 1)
    expect(slabs.length).toBeGreaterThanOrEqual(6)
    for (const q of slabs) expect(level(q.color) / level('#eae8df')).toBeGreaterThan(0.74)
  }
})

test('stone panels are about 1.1 m tall, and 1.45 m below the lamps', () => {
  for (const [end, span] of [[-1, westPierSpan], [1, pierSpan]]) {
    const joints = face(end).filter((q) => {
      const [low, high] = extent(q.v, 1)
      const [north, south] = extent(q.v, 2)
      return Math.abs(high - low - 0.018) < 0.001 && south - north > 1
    })
    const rows = [...new Set(joints.map((q) => +(extent(q.v, 1)[0] - base).toFixed(3)))]
      .sort((a, b) => a - b)
    for (let i = 1; i < rows.length; i++) {
      const gap = rows[i] - rows[i - 1]
      expect(gap).toBeGreaterThan(1.05)
      expect(gap).toBeLessThan(rows[i] < 5.9 ? 1.5 : 1.15)
    }
    expect(rows[0]).toBeCloseTo(1.45)
    expect(rows.at(-1)).toBeGreaterThan(hall.peak - 1.2)
    // Six panels across.
    expect(joints).toHaveLength(6 * rows.length)
    expect(span / 6).toBeLessThan(1.6)
  }
})

test('four silver cylinder lamps, lit underneath, stand on the west pier', () => {
  const silver = quads.filter((q) => q.color === '#d5d6d8' && centre(q)[0] < X)
  const warm = boxes.map(bounds).filter((b) => b.color === '#ffedc3' && b.right < X)
  for (let k = 0; k < 4; k++) {
    const u = (k - 1.5) * 2.5
    const near = (q) => Math.abs(centre(q)[2] - Z - u) < 0.5
    const body = silver.filter(near).flatMap((q) => q.v)
    expect(silver.filter(near).length).toBeGreaterThanOrEqual(8)
    const [low, high] = extent(body, 1)
    expect(high - low).toBeCloseTo(0.98)
    expect((high + low) / 2 - base).toBeCloseTo(4.94)
    const [north, south] = extent(body, 2)
    expect(south - north).toBeCloseTo(0.35, 1)
    // Proud of the stone, on the west side.
    expect(X - extent(body, 0)[0]).toBeGreaterThan(pierDepth(u, westPierSpan) + 0.3)
    // A box registers as a bulb, so the mouth glows at night.
    const mouth = warm.filter((b) => Math.abs((b.north + b.south) / 2 - Z - u) < 0.1)
    expect(mouth).toHaveLength(1)
    expect(mouth[0].high).toBeLessThanOrEqual(low + 0.001)
  }
})

test('both sides of the east link have two bracket lamps clear of the pier and canopy', () => {
  const silver = quads.filter(q => q.color === '#d5d6d8' && centre(q)[0] > X)
  const mouths = boxes.map(bounds).filter(b => b.color === '#ffedc3' && b.left > X)
  expect(mouths).toHaveLength(4)
  for (const side of [-1, 1]) {
    const pair = mouths.filter(b => (b.north - Z) * side > 0)
    expect(pair).toHaveLength(2)
    for (const m of pair) {
      const z = (m.north + m.south) / 2
      const body = silver.filter(q => Math.abs(centre(q)[2] - z) < .3).flatMap(q => q.v)
      expect(body.length).toBeGreaterThanOrEqual(8 * 4)
      const [bottom, top] = extent(body, 1)
      expect(top - bottom).toBeCloseTo(.98)
      expect(m.low - base).toBeGreaterThan(3.5)
      expect(m.high).toBeLessThanOrEqual(bottom)
      for (const [x, , t] of body) {
        expect(x - X - pierDepth(t - Z)).toBeGreaterThan(.05)
        expect(Math.hypot(x + 53, t - Z)).toBeGreaterThan(8.1)
      }
    }
  }
})

test('the lettering spans half the pier over a dark shadow edge and hugs the stone', () => {
  const written = []
  const context = {
    fillText(text, x, y) {
      written.push({ text, x, y, ink: this.fillStyle })
    },
  }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  const scene = { added: [], add(mesh) { this.added.push(mesh) } }
  const mesh = hallNameplate(scene, base)
  expect(scene.added).toEqual([mesh])
  const { width, height } = mesh.geometry.parameters
  expect(width).toBeCloseTo(5.8)
  expect(height).toBeCloseTo(0.69)
  expect(written).toHaveLength(2)
  const [shadow, letters] = written
  expect(shadow.text).toBe(letters.text)
  expect(level(shadow.ink)).toBeLessThan(0.2)
  expect(level(letters.ink)).toBeGreaterThan(0.45)
  expect(shadow.y).toBeGreaterThan(letters.y)
  expect(mesh.userData.prepareShader).toBe(true)
  mesh.updateMatrixWorld()
  const at = mesh.geometry.attributes.position
  const point = mesh.position.clone()
  for (let i = 0; i < at.count; i++) {
    point.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld)
    const u = point.z - Z,
      // Six flat facets stand in for the curve, at most 1 cm outside it.
      clear = X - point.x - pierDepth(u, westPierSpan)
    expect(clear).toBeGreaterThan(0.02)
    expect(clear).toBeLessThan(0.09)
    expect(Math.abs(point.y - base - 3.33)).toBeLessThan(0.35)
  }
})

test('both approaches see continuous glass below the transoms on the pond sides', () => {
  const panes = quads.filter(q => {
    const [x, , z] = centre(q)
    const [low, high] = extent(q.v, 1)
    return Math.hypot(x + 53, z - Z) < 7 && Math.abs(low - poolBase - 1.15) < .001 &&
      Math.abs(high - poolBase - 3.76) < .001
  })
  expect(panes).toHaveLength(24)
  for (const k of [-2, -1, 1, 2]) {
    const set = panes.filter(q => {
      const [x, , z] = centre(q)
      return Math.round(Math.atan2(z - Z, x + 53) * 4 / Math.PI) === k
    })
    expect(set).toHaveLength(3)
    for (const q of set) {
      expect(reflects(q.color)).toBe(17)
      const upper = quads.filter(p => p.v.some(v => q.v.slice(2).some(w =>
        v.every((u, i) => Math.abs(w[i] - u) < .001))) && extent(p.v, 1)[1] > poolBase + 4)
      expect(upper.filter(p => p.room === q.room && isWindow(reflects(p.color))).length).toBeGreaterThanOrEqual(2)
    }
  }
})

test('east-facing rotunda bays have dark upper lights over sage curtains, with no slit under the fascia', () => {
  const flat = 6.9 * Math.cos(Math.PI / 8),
    half = 6.9 * Math.sin(Math.PI / 8)
  const onFlat = (p, r) => Math.abs(p[0] - (-53 + r)) < 0.001 && Math.abs(p[2] - Z) <= half + 0.001
  const glass = quads.filter((q) => q.v.every((p) => onFlat(p, flat)))
  const sill = poolBase + 1.15,
    transom = poolBase + 3.76
  const lower = glass.filter((q) => Math.abs(extent(q.v, 1)[0] - sill) < 0.001),
    upper = glass.filter((q) => Math.abs(extent(q.v, 1)[0] - transom) < 0.001)
  expect(lower).toHaveLength(3)
  for (const q of upper) expect(isWindow(reflects(q.color))).toBe(true)
  for (const q of lower) {
    // A matte curtain: the green glass finish draws light strips across it.
    expect(reflects(q.color)).toBe(0)
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(q.color.slice(i, i + 2), 16))
    expect(g).toBeGreaterThan(r)
    expect(g).toBeGreaterThan(b)
    for (const top of upper) expect(level(q.color)).toBeGreaterThan(level(top.color) + 0.1)
  }
  // Height of an edge made of straight pieces, at u along the bay.
  const along = (edges, u) => {
    for (const [a, b] of edges) {
      const [l, r] = [a, b].map((p) => Z - p[2])
      if (u >= Math.min(l, r) - 1e-9 && u <= Math.max(l, r) + 1e-9)
        return a[1] + ((b[1] - a[1]) * (u - l)) / (r - l)
    }
  }
  const tops = upper.map((q) => [q.v[2], q.v[3]])
  const fascia = quads.filter((q) => q.color === '#eae8df' && q.v.every((p) => onFlat(p, flat + 0.12)))
    .map((q) => [q.v[0], q.v[1]])
  for (let i = 1; i < 200; i++) {
    const u = half * (i / 100 - 1)
    expect(Math.abs(along(fascia, u) - along(tops, u)), `u ${u.toFixed(2)}`).toBeLessThan(0.002)
  }
})

test('two thin masts lean out from the west corners of the roof', () => {
  const parapet = base + hall.parapet
  const high = quads.filter((q) => extent(q.v, 1)[1] > parapet + 1 && extent(q.v, 0)[1] < X - 9.5 &&
    Math.abs(centre(q)[2] - Z) > 8)
  for (const side of [-1, 1]) {
    const own = high.filter((q) => (centre(q)[2] - Z) * side > 0).flatMap((q) => q.v)
    expect(own.length).toBeGreaterThan(0)
    const top = own.reduce((a, b) => (b[1] > a[1] ? b : a)),
      foot = own.reduce((a, b) => (b[1] < a[1] ? b : a))
    expect(top[1] - parapet).toBeGreaterThan(3)
    expect(foot[1] - parapet).toBeLessThan(0.05)
    expect((top[2] - foot[2]) * side).toBeGreaterThan(0.6)
  }
})

test('the joints in the glass wings are no darker than the glass', () => {
  const joints = boxes.filter((b) => {
    const { left, right, low, high, north, south } = bounds(b)
    return Math.abs(Math.abs((left + right) / 2 - X) - 11.06) < 0.01 &&
      (high - low < 0.1 ? south - north > 4 : high - low > 20 && south - north < 0.1)
  })
  expect(joints.length).toBeGreaterThan(100)
  for (const j of joints) expect(level(j.color)).toBeGreaterThan(level('#494b4e'))
})
