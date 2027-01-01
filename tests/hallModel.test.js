import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import * as T from 'three'
import campus from '../public/data/campus.json'
import { landmark } from '../src/world/kit/campus'
import { placeBuilding } from '../src/world/kit/foundations'
import { buildingIndex, move, occupied } from '../src/gameplay/geo'
import { isWindow, reflects } from '../src/materials/glazing'
import { hall, hallColumns, hallOverhang, pierDepth, pierSpan, rotundaTop, screenDepth, westPierSpan }
  from '../src/world/hall/hallPlan'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { pathLamps } from '../src/world/grounds/pathLamps'
import { sculpture } from '../src/world/grounds/waterForms'
import { campus as lattice, expand, offsets, tile } from '../src/wayfinding/grid'
import { grid } from './terrainFixture'

const X = -77.5,
  Z = 92
const tower = structuredClone(campus.buildings.find((b) => b.code === '032'))
placeBuilding(tower, grid.elevation)

// Record what a builder draws, without a renderer.
function record() {
  const quads = [],
    boxes = [],
    cyls = []
  return {
    quads,
    boxes,
    cyls,
    quad: (a, b, c, d, color, m, room) => quads.push({ v: [a, b, c, d], color, room }),
    box: (x, y, z, w, h, d, color, ry = 0) => boxes.push({ x, y, z, w, h, d, color, ry }),
    cyl: (x, y, z, r, h, color) => cyls.push({ x, y, z, r, h, color }),
    shape() {},
    uplight() {},
    count: 0,
  }
}
const drawn = record()
landmark(drawn, tower)
const { base, poolBase } = tower

// World bounds of a box turned about the vertical axis.
function bounds({ x, y, z, w, h, d, ry }) {
  const c = Math.abs(Math.cos(ry)),
    s = Math.abs(Math.sin(ry))
  const u = (c * w + s * d) / 2,
    v = (s * w + c * d) / 2
  return [x - u, x + u, y - h / 2, y + h / 2, z - v, z + v]
}
test('the date has a continuous stone backing flush with the east corner', () => {
  const southAt = (x) => Math.max(...drawn.boxes.map(bounds)
    .filter(([l,r,low,high,t,s])=>l<=x && x<=r && low<base+1.7 && high>base+1.7 && s<100 && t<99.46)
    .map(box=>box[5]))
  const edge=southAt(-67.42)
  expect(edge).toBeCloseTo(99.45,4)
  for(const x of [-68.38,-68.01,-67.67,-67.51]){
    expect(southAt(x)).toBeCloseTo(edge,4)
  }
})

const centre = (q) => [0, 1, 2].map((i) => q.v.reduce((sum, p) => sum + p[i], 0) / 4)

test('the end faces take their lidar width and every face reaches the parapet', () => {
  expect(hall.width).toBeCloseTo(22.3)
  expect(hall.parapet).toBeCloseTo(43.85)
  expect(westPierSpan).toBeCloseTo(9.3)
  expect(pierSpan).toBeCloseTo(7.6)
  // Upper storeys only: the rotunda and pier are not part of the face width.
  const upper = drawn.boxes.map(bounds).filter((b) => b[2] > base + 2 && b[1] < -62.6)
  expect(Math.min(...upper.map((b) => b[4]))).toBeCloseTo(Z - hall.width / 2, 1)
  expect(Math.max(...upper.map((b) => b[5]))).toBeCloseTo(Z + hall.width / 2, 1)
  // North and south screens, then the four end-wall frames.
  const top = (keep) => Math.max(...drawn.boxes.map(bounds).filter(keep).map((b) => b[3]))
  for (const side of [-1, 1]) {
    const screen = top((b) => Math.abs((b[4] + b[5]) / 2 - Z - side * 10.9) < 0.3)
    expect(screen - base).toBeGreaterThan(hall.parapet - 0.05)
    expect(screen - base).toBeLessThan(hall.parapet + 0.2)
    for (const end of [-1, 1]) {
      const frame = top((b) => (b[0] + b[1]) / 2 > X + end * 11 - 0.4 &&
        (b[0] + b[1]) / 2 < X + end * 11 + 0.4 && ((b[4] + b[5]) / 2 - Z) * side > 8)
      expect(frame - base).toBeCloseTo(hall.parapet, 1)
    }
  }
})

