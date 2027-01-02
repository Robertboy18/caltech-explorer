import { beforeAll, expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { steppedLabs, streetFace, streetGardens } from '../src/world/wilson/wilsonLabs'
import { isWindow, reflects } from '../src/materials/glazing'
import { buildingIndex, inside, move, roofAt } from '../src/gameplay/geo'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { broadStairs } from '../src/world/broad/broadStairs'
import { equipment } from '../src/world/kit/roofs'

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
  const { ink } = await import('../src/world/broad/broadLettering')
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
      const parts = prims.filter((p) => p.kind === 'box' && p.w <= .6 && Math.abs(p.x - x) < .2 &&
        p.y > high - 1 && p.y < high + 1 && Math.abs(p.z - south) < .8)
      expect(parts.length, 'light at ' + x).toBeGreaterThanOrEqual(2)
      for (const p of parts) {
        expect(p.y - p.h / 2).toBeGreaterThanOrEqual(high - 1e-6)
        expect(p.z + p.d / 2).toBeLessThanOrEqual(coping.z + coping.d / 2)
      }
      // A head large enough to read from the lawn, lifted clear of the coping.
      const head = parts.find((p) => p.w >= .45)
      expect(head.h, 'head at ' + x).toBeGreaterThanOrEqual(.2)
      expect(topOf(head) - high).toBeGreaterThan(.38)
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
  const { limestone, tan } = await import('../src/world/broad/broadCenter')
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
  expect(at(-203, -221.5, o.base + 17)).toBeFalsy()
  expect(obstruction(at, () => false, grid.elevation, -205, -221.5)).toBeTruthy()
  // Roof equipment is fitted without a height. The notch must not attract more.
  expect(at(-205, -221.5)).toBeFalsy()
  // The exhaust stack stands above the roof that flight now climbs to.
  expect(at(-205, -221.5, o.base + 17.8)).toBe(o)
  expect(at(-205, -221.5, o.base + 19)).toBeFalsy()
  expect(at(-207.6, -221.5, o.base + 17.8)).toBeFalsy()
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

const steel = '#b3b6b5', metal = '#a7b3b7'
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const bottomOf = (p) => p.y - p.h / 2

test('the north wing rail stands on its coping and stays low', () => {
  const top = o.h + .32 - 1
  const rail = prims.filter((p) => p.kind === 'box' && p.c === steel && p.y > o.h - 1 && p.x < -209)
  const posts = rail.filter((p) => p.w === .05), bars = rail.filter((p) => p.w > 2)
  expect(posts.length).toBeGreaterThan(20)
  expect(bars.length).toBeGreaterThanOrEqual(3)
  for (const p of posts) expect(bottomOf(p)).toBeCloseTo(top, 3)
  for (const p of bars) {
    expect(topOf(p) - top).toBeGreaterThan(.4)
    expect(topOf(p) - top).toBeLessThan(.6)
    // The posts reach the bar.
    expect(Math.max(...posts.map(topOf))).toBeGreaterThanOrEqual(bottomOf(p) - 1e-6)
  }
})

test('the exhaust stack stands well in from the stone edge with a short vent beside it', () => {
  const flues = prims.filter((p) => p.kind === 'cyl' && p.y > 14 && p.x < -197)
  const [vent, stack] = [...flues].sort((a, b) => a.h - b.h)
  expect(flues).toHaveLength(2)
  expect(stack.x).toBeCloseTo(-205, 1)
  expect(stack.x - vent.x).toBeGreaterThan(1.2)
  expect(stack.x - vent.x).toBeLessThan(2)
  expect(vent.h).toBeLessThan(.6)
  expect(bottomOf(vent)).toBeCloseTo(15.72, 2)
})

test('the lowest balcony has glass panels under a single top rail', () => {
  const before = prims.length, panes = []
  const glazing = { box(x, y, z, w, h, d, c, ry = 0) { panes.push({ x, y: y - o.base, z, w, h, d, c, ry }) } }
  broadStairs(record, glazing, o.stairBase, o.h / 3)
  prims.splice(before)
  const posts = prims.filter((p) => p.c === '#c3cacb' && p.w === .05 && Math.abs(p.h - .97) < .02 &&
    Math.abs(p.y - 5.34) < .05).sort((a, b) => a.x - b.x)
  expect(posts).toHaveLength(4)
  const balcony = panes.filter((p) => p.y > 4.8 && p.y < 5.9 && p.x > -194 && p.x < -190)
  const front = balcony.filter((p) => p.d < .05).sort((a, b) => a.x - b.x)
  expect(front).toHaveLength(3)
  front.forEach((pane, i) => {
    expect(pane.x).toBeCloseTo((posts[i].x + posts[i + 1].x) / 2, 2)
    expect(pane.z).toBeCloseTo((posts[i].z + posts[i + 1].z) / 2, 2)
  })
  const side = balcony.filter((p) => p.w < .05)
  expect(side).toHaveLength(1)
  expect(side[0].x).toBeCloseTo(posts[0].x, 1)
  expect(side[0].d).toBeGreaterThan(1.7)
  for (const p of balcony) {
    expect(p.h).toBeGreaterThan(.8)
    expect(bottomOf(p)).toBeGreaterThanOrEqual(4.855 - 1e-6)
    expect(topOf(p)).toBeLessThanOrEqual(5.82)
  }
  // No lower bar crosses the glass.
  expect(prims.filter((p) => p.c === '#c3cacb' && p.w > 2 && p.h < .1 && Math.abs(p.y - 5.02) < .05)).toHaveLength(0)
})

test('a thin blade and its louvres stand just clear of the upper volume', () => {
  const volume = prims.find((p) => p.kind === 'box' && p.c === metal && p.w > 6 && Math.abs(p.h - 4.7) < .01)
  const blade = prims.find((p) => p.kind === 'box' && p.c === metal && Math.abs(p.h - 3.75) < .01)
  expect(blade.w).toBeLessThanOrEqual(.4)
  const gap = volume.x - volume.w / 2 - (blade.x + blade.w / 2)
  expect(gap).toBeGreaterThan(.25)
  expect(gap).toBeLessThan(.45)
  // The louvres run back from the blade, so they do not read as ladder rungs.
  const louvres = prims.filter((p) => p.c === '#8f999c' && p.kind === 'box' && p.y > 9.7 && p.y < 13.4 &&
    Math.abs(p.x - blade.x) < .2)
  expect(louvres.length).toBeGreaterThanOrEqual(6)
  for (const p of louvres) {
    expect(p.w).toBeLessThanOrEqual(blade.w)
    expect(p.d).toBeGreaterThan(1.5)
    expect(p.z + p.d / 2).toBeLessThanOrEqual(blade.z + .01)
  }
})

test('the reveals on the wing south end are faint', () => {
  expect(prims.filter((p) => p.c === '#59656a')).toHaveLength(0)
  const reveals = prims.filter((p) => p.c === '#8a969b')
  expect(reveals).toHaveLength(2)
  for (const p of reveals) expect(p.h).toBeCloseTo(.07, 3)
})

test('the eastern windows show tan blinds below and a few half drawn above', () => {
  const panes = glass().filter((p) => within(p, -190.9, -166.9, -1, 15.4, south))
  const over = (color) => prims.filter((p) => p.c === color).map((blind) => {
    const pane = panes.find((p) => Math.abs(p.x - blind.x) < .1 && Math.abs(topOf(p) - topOf(blind)) < .01)
    expect(blind.z + blind.d / 2).toBeGreaterThan(pane.z + pane.d / 2)
    return { blind, pane }
  })
  // Tan blinds drawn almost to the sill in all three ground-floor windows.
  const tan = over('#8a7552')
  expect(tan).toHaveLength(3)
  for (const { blind, pane } of tan) {
    expect(pane.y).toBeLessThan(4)
    expect(blind.h).toBeGreaterThan(pane.h * .8)
    expect(blind.h).toBeLessThan(pane.h)
  }
  const pale = over('#bcb8a9')
  expect(pale.length).toBeGreaterThanOrEqual(2)
  expect(pale.length).toBeLessThan(6)
  for (const { blind, pane } of pale) {
    expect(pane.y).toBeGreaterThan(4)
    expect(blind.h).toBeLessThan(pane.h * .7)
  }
})

test('the dedication letters stand apart from one another', async () => {
  const { ink } = await import('../src/world/broad/broadLettering')
  const strokes = prims.filter((p) => p.c === ink && p.y < 4)
  for (const [low, high, count] of [[2.05, 2.5, 17], [1.6, 2.05, 30]]) {
    const spans = strokes.filter((p) => p.y > low && p.y < high)
      .map((p) => [p.x - p.w / 2, p.x + p.w / 2]).sort((a, b) => a[0] - b[0])
    const letters = []
    for (const [from, to] of spans) {
      const last = letters.at(-1)
      if (last && from <= last[1] + 1e-4) letters[letters.length - 1] = [last[0], Math.max(last[1], to)]
      else letters.push([from, to])
    }
    expect(letters).toHaveLength(count)
    // At least a heavy stroke of bare stone between neighbours.
    for (let i = 1; i < letters.length; i++)
      expect(letters[i][0] - letters[i - 1][1]).toBeGreaterThanOrEqual(.02)
  }
})

// The 2011, 2017 and walking tour photos put the lab wing's parapet about a
// metre under the three-storey stone block's.
test('the north wing stands a metre below the stone block', () => {
  const top = o.h + .32 - 1
  const wing = prims.filter((p) => p.x < -209.8 && p.z < -222.9 && p.z > -250.4)
  const copes = wing.filter((p) => p.c === '#cfc8b8')
  expect(copes).toHaveLength(5) // west, south end and the three faces of the north setback
  for (const p of copes) expect(topOf(p)).toBeCloseTo(top, 3)
  // Nothing but the rail shows above the parapet.
  for (const p of wing.filter((p) => p.c !== steel)) expect(topOf(p), p.c).toBeLessThanOrEqual(top + 1e-6)
})

test('the lowered wing roof is closed against the taller stone', async () => {
  const { limestone, broadRoofEdge } = await import('../src/world/broad/broadCenter')
  const roofs = prims.filter((p) => p.kind === 'quad' && p.c === '#b3b2ac' && p.h < .01 && p.x < -210)
  expect(roofs).toHaveLength(2)
  const [roof, strip] = roofs.sort((a,b)=>b.w-a.w)
  expect(strip.y).toBeCloseTo(o.h-1,3)
  expect(strip.x-strip.w/2).toBeCloseTo(-212.45,2)
  expect(strip.x+strip.w/2).toBeCloseTo(-209.71,2)
  expect(strip.z-strip.d/2).toBeCloseTo(-250.07,1)
  expect(strip.z+strip.d/2).toBeCloseTo(roof.z-roof.d/2,4)
  expect(roof.y).toBeCloseTo(o.h - 1, 3)
  expect(roof.x - roof.w / 2).toBeCloseTo(-217.15, 1)
  expect(roof.x + roof.w / 2).toBeCloseTo(-209.71, 2)
  expect(roof.z - roof.d / 2).toBeCloseTo(-247.4, 2)
  expect(roof.z + roof.d / 2).toBeCloseTo(-223.14, 1)
  // The main roof stops at the step, so the two never overlap.
  const main = broadRoofEdge([...o.p.slice(0, 18), ...o.p.slice(26)])
  expect(inside(main, -213, -235)).toBe(false)
  expect(inside(main, -205, -235)).toBe(true)
  // A stone face fills the step, under a coping at the main parapet's height.
  const step = prims.find((p) => p.kind === 'box' && p.c === limestone && Math.abs(p.x + 209.57) < .2 && p.d > 25)
  expect(step.y - step.h / 2).toBeLessThan(o.h - 1)
  expect(topOf(step)).toBeGreaterThanOrEqual(o.h)
  expect(step.z - step.d / 2).toBeLessThan(-249.9)
  expect(step.z + step.d / 2).toBeCloseTo(-223.15, 1)
  const cope = copings().find((p) => Math.abs(p.x + 209.71) < .01 && p.d > 25)
  expect(topOf(cope)).toBeCloseTo(o.h + .32, 3)
  expect(cope.z - cope.d / 2).toBeLessThan(-249.7)
  expect(cope.z + cope.d / 2).toBeGreaterThanOrEqual(-223.25)
})

test('flight and collision follow the lowered wing', () => {
  const at = buildingIndex([o])
  expect(at(-216, -248, o.base+o.h-1)).toBeFalsy()
  for (const [x, z] of [[-216, -246], [-211,-248], [-213, -235], [-210, -224]]) {
    expect(roofAt(o, x, z, o.base + 20)).toBeCloseTo(o.base + o.h - .68, 3)
    expect(at(x, z, o.base + o.h - 1)).toBe(o)
    expect(at(x, z, o.base + o.h)).toBeFalsy()
  }
  expect(roofAt(o, -205, -235, o.base + 20)).toBeCloseTo(o.base + o.h + .32, 3)
})

test('flight, rain and collision meet the main roof at its drawn parapet', () => {
  const at = buildingIndex([o])
  // The highest coping drawn along the eastern stone front.
  const parapet = Math.max(...copings()
    .filter((p) => p.x > -190 && Math.abs(p.z - south) < .6).map(topOf))
  expect(parapet).toBeCloseTo(o.h + .32, 3)
  for (const [x, z] of [[-205, -235], [-180, -232], [-170, -215], [-175, -236]]) {
    expect(roofAt(o, x, z, o.base + 30) - o.base, `${x} ${z}`).toBeCloseTo(parapet, 3)
    expect(at.shelter(x, z, o.base) - o.base).toBeCloseTo(parapet, 3)
    expect(at(x, z, o.base + parapet + .4)).toBe(o)
    expect(at(x, z, o.base + parapet + .5)).toBeFalsy()
  }
})

test('flight, the chase view and rain clear the rooftop plant', () => {
  const start = prims.length
  equipment(record, o)
  const plant = prims.splice(start)
  const at = buildingIndex([o])
  // The units stand well above the parapet.
  expect(Math.max(...plant.map(topOf))).toBeGreaterThan(o.h + 1.5)
  const inside = plant.filter((p) => !at(p.x, p.z, o.base + topOf(p)))
  expect(inside.map((p) => [p.x, p.z, +topOf(p).toFixed(2)])).toEqual([])
  for (const p of plant)
    expect(at.shelter(p.x, p.z, o.base) - o.base).toBeGreaterThanOrEqual(topOf(p))
})

test('three banks of stair glass turn behind the raised landing without glazing the front strip', () => {
  const banks = glass().filter(
    (p) => p.x < -214 && p.x > -217 && Math.abs(p.z + 247.5) < 0.07 && p.w > 2,
  )
  expect(banks).toHaveLength(3)
  for (const [j, y] of [7.2, 9.6, 14.5].entries())
    expect(banks[j].y - banks[j].h / 2 + o.base).toBeCloseTo(y, 1)
  expect(glass().filter((p) => p.x < -217.2 && p.z < -244.5 && p.d > 2)).toHaveLength(3)
  const panes = glass().filter((p) => p.x < -217.2 && p.z > -244 && p.z < -224 && p.d > 1)
  expect(panes).toHaveLength(18)
  for (let k = 0; k < 6; k++) {
    const row = panes.filter((p) => Math.abs(p.z - (-240.39 + k * 3.05)) < 0.09)
    expect(row).toHaveLength(3)
    expect(Math.min(...row.map((p) => p.y - p.h / 2)) + o.base).toBeCloseTo(5.75, 1)
  }
})

test('silver courses wrap around the northeast stair without extra slot windows', () => {
  const edge = (p) => p.x > -171.8 && p.x < -166.98 && p.z < -247.25
  const lights = glass().filter(edge)
  expect(lights).toHaveLength(3)
  for (const [i, low] of [7.2, 9.6, 14.5].entries()) {
    expect(lights[i].x).toBeCloseTo(-168.24, 1)
    expect(lights[i].w).toBeCloseTo(2, 1)
    expect(bottomOf(lights[i]) + o.base).toBeCloseTo(low, 2)
  }
  for (const y of [9.42, 14.29, 19.17]) {
    const strips = prims.filter(
      (p) =>
        p.c === '#8f999c' && p.x > -171.7 && p.z <= -247.21 && Math.abs(p.y + o.base - y) < 0.02,
    )
    expect(strips.some((p) => p.w > 4.5)).toBe(true)
    expect(strips.some((p) => p.d > 2.77)).toBe(true)
  }
})

test('the two rail bars and the pier at the inside corner actually meet', () => {
  const bars = prims.filter(
    (p) => p.kind === 'box' && p.c === steel && p.y > o.h && p.x > -173 && p.z < -246.5,
  )
  const corner = bars.filter((p) => {
    const c = Math.abs(Math.cos(p.ry)),
      s = Math.abs(Math.sin(p.ry))
    return (
      Math.abs(p.x + 171.57) < (p.w * c + p.d * s) / 2 + 0.04 &&
      Math.abs(p.z + 247.2) < (p.d * c + p.w * s) / 2 + 0.04
    )
  })
  expect(corner).toHaveLength(3)
  expect(corner.filter((p) => p.w < 0.06 && p.d < 0.06)).toHaveLength(1)
})
