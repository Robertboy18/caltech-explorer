import { test, expect } from 'vitest'
import { placeBuilding } from '../src/world/kit/foundations'
import { mallHall } from '../src/world/baxter/mallHalls'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'

// Record the primitives without a renderer.
function record() {
  const quads = [],
    boxes = [],
    solids = []
  let count = 0
  mallHall(
    {
      get count() {
        return count
      },
      quad(a, b, c, d, color, shade, glow) {
        count += 6
        quads.push({ corners: [a, b, c, d], color, shade, glow })
      },
      box(x, y, z, w, h, d, color, yaw = 0) {
        count += 36
        boxes.push({ x, y, z, w, h, d, color, yaw })
      },
      cyl() {},
      vertex() {
        count++
      },
      uplight() {},
      steps: { solids: { box: (...args) => solids.push(args) } },
    },
    biology,
  )
  return { quads, boxes, solids }
}

const biology = structuredClone(campus.buildings.find((b) => b.code === '076'))
placeBuilding(biology, grid.elevation)
const scene = record()

// Express everything on one wall in its own coordinates: u runs along the
// edge from the campus survey, s points out toward the Mall.
function bayAt(i) {
  const [x, z] = biology.p[i],
    [X, Z] = biology.p[i + 1],
    len = Math.hypot(X - x, Z - z),
    t = (X - x) / len,
    r = (Z - z) / len
  const local = (px, pz) => [(px - x) * t + (pz - z) * r, (pz - z) * t - (px - x) * r]
  const inside = (u, s) => u > -0.01 && u < len + 0.01 && s > -0.001 && s < 0.3
  const quads = scene.quads.flatMap((q) => {
    const at = q.corners.map(([px, , pz]) => local(px, pz)),
      s = at[0][1]
    if (!at.every(([u, v]) => inside(u, v) && Math.abs(v - s) < 1e-6)) return []
    const y = q.corners.map((c) => c[1]),
      us = at.map(([u]) => u),
      left = Math.min(...us),
      right = Math.max(...us)
    return [
      {
        ...q,
        s,
        left,
        right,
        w: right - left,
        u: (left + right) / 2,
        low: (y[0] + y[1]) / 2,
        high: (y[2] + y[3]) / 2,
      },
    ]
  })
  const boxes = scene.boxes.flatMap((b) => {
    const [u, s] = local(b.x, b.z)
    return Math.abs(b.yaw - Math.atan2(-r, t)) < 1e-9 && inside(u, s) ? [{ ...b, u, s }] : []
  })
  return { len, quads, boxes }
}

const bays = [44, 45, 46].map(bayAt),
  [left, doors, right] = bays,
  sides = [left, right]