test('upper floors block flight across the measured plan while the arcade stays open', () => {
  const at = (x, z, height) => occupied([tower], x, z, base + height)
  for (const z of [81.2, 82.65, 102.3, 103]) expect(at(-80, z, 20)).toBeTruthy()
  // The parapet is a wall around a lower deck.
  for (const z of [81.2, 103]) expect(at(-80, z, hall.parapet - 0.5)).toBeTruthy()
  expect(at(-80, 84, hall.parapet - 0.5)).toBeFalsy()
  expect(at(-80, 80.4, 20)).toBeFalsy()
  expect(at(-80, 103.8, 20)).toBeFalsy()
  expect(at(-80, 82.65, hall.parapet + 1)).toBeFalsy()
  // Both mapped walks and both doors still pass under the overhang.
  for (const [x, z] of [[-80, 82.65], [-70, 100.56], [-85.25, 101.25], [-85.25, 82.75]]) {
    expect(at(x, z, 1.7)).toBeFalsy()
    expect(occupied([tower], x, z)).toBeFalsy()
  }
  expect(hallColumns).toHaveLength(12)
  for (const [left, north, right, south] of hallColumns)
    expect(at((left + right) / 2, (north + south) / 2, 1.7)).toBeTruthy()
  // The old core under the tower is as solid as before.
  expect(at(-80, 92, 1.7)).toBeTruthy()
})

test('glass wings have four panes on the west and five on the east, about 1.1 m tall', () => {
  for (const [end, columns, span] of [[-1, 4, westPierSpan], [1, 5, pierSpan]]) {
    const face = drawn.boxes.filter((b) => {
      const [l, r, , , n, s] = bounds(b)
      return Math.abs((l + r) / 2 - X - end * 11.06) < 0.05 && Math.min(Math.abs(n - Z), Math.abs(s - Z)) > span / 2 - 0.1
    }).map(bounds)
    const tall = face.filter((b) => b[3] - b[2] > 20 && b[5] - b[4] < 0.1)
    expect(tall).toHaveLength(2 * (columns - 1))
    const rows = [...new Set(face.filter((b) => b[3] - b[2] < 0.1 && b[5] - b[4] > 4)
      .map((b) => +((b[2] + b[3]) / 2 - base).toFixed(3)))].sort((a, b) => a - b)
    expect(rows.length).toBeGreaterThan(30)
    for (let i = 1; i < rows.length; i++) expect(rows[i] - rows[i - 1]).toBeCloseTo(1.12, 1)
  }
})

test('both sides of both stone piers carry a column of perforated panels', () => {
  const holes = drawn.quads.filter((q) => q.color === '#3d3c3e')
  for (const [end, span] of [[-1, westPierSpan], [1, pierSpan]])
    for (const side of [-1, 1]) {
      const own = holes.map(centre).filter(([x, , z]) =>
        (x - X) * end > 11.5 && Math.abs(z - Z - side * span / 2) < 0.05)
      expect(own.length).toBeGreaterThan(150)
      // Individual holes can straddle a half-storey line. Distinct panels
      // have a clear gap between their rows on both piers.
      const rows = own.map(([, y]) => y).sort((a, b) => a - b)
      const starts = rows.filter((y, i) => !i || y - rows[i - 1] > 1)
      expect(starts).toHaveLength(10)
      for (let i = 2; i < starts.length; i++) expect(starts[i] - starts[i - 1]).toBeCloseTo(4.17, 1)
    }
})

test('three arches stand on piers under each of the north and south screens', () => {
  for (const side of [-1, 1]) {
    const posts = drawn.boxes.filter((b) => {
      const [l, r, lo, hi, n, s] = bounds(b)
      return lo < base && hi > base + 2 && hi < base + 4 && r - l < 0.8 && s - n < 0.8 &&
        Math.abs((n + s) / 2 - Z - side * 10.9) < 0.3
    })
    expect(posts.map((b) => +(b.x - X).toFixed(2)).sort((a, b) => a - b))
      .toEqual([-10.75, -3.67, 3.67, 10.75])
  }
})

