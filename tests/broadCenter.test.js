import { beforeAll, expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/foundations'
import { steppedLabs, streetFace, streetGardens } from '../src/wilsonLabs'
import { isWindow, reflects } from '../src/glazing'
import { buildingIndex, move, roofAt } from '../src/geo'
import { flightBlocked, obstruction } from '../src/navigation'

// Positions read from the 2011 and 2017 photographs, in campus metres.
const south = -209.46
let o
const prims = []
const record = {
  box(x, y, z, w, h, d, c, ry = 0) { prims.push({ kind: 'box', x, y: y - o.base, z, w, h, d, c, ry }) },
  quad(a, b, c, d, color) {
    const pts = [a, b, c, d].map(([x, y, z]) => [x, y - o.base, z])
    const span = (i) => Math.max(...pts.map((p) => p[i])) - Math.min(...pts.map((p) => p[i]))
    const mid = (i) => (Math.max(...pts.map((p) => p[i])) + Math.min(...pts.map((p) => p[i]))) / 2
    prims.push({ kind: 'quad', pts, c: color, x: mid(0), y: mid(1), z: mid(2), w: span(0), h: span(1), d: span(2) })
  },
  cyl(x, y, z, r, h, c) { prims.push({ kind: 'cyl', x, y: y - o.base, z, w: 2 * r, h, d: 2 * r, c }) },
  shape(g, x, y, z, w, h, d, c) { prims.push({ kind: 'shape', x, y: y - o.base, z, w, h, d, c }) },
}
const glass = () => prims.filter((p) => isWindow(reflects(p.c)))
const within = (p, x0, x1, y0, y1, z, dz = .6) =>
  p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && Math.abs(p.z - z) < dz

// Draw every outline edge the way build.js does.
function faces(b) {
  const p = [...o.p.slice(0, 18), ...o.p.slice(26)]
  p.forEach(([x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    const len = Math.hypot(X - x, Z - z), a = (X - x) / len, c = (Z - z) / len
    const pos = (u, v, s) => [x + u * a - c * s, o.base + v, z + u * c + a * s]
    const plane = (u, v, w, h, s, color) =>
      b.quad(pos(u, v, s), pos(u + w, v, s), pos(u + w, v + h, s), pos(u, v + h, s), color)
    const box = (u, v, w, h, s, d, color) => b.box(...pos(u, v, s), w, h, d, color, Math.atan2(-c, a))
    expect(streetFace(b, o, i, len, plane, box, pos, grid.elevation), 'edge ' + i).toBe(true)
  })
}

beforeAll(() => {
  o = structuredClone(data.buildings.find((b) => b.code === '096'))
  placeBuilding(o, grid.elevation)
  steppedLabs(record, o)
  faces(record)
})

test('the eastern stone block has three narrow windows on each of three floors', () => {
  const panes = glass().filter((p) => within(p, -190.9, -166.9, -1, 15.4, south))
  expect(panes).toHaveLength(9)
  expect([...new Set(panes.map((p) => p.x.toFixed(1)))].sort()).toEqual(['-173.4', '-176.4', '-179.4'])
  const floors = [...new Set(panes.map((p) => Math.round(p.y)))].sort((a, b) => a - b)
  expect(floors).toHaveLength(3)
  for (const p of panes) {
    expect(p.w).toBeLessThan(1.2)
    expect(p.h).toBeGreaterThan(1.8)
    expect(p.h).toBeLessThan(2.3)
  }
})

test('sunshades stay on the north wing west face and leave the south face bare', () => {
  const shade = prims.filter((p) => p.c === '#8896a4')
  expect(shade.length).toBeGreaterThanOrEqual(6 * 6 * 3)
  for (const p of shade) expect(p.x).toBeLessThan(-217.1)
})

test('the entrance bay is glazed metal with a door, a gridded window and three canopy slabs', () => {
  const bay = (y0, y1) => glass().filter((p) => within(p, -199.1, -190.9, y0, y1, -210.4, 1.2))
  // Ground floor glass door under the lowest slab, and a narrow window beside it.
  expect(bay(0, 2.4).filter((p) => Math.abs(p.x + 192.25) < .9).length).toBeGreaterThan(0)
  expect(bay(1, 3.6).some((p) => Math.abs(p.x + 196.1) < .4)).toBe(true)
  // The broad middle window spans about 3.4 m.
  const middle = bay(5, 8.4).find((p) => p.w > 3)
  expect(middle.x).toBeCloseTo(-197.1, 0)
  const slabs = prims.filter((p) => p.kind === 'box' && p.w > 2 && p.w < 3 && p.d > 1.5 && p.h > .8 && p.h < 1.2)
  expect(slabs.map((p) => +p.y.toFixed(0)).sort((a, b) => a - b)).toEqual([4, 9, 14])
  for (const p of slabs) expect(p.x).toBeCloseTo(-192, 0)
})

test('the parapet is lettered BROAD CENTER and the dedication sits low beside the bay', async () => {
  const { ink } = await import('../src/broadLettering')
  const extent = (list) => {
    const xs = list.flatMap((p) => p.pts.map((q) => q[0])), ys = list.flatMap((p) => p.pts.map((q) => q[1]))
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  }
  const letters = prims.filter((p) => p.c === ink)
  const [l, r, b, t] = extent(letters.filter((p) => p.y > 10))
  expect(l).toBeCloseTo(-186.8, 0)
  expect(r).toBeCloseTo(-170.7, 0)
  expect(t - b).toBeGreaterThan(.55)
  expect((t + b) / 2).toBeCloseTo(14.45, 0)
  const low = extent(letters.filter((p) => p.y < 4))
  expect(low[0]).toBeCloseTo(-188.6, 0)
  expect(low[1]).toBeCloseTo(-183.9, 0)
  // The surveyed face is slightly skewed. Letters stand proud of it throughout.
  for (const p of letters) expect(p.z).toBeGreaterThan(-209.48 - (p.x + 190.92) * .03 / 24.13 + .02)
})

// Height and reach along z of a box that may be turned on its wall.
const topOf = (p) => p.y + p.h / 2
const reachZ = (p) => Math.abs(p.w / 2 * Math.sin(p.ry)) + Math.abs(p.d / 2 * Math.cos(p.ry))
const copings = () => prims.filter((p) => p.kind === 'box' && p.c === '#cfc8b8')

test('the floodlights stand on the coping, so they never shade the lettering', () => {
  // A light above a coping and behind its front edge throws its shadow onto
  // the coping, wherever the sun stands in front of the wall.
  for (const [xs, high, wide] of [[[-190.6, -182.8, -175.1], o.h + .32, 20], [[-207, -200.6], 10.6, 8]]) {
    for (const x of xs) {
      const coping = copings().find((p) => Math.abs(topOf(p) - high) < .01 && p.w > wide && Math.abs(p.z - south) < .3)
      const parts = prims.filter((p) => p.kind === 'box' && p.w <= .3 && Math.abs(p.x - x) < .2 &&
        p.y > high - 1 && p.y < high + 1 && Math.abs(p.z - south) < .8)
      expect(parts.length, 'light at ' + x).toBeGreaterThanOrEqual(2)
      for (const p of parts) {
        expect(p.y - p.h / 2).toBeGreaterThanOrEqual(high - 1e-6)
        expect(p.z + p.d / 2).toBeLessThanOrEqual(coping.z + coping.d / 2)
      }
    }
  }
})

test('the eastern parapet coping has no gaps on the east face or in the entrance recess', () => {
  const covered = (x, z) => copings().some((p) =>
    Math.abs(topOf(p) - (o.h + .32)) < .01 && Math.abs(p.x - x) < .3 && Math.abs(p.z - z) <= reachZ(p))
  for (const z of [-214, -220, -221.2, -222.4, -235]) expect(covered(-166.8, z), 'east ' + z).toBe(true)
  expect(covered(-190.92, -210.5), 'recess').toBe(true)
})

test('the sloping annex roof is closed at its east end', () => {
  const cap = prims.filter((p) => p.kind === 'quad' && p.w < .01 && Math.abs(p.x + 209.9) < .01)
  expect(cap).toHaveLength(1)
  expect(cap[0].y - cap[0].h / 2).toBeCloseTo(5, 2)
  expect(cap[0].h).toBeCloseTo(.16, 2)
})

test('walls are warm limestone with its own coursed finish and tan bands', async () => {
  const { limestone, tan } = await import('../src/broadCenter')
  expect(isWindow(reflects(limestone))).toBe(false)
  expect(reflects(limestone)).toBe(20)
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  for (const color of [limestone, tan]) {
    const [r, g, b] = rgb(color)
    expect(r).toBeGreaterThan(g)
    expect(g).toBeGreaterThan(b + 8)
  }
  const bands = prims.filter((p) => p.c === tan && within(p, -181, -176, 0, 15.4, south))
  expect([...new Set(bands.map((p) => p.y.toFixed(1)))].sort((a, b) => a - b)).toEqual(['4.6', '9.2', '13.8'])
})

test('the tower shows stone to the south and glazing to the west', () => {
  const inTower = (p) => p.x > -200.6 && p.x < -193 && p.y > 10.8 && p.z < -213 && p.z > -221
  const facingSouth = glass().filter((p) => inTower(p) && p.x > -200)
  expect(facingSouth).toHaveLength(0)
  const west = glass().filter((p) => inTower(p) && Math.abs(p.x + 200.33) < .15)
  expect(west.length).toBeGreaterThan(0)
  const top = Math.max(...prims.filter((p) => p.kind === 'box' && within(p, -198, -195, 10, 25, -217, 4))
    .map((p) => p.y + p.h / 2))
  expect(top).toBeGreaterThan(18.3)
  expect(top).toBeLessThan(19)
})

test('the western stepped blocks are equal in width with a green door under a grey canopy', () => {
  const stone = prims.filter((p) => p.kind === 'box' && reflects(p.c) === 20 && p.z > -216 && p.x < -199)
  const block = (top) => stone.filter((p) => Math.abs(p.y + p.h / 2 - top) < .15 && p.w > 5)
  const [annex] = block(5), [two] = block(10.5)
  expect(annex.x - annex.w / 2).toBeCloseTo(-217.1, 1)
  expect(annex.x + annex.w / 2).toBeCloseTo(-208.1, 1)
  expect(two.x - two.w / 2).toBeCloseTo(-208.1, 1)
  expect(two.x + two.w / 2).toBeCloseTo(-199.08, 1)
  const green = prims.filter((p) => p.c === '#7f9e88')
  expect(green).toHaveLength(1)
  expect(green[0].x).toBeCloseTo(-203.6, 1)
  expect(green[0].h).toBeGreaterThan(2.1)
  const canopy = prims.find((p) => p.kind === 'box' && p.w > 4.4 && p.w < 4.9 && p.h > .4 && p.h < .8 &&
    within(p, -205, -202, 3, 4.2, south))
  expect(canopy).toBeTruthy()
})

test('a planting bed follows the south wall and bollards line the path', () => {
  const before = prims.length
  streetGardens({ ...record, tread() {}, steps: { flight() {} } }, grid.elevation)
  const site = prims.splice(before)
  // streetGardens draws the whole Wilson frontage. Keep what stands by Broad.
  const bed = site.filter((p) => p.c === '#e59a2f' && p.z > south && p.z < -208.2 && p.x < -179)
  expect(Math.min(...bed.map((p) => p.x))).toBeLessThan(-215)
  expect(Math.max(...bed.map((p) => p.x))).toBeGreaterThan(-181)
  // The glass entrance and the mapped steps to the green door stay clear.
  expect(bed.some((p) => p.x > -193.3 && p.x < -189.3)).toBe(false)
  expect(bed.some((p) => p.x > -205.9 && p.x < -203.1)).toBe(false)
  // Both triangles of every strap leaf have some area.
  const area = (a, b, c) => {
    const [u, v] = [b, c].map((q) => q.map((n, i) => n - a[i]))
    return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
  }
  const leaves = site.filter((p) => p.c === '#4b6b34' || p.c === '#5d7f3a')
  expect(leaves.length).toBeGreaterThan(200)
  for (const { pts: [a, b, c, d] } of leaves) {
    expect(area(a, b, c)).toBeGreaterThan(1e-4)
    expect(area(a, c, d)).toBeGreaterThan(1e-4)
  }
  const bollards = site.filter((p) => p.kind === 'cyl' && p.c === '#d5c3a3' && p.x > -169 && p.x < -166.5)
  expect(bollards).toHaveLength(6)
  expect(Math.min(...bollards.map((p) => p.z))).toBeLessThan(-195)
  expect(Math.max(...bollards.map((p) => p.z))).toBeGreaterThan(-173)
})

test('the western blocks and the green door meet the ground where it falls away', () => {
  const level = (x, z) => grid.elevation(x, z) - o.base
  const blocks = prims.filter((p) => p.kind === 'box' && reflects(p.c) === 20 && p.x < -197 && p.h > 4 && p.z > -224)
  expect(blocks.length).toBeGreaterThan(3)
  for (const p of blocks)
    for (const x of [p.x - p.w / 2, p.x, p.x + p.w / 2])
      expect(p.y - p.h / 2).toBeLessThan(level(x, p.z + p.d / 2 + .05))
  const door = prims.find((p) => p.c === '#7f9e88')
  expect(door.y - door.h / 2).toBeCloseTo(level(door.x, south + .3), 1)
})

test('the metal cladding of the north wing returns along the north face', () => {
  const north = (p) => Math.abs(p.z + 250.07) < .4 && p.x < -210
  expect(prims.some((p) => p.c === '#a7b3b7' && p.h > 15 && north(p))).toBe(true)
  expect(glass().filter(north)).toHaveLength(0)
})

// Level flight as main.js runs it: move, then climb over whatever is below.
function fly([x, z], [X, Z], eye) {
  const at = buildingIndex([o]),
    ground = grid.elevation,
    player = { x, z },
    length = Math.hypot(X - x, Z - z)
  let alt = o.base + eye - ground(x, z), jump = 0
  const blocked = (u, v) => flightBlocked(at, () => false, ground, u, v, ground(u, v) + alt)
  for (let s = 0; s < length; s += 0.37) {
    move(player, ((X - x) / length) * 0.37, ((Z - z) / length) * 0.37, blocked)
    const under = at(player.x, player.z)
    if (!under) continue
    const g = ground(player.x, player.z)
    const next = Math.max(alt, roofAt(under, player.x, player.z, g + alt) - g + 2)
    jump = Math.max(jump, next - alt)
    alt = next
  }
  return { ...player, jump, eye: ground(player.x, player.z) + alt - o.base }
}

test('flying low into the stepped blocks never snaps the camera upward', () => {
  // Heights are above the eastern datum. Each start clears the block ahead.
  for (const eye of [8, 9.5, 12, 14]) {
    const annex = fly([-213, -200], [-213, -225], eye)
    expect(annex.jump, `annex ${eye}`).toBeLessThan(0.7)
  }
  for (const eye of [11.6, 13, 15, 17.5]) {
    const block = fly([-204, -200], [-204, -226], eye)
    expect(block.jump, `two-storey ${eye}`).toBeLessThan(1.2)
    // The three-storey block behind is a wall until flight is above its roof.
    if (eye < 16) expect(block.z, `wall ${eye}`).toBeGreaterThan(-217.2)
    else expect(block.z, `over ${eye}`).toBeLessThan(-221)
  }
  // From well above the western blocks, crossing them never lifts the camera
  // to the eastern parapet.
  for (const eye of [19, 20]) {
    const high = fly([-204, -200], [-204, -216], eye)
    expect(high.z).toBeLessThan(-215)
    expect(high.jump, `high ${eye}`).toBe(0)
  }
})

test('the western notches collide as they are drawn', () => {
  const at = buildingIndex([o])
  // No geometry stands between the annex and the north wing.
  for (const h of [1, 4, 6.5]) expect(at(-212, -220.3, o.base + h), `slot ${h}`).toBeFalsy()
  expect(at(-212, -220.3)).toBeFalsy()
  expect(at(-212, -219.3, o.base + 2)).toBe(o)
  expect(at(-212, -224, o.base + 2)).toBe(o)
  expect(obstruction(at, () => false, grid.elevation, -212, -221.4)).toBeFalsy()
  // The three-storey block fills a notch in the mapped outline.
  for (const h of [1, 14]) expect(at(-205, -221.5, o.base + h), `notch ${h}`).toBe(o)
  expect(at(-205, -221.5, o.base + 17)).toBeFalsy()
  expect(obstruction(at, () => false, grid.elevation, -205, -221.5)).toBeTruthy()
  // Roof equipment is fitted without a height. The notch must not attract more.
  expect(at(-205, -221.5)).toBeFalsy()
  // The exhaust stack stands above the roof that flight now climbs to.
  expect(at(-207.6, -221.5, o.base + 17.8)).toBe(o)
  expect(at(-207.6, -221.5, o.base + 19)).toBeFalsy()
})

test('flight stops at the upper volume standing proud of the entrance', () => {
  const at = buildingIndex([o])
  for (const x of [-197, -194, -191.2])
    for (const h of [9.8, 12, 13.8]) expect(at(x, -210.4, o.base + h), `${x} ${h}`).toBe(o)
  // Clear of it in front, above and below, and on the ground.
  expect(at(-194, -209.6, o.base + 12)).toBeFalsy()
  expect(at(-194, -210.4, o.base + 14.7)).toBeFalsy()
  expect(at(-194, -210.4, o.base + 3)).toBeFalsy()
  expect(at(-194, -210.4)).toBeFalsy()
  expect(fly([-194, -205], [-194, -212], 12).z).toBeGreaterThan(-210)
})