const rgb = (color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
const light = (color) => {
  const [r, g, b] = rgb(color)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const warm = ({ color }) => rgb(color)[0] - rgb(color)[2] > 40
const upper = (bay) => bay.quads.filter((q) => q.s > 0.035 && q.low > 5.9)
const glazing = (bay) =>
  upper(bay)
    .filter((q) => q.w > bay.len - 0.2)
    .sort((a, b) => a.low - b.low)

test('all three folded bays carry glass from the door frame to the eave', () => {
  for (const bay of bays) {
    const panes = glazing(bay)
    expect(panes.length).toBeGreaterThan(1)
    expect(panes[0].low).toBeLessThan(6)
    expect(panes.at(-1).high).toBeCloseTo(13.13, 1)
    for (let i = 1; i < panes.length; i++)
      expect(Math.abs(panes[i].low - panes[i - 1].high)).toBeLessThan(0.12)
  }
})

test('dark posts run the full height at each fold and a second crossbar joins them', () => {
  for (const bay of bays) {
    const posts = bay.boxes.filter((b) => b.h > 10)
    expect(posts).toHaveLength(2)
    for (const edge of [0, bay.len]) {
      const post = posts.find((b) => Math.abs(b.u - edge) < 0.1)
      expect(post).toBeDefined()
      expect(post.y - post.h / 2).toBeCloseTo(2.47, 1)
      expect(post.y + post.h / 2).toBeCloseTo(13.13, 1)
      expect(light(post.color)).toBeLessThan(75)
    }
    const bars = bay.boxes.filter((b) => Math.abs(b.y - 9.58) < 0.05 && b.w > bay.len - 0.02)
    expect(bars).toHaveLength(1)
  }
})

test('each lower side light is one broad pane with a low rail and no center post', () => {
  for (const bay of sides) {
    const middle = bay.boxes.filter((b) => b.h > 1 && Math.abs(b.u - bay.len / 2) < bay.len * 0.3)
    expect(middle).toHaveLength(0)
    const panes = bay.quads.filter((q) => q.s > 0.035 && q.low < 3 && q.high > 4)
    expect(panes).toHaveLength(1)
    expect(panes[0].w).toBeGreaterThan(bay.len - 0.2)
    const rails = bay.boxes.filter((b) => b.y > 2.6 && b.y < 4)
    expect(rails).toHaveLength(1)
    expect(rails[0].w).toBeGreaterThan(bay.len - 0.2)
  }
})

// At 265.7s the dark cylinders hang below the first crossbar. The
// lower light strips sit just above the leaf heads, not in the tall glazing.
test('one pendant in each transom hangs just above the warm strips', () => {
  for (const bay of bays) {
    const shapes = bay.quads.filter(q => q.s > .065 && q.low > 4.78 && q.high < 5.9),
      stems = shapes.filter((q) => q.w < 0.04),
      bodies = shapes.filter((q) => q.w > 0.2 && q.w < 0.37 && q.high - q.low > 0.3),
      bars = shapes.filter(warm)
    expect(stems).toHaveLength(1)
    expect(bodies).toHaveLength(1)
    expect(bars).toHaveLength(2)
    const [stem] = stems,
      [body] = bodies
    expect(stem.low).toBeCloseTo(body.high)
    expect(stem.high - stem.low).toBeLessThan(body.high - body.low)
    expect(stem.u).toBeCloseTo(body.u)
    expect(light(body.color)).toBeLessThan(50)
    expect(bars[0].w).toBeCloseTo(bars[1].w)
    expect(bars[0].w).toBeGreaterThan(body.w * 2)
    expect(bars[0].low).not.toBeCloseTo(bars[1].low)
    const glass = Math.max(...bay.quads.filter(q => q.low<4.8 && q.high>5.8).map(q => q.s))
    expect(glass).toBeGreaterThan(.04)
    expect(upper(bay).filter(warm)).toHaveLength(0)
    for (const bar of bars) {
      expect(body.low-bar.high).toBeGreaterThan(0)
      expect(body.low-bar.low).toBeLessThan(.36)
      expect(bar.s).toBeGreaterThan(glass)
      expect(bar.s).toBeLessThan(body.s)
    }
    // Only the posts, crossbar and head stand proud of the upper glass.
    const raised = bay.boxes.filter((b) => b.y > 6)
    expect(raised).toHaveLength(4)
    for (const b of raised) expect(b.s + b.d / 2).toBeGreaterThan(body.s)
  }
})

test('reflections shade gently from trees to sky and back into the eave shadow', () => {
  for (const bay of bays) {
    const tones = glazing(bay).map((q) => light(q.color)),
      brightest = tones.indexOf(Math.max(...tones))
    expect(brightest).toBeGreaterThan(0)
    expect(brightest).toBeLessThan(tones.length - 1)
    for (let i = 1; i < tones.length; i++) {
      expect(Math.abs(tones[i] - tones[i - 1])).toBeLessThan(20)
      expect(Math.sign(tones[i] - tones[i - 1])).toBe(i <= brightest ? 1 : -1)
    }
    const shadow = bay.quads.filter(
      (q) => q.s > 0.02 && q.w > bay.len - 0.02 && q.low < 13.13 && q.high > 14.2,
    )
    expect(shadow).toHaveLength(1)
    expect(light(shadow[0].color)).toBeLessThan(55)
  }
})

test('door leaves, notices and collision boxes stay as they were', () => {
  const notices = doors.quads.filter((q) => q.color === '#e2ddce')
  expect(notices).toHaveLength(2)
  for (const q of notices) {
    expect(q.low).toBeCloseTo(3.851)
    expect(q.high).toBeCloseTo(4.171)
  }
  expect(doors.quads.filter((q) => q.color === '#9a9884')).toHaveLength(8)
  const leaves = doors.quads.filter((q) => q.s > 0.035 && q.high < 4.7 && q.w > 0.5)
  expect(leaves).toHaveLength(4)
  expect(doors.boxes.filter((b) => b.color === '#989894')).toHaveLength(6)
  const stile = doors.boxes.filter((b) => b.h > 2 && Math.abs(b.u - doors.len / 2) < 0.01)
  expect(stile).toHaveLength(1)
  expect(stile[0].y-stile[0].h/2).toBeCloseTo(2.47,1)
  expect(stile[0].y+stile[0].h/2).toBeCloseTo(4.74,1)

  const solids = scene.solids.filter((a) => a[5] === 2.36 && a[6] === 5.94)
  expect(solids).toHaveLength(3)
  bays.forEach((bay, i) => {
    expect(solids[i][2]).toBeCloseTo(bay.len)
    expect(solids[i][3]).toBe(i === 1 ? 0.266 : 0.176)
  })
})

test('the vestibule stays within a small triangle budget', () => {
  const triangles = bays.reduce((n, bay) => n + bay.quads.length * 2 + bay.boxes.length * 12, 0)
  expect(triangles).toBeLessThanOrEqual(560)
})