test('the rotunda has eight broad bays of three panes under a scalloped canopy', () => {
  const glass = drawn.quads.filter((q) => q.color === '#232323' || q.color === '#86937a')
    .map(centre).filter(([x, , z]) => Math.hypot(x + 53, z - Z) < 8)
  const angle = ([x, , z]) => Math.atan2(z - Z, x + 53)
  const bays = new Set(glass.map((p) => ((Math.round(angle(p) / (Math.PI / 4)) % 8) + 8) % 8))
  expect(bays.size).toBe(8)
  // Three panes across: one light or curtain below the transom, and two halves of
  // the arched light above it.
  expect(glass).toHaveLength(8 * 3 * 3)
  expect(isWindow(reflects('#232323'))).toBe(true)
  const eave = drawn.quads.flatMap((q) => q.v).filter(([x, y, z]) =>
    y > poolBase + 5.4 && y < poolBase + 5.9 && Math.hypot(x + 53, z - Z) > 7)
  const radius = (want) => Math.max(...eave.filter(([x, , z]) =>
    Math.abs(Math.atan2(z - Z, x + 53) - want) < 0.03).map(([x, , z]) => Math.hypot(x + 53, z - Z)))
  expect(radius(0)).toBeGreaterThan(radius(Math.PI / 8) + 0.35)
  // The old thin drum and its 24 posts are gone.
  expect(drawn.cyls.filter((c) => c.x === -53)).toHaveLength(0)
})

test('Water Forms is a set of long dark blades just above the water', () => {
  const art = record()
  sculpture(art, 0)
  const colours = [...art.quads, ...art.cyls].map((o) => new T.Color(o.color))
  for (const c of colours) expect(c.getHSL({}, T.SRGBColorSpace).l).toBeLessThan(0.5)
  const points = art.quads.flatMap((q) => q.v)
  const span = (i) => Math.max(...points.map((p) => p[i])) - Math.min(...points.map((p) => p[i]))
  expect(span(0)).toBeGreaterThan(8)
  expect(span(2)).toBeGreaterThan(6)
  for (const [, y] of points) {
    expect(y).toBeGreaterThan(-0.3)
    expect(y).toBeLessThan(1.5)
  }
  // The footbridge starts west of x = -31.
  expect(Math.min(...points.map(([x]) => x))).toBeGreaterThan(-31)
})

test('lit end-wall rooms keep to the two panes beside each pier', () => {
  const wings = drawn.quads.filter((q) => q.color === '#494b4e' &&
    Math.max(...q.v.map((p) => p[1])) - Math.min(...q.v.map((p) => p[1])) > 20)
  const reach = (q) => q.v.map((p) => Math.abs(p[2] - Z))
  // An undefined room light leaves the shared per-room window mask in charge.
  const lit = wings.filter((q) => q.room === undefined)
  expect(lit).toHaveLength(4)
  for (const q of lit) {
    const span = q.v[0][0] < X ? westPierSpan : pierSpan
    expect(Math.min(...reach(q))).toBeCloseTo(span / 2)
    // No wider than the 3.06 m of glass that lit beside each pier before.
    expect(Math.max(...reach(q)) - Math.min(...reach(q))).toBeLessThan(3.06)
  }
  const dark = wings.filter((q) => q.room === 0)
  expect(dark).toHaveLength(4)
  expect(wings).toHaveLength(8)
})

// Level faces drawn over one plan point, from boxes and quads alike.
function levels(x, z) {
  const out = []
  for (const b of drawn.boxes) {
    const c = Math.cos(b.ry),
      s = Math.sin(b.ry)
    const u = c * (x - b.x) - s * (z - b.z),
      v = s * (x - b.x) + c * (z - b.z)
    if (Math.abs(u) < b.w / 2 && Math.abs(v) < b.d / 2) out.push(b.y - b.h / 2, b.y + b.h / 2)
  }
  for (const { v } of drawn.quads) {
    if (v.some((p) => Math.abs(p[1] - v[0][1]) > 1e-6)) continue
    let within = false
    for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
      const [a, , b] = v[i],
        [c, , d] = v[j]
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) within = !within
    }
    if (within) out.push(v[0][1])
  }
  return out.sort((a, b) => a - b)
}

test('the link roof never shares a plane with the recess or rotunda under it', () => {
  let covered = 0
  // The material is double sided, so faces within a few centimetres flicker.
  for (let x = -62.287; x < -59.4; x += 0.2)
    for (let z = 90.263; z < 93.75; z += 0.2) {
      const high = levels(x, z).filter((y) => y > base + 2.5 && y < base + 4)
      if (high.length > 1) covered++
      for (let i = 1; i < high.length; i++)
        expect(high[i] - high[i - 1], `${x.toFixed(2)}, ${z.toFixed(2)}`).toBeGreaterThan(0.015)
    }
  // The probe did cross the overlap.
  expect(covered).toBeGreaterThan(20)
})

test('arcade piers and corner columns run down into the ground', () => {
  for (const [west, north, east, south] of hallColumns) {
    const post = drawn.boxes.map(bounds).find((b) =>
      [b[0] - west, b[1] - east, b[4] - north, b[5] - south].every((d) => Math.abs(d) < 0.01))
    expect(post).toBeDefined()
    for (let i = 0; i <= 4; i++)
      for (let j = 0; j <= 4; j++) {
        const ground = grid.elevation(west + ((east - west) * i) / 4, north + ((south - north) * j) / 4)
        expect(post[2], `${west}, ${north}`).toBeLessThan(ground - 0.1)
      }
  }
})

test('the plant room stays behind the glass of both end walls', () => {
  const glass = Math.max(...drawn.quads.filter((q) => q.color === '#494b4e')
    .flatMap((q) => q.v.map((p) => p[0] - X)))
  // The plant room and its cap, then the core and the roof slab. Closer than
  // 10 cm they flicker through the glass from a few hundred metres.
  const rooms = drawn.boxes.map(bounds)
    .filter((b) => b[1] - b[0] > 20 && b[5] - b[4] > 5 && b[3] > base + 39)
  expect(rooms).toHaveLength(4)
  for (const [left, right] of rooms) {
    expect(right - X).toBeLessThan(glass - 0.1)
    expect(X - left).toBeLessThan(glass - 0.1)
  }
})

test('the end frames stand clear of the screen pilasters at all four corners', () => {
  const tall = drawn.boxes.map((b) => ({ color: b.color, at: bounds(b) }))
    .filter(({ at }) => at[3] - at[2] > 30)
  const outer = ([, , , , north, south]) => Math.max(Math.abs(north - Z), Math.abs(south - Z))
  const frames = tall.filter(({ color, at }) => color === '#eae8df' && outer(at) > 11)
  expect(frames).toHaveLength(4)
  for (const frame of frames)
    for (const other of tall) {
      if (other.color === frame.color) continue
      if (other.at[0] >= frame.at[1] || other.at[1] <= frame.at[0]) continue
      expect(Math.abs(outer(other.at) - outer(frame.at))).toBeGreaterThan(0.025)
    }
})

test('flight stops at the scalloped canopy where it overhangs the mapped outline', () => {
  const at = (angle, r, height) => occupied([tower], -53 + r * Math.cos(angle),
    Z + r * Math.sin(angle), poolBase + height)
  // Bay 4 faces west, over the link, which is solid at every height.
  for (const k of [0, 1, 2, 3, 5, 6, 7]) {
    const bay = (k * Math.PI) / 4
    expect(at(bay, 7.85, rotundaTop - 0.1), `bay ${k}`).toBeTruthy()
    expect(at(bay, 7.85, 1.7)).toBeFalsy()
    expect(at(bay, 7.85, rotundaTop + 0.6)).toBeFalsy()
    expect(at(bay, 8.1, rotundaTop - 0.1)).toBeFalsy()
    // Between bays the canopy draws back.
    expect(at(bay + Math.PI / 8, 7.7, rotundaTop - 0.1)).toBeFalsy()
  }
})

test('baked walking and riding links go around the arcade piers and corner columns', () => {
  const links = expand(readFileSync('src/wayfinding/links.bin'), lattice.width * lattice.height)
  const steps = offsets(lattice)
  // The bake samples every 25 cm with 82 cm of clearance from buildings.
  const blocked = (x, z) => [[0, 0], [0.82, 0], [-0.82, 0], [0, 0.82], [0, -0.82]].some(([u, v]) =>
    hallColumns.some(([a, b, c, d]) => x + u >= a && x + u <= c && z + v >= b && z + v <= d))
  const through = []
  let open = 0
  for (let z = 74; z <= 110; z++)
    for (let x = -96; x <= -58; x++) {
      const k = tile(x, z)
      for (const shift of [0, 4])
        for (let j = 0; j < 4; j++) {
          if (!((links[k] >> shift) & (1 << j))) continue
          open++
          const u = (k + steps[j]) % lattice.width + lattice.x - x
          const v = Math.floor((k + steps[j]) / lattice.width) + lattice.z - z
          if ([0, 1, 2, 3, 4].some((s) => blocked(x + (u * s) / 4, z + (v * s) / 4)))
            through.push(`${x},${z}${shift ? ' bike' : ''}`)
        }
    }
  expect(through).toEqual([])
  // A floor against an emptied patch. The hiding-cover planters here close
  // about 460 of the links an older bake had led through them.
  expect(open).toBeGreaterThan(4500)
})

// Level flight toward a point, one 60 fps step at a time, as main.js moves.
function fly([x, z], [X, Z], height) {
  const at = buildingIndex([tower]),
    player = { x, z },
    length = Math.hypot(X - x, Z - z)
  const blocked = (u, v) => flightBlocked(at, () => false, grid.elevation, u, v, base + height)
  for (let s = 0; s < length; s += 0.37)
    move(player, ((X - x) / length) * 0.37, ((Z - z) / length) * 0.37, blocked)
  return player
}

test('flight stops at the arch walls and end bands above the open ground floor', () => {
  for (const height of [3.5, 3.75, 4, 4.3]) {
    expect(fly([-94, 82.5], [-60, 82.5], height).x, `west band ${height}`).toBeLessThan(-88.9)
    expect(fly([-60, 82.5], [-94, 82.5], height).x, `east band ${height}`).toBeGreaterThan(-66.1)
    expect(fly([-84.5, 75], [-84.5, 90], height).z, `north ${height}`).toBeLessThan(81.2)
    for (const x of [-84.5, -77.5, -70.5])
      expect(fly([x, 106], [x, 94], height).z, `south ${x} ${height}`).toBeGreaterThan(102.8)
  }
  // The arches are real openings: low flight still passes under a crown.
  expect(fly([-77.5, 106], [-77.5, 101], 2.9).z).toBeLessThan(101.5)
})

test('flight collision follows the drawn arches, and walkers and bikes pass under them', () => {
  const faces = drawn.quads.filter((q) => q.color === '#f1f0e9' &&
    Math.max(...q.v.map((p) => p[1])) - base < 5.5 &&
    Math.abs(Math.abs(q.v[0][2] - Z) - screenDepth) < 0.5 &&
    Math.abs(q.v[0][2] - q.v[1][2]) < 1e-6)
  expect(faces.length).toBeGreaterThan(100)
  for (const { v: [a, b] } of faces) {
    const x = (a[0] + b[0]) / 2,
      z = a[2] - Math.sign(a[2] - Z) * 0.01 * Math.sign(Math.abs(a[2] - Z) - screenDepth - 0.2),
      head = (a[1] + b[1]) / 2 - base
    expect(occupied([tower], x, z, base + head + 0.02), `${x}, ${z}`).toBeTruthy()
    // Below the arch is open, clear of the piers.
    if (!hallColumns.some(([l, , r]) => x >= l && x <= r))
      expect(occupied([tower], x, z, base + head - 0.05), `${x}, ${z}`).toBeFalsy()
  }
  const at = buildingIndex([tower])
  for (const bike of [false, true])
    for (const u of [-7.21, 0, 7.21])
      for (const z of [81.2, 102.8])
        expect(obstruction(at, () => false, grid.elevation, X + u, z, undefined, bike)).toBeFalsy()
})

test('flight cannot enter the part of either stone pier outside the mapped outline', () => {
  for (const [end, span, height] of [[-1, westPierSpan, 1.7], [-1, westPierSpan, 30], [1, pierSpan, 30],
    [1, pierSpan, 1.7]])
    for (const side of [-1, 1]) {
      const u = side * (span / 2 - 0.1),
        x = X + end * (pierDepth(u, span) - 0.1)
      expect(occupied([tower], x, Z + u, base + height), `${x}, ${Z + u}`).toBeTruthy()
      // The mapped outline already covers the west pier's south corner.
      if (end > 0 || side < 0) expect(occupied([tower], x + end * 0.25, Z + u, base + height)).toBeFalsy()
    }
  // Both piers reach the ground.
  expect(occupied([tower], X + 14.9, Z - 3.7, base + 1.7)).toBeTruthy()
})

test('no path lamp stands under the overhang', () => {
  for (const [x, z] of pathLamps)
    expect(hallOverhang(x, z, hall.soffit), `lamp at ${x}, ${z}`).toBe(false)
})
