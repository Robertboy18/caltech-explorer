import { expect, test } from 'vitest'
import { wilson } from '../src/world/athletics/athletics'
import { crossingPaint } from '../src/materials/surfacePixels'
import { soil } from '../src/materials/detail'
import { california, northWilson, roadMarkShader, wilsonStops } from '../src/world/grounds/roadMarkings'
import campus from '../public/data/campus.json'

// The four legs, as [west, north, east, south] and the way one walks them.
const legs = {
  north: [-251, 183, -240, 189, 'x'],
  south: [-253, 208, -237, 211.6, 'x'],
  west: [-258, 191, -254, 205, 'z'],
  east: [-235, 191, -231, 205, 'z'],
}
const white = '#f8f4df'
// The map draws the crossing; on the terrain the shader does, at full sharpness.
const map = (c) => wilson(c, true)

// Each filled rectangle as its bounds on the map.
function painted(paint) {
  const rects = [], stack = []
  let m = [1, 0, 0, 1, 0, 0]
  const c = {
    fillStyle: '#000000',
    save() { stack.push([m, c.fillStyle]) },
    restore() { [m, c.fillStyle] = stack.pop() },
    translate(x, z) {
      const [a, b, d, e, f, g] = m
      m = [a, b, d, e, f + a * x + d * z, g + b * x + e * z]
    },
    rotate(turn) {
      const [a, b, d, e, f, g] = m, u = Math.cos(turn), v = Math.sin(turn)
      m = [a * u + d * v, b * u + e * v, d * u - a * v, e * u - b * v, f, g]
    },
    fillRect(x, z, w, h) {
      const [a, b, d, e, f, g] = m
      const corners = [[x, z], [x + w, z], [x + w, z + h], [x, z + h]]
        .map(([p, q]) => [a * p + d * q + f, b * p + e * q + g])
      const xs = corners.map(p => p[0]), zs = corners.map(p => p[1])
      rects.push({
        fill: c.fillStyle,
        x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
      })
    },
  }
  paint(c)
  return rects
}
const within = (r, [x0, z0, x1, z1]) =>
  r.x0 > x0 - .01 && r.x1 < x1 + .01 && r.z0 > z0 - .01 && r.z1 < z1 + .01
const atCrossing = () => painted(map).filter(r => within(r, [-258.1, 182.9, -230.9, 211.7]))

test('every mark inside the Wilson crossing is yellow and belongs to a leg', () => {
  const marks = atCrossing()
  for (const { fill } of marks) {
    const [r, g, b] = fill.match(/[\da-f]{2}/gi).map(s => parseInt(s, 16))
    expect(r).toBeGreaterThan(200)
    expect(r).toBeGreaterThan(g)
    expect(g).toBeGreaterThan(1.5 * b)
  }
  const claimed = Object.values(legs).flatMap(leg => marks.filter(r => within(r, leg)))
  expect(claimed).toHaveLength(marks.length)
})

test.each(Object.entries(legs))('the %s leg is a ladder with two edge lines', (_, leg) => {
  const [x0, z0, x1, z1, walk] = leg
  const length = walk === 'x' ? x1 - x0 : z1 - z0
  const depth = walk === 'x' ? z1 - z0 : x1 - x0
  const marks = atCrossing().filter(r => within(r, leg)).map(r => walk === 'x'
    ? { a: r.x0 - x0, long: r.x1 - r.x0, c: r.z0 - z0, wide: r.z1 - r.z0 }
    : { a: r.z0 - z0, long: r.z1 - r.z0, c: r.x0 - x0, wide: r.x1 - r.x0 })
  const edges = marks.filter(m => m.long > .9 * length)
  expect(edges).toHaveLength(2)
  for (const edge of edges) expect(edge.wide).toBeCloseTo(.3, 6)
  expect(Math.min(...edges.map(m => m.c))).toBeCloseTo(0, 6)
  expect(Math.max(...edges.map(m => m.c + m.wide))).toBeCloseTo(depth, 6)
  const rungs = marks.filter(m => m.long < .6)
  expect(rungs.length + edges.length).toBe(marks.length)
  expect(rungs.length).toBeGreaterThanOrEqual(Math.floor(length / 1.6))
  for (const rung of rungs) expect(rung.wide).toBeGreaterThan(depth - .7)
})

test('a white stop bar waits short of each leg, over the approaching half only', () => {
  const bars = painted(map).filter(r => r.fill === white)
  for (const stop of wilsonStops) {
    expect(bars.some(r => within(r, stop) && r.x1 - r.x0 > stop[2] - stop[0] - .01 &&
      r.z1 - r.z0 > stop[3] - stop[1] - .01)).toBe(true)
    for (const [x0, z0, x1, z1] of Object.values(legs))
      expect(stop[2] < x0 || stop[0] > x1 || stop[3] < z0 || stop[1] > z1).toBe(true)
  }
  const [west, east, north, south] = wilsonStops
  expect(west[1]).toBeGreaterThan(196) // eastbound: south of the turn lane's north line
  expect(east[3]).toBeLessThan(199.5) // westbound
  expect(north[2]).toBeLessThanOrEqual(-246.4) // southbound: Wilson's west half
  expect(south[0]).toBeGreaterThanOrEqual(-245.8) // northbound
})

// Linear interpolation of a column along the first.
function at(table, t, column = 1) {
  let i = 1
  while (i < table.length - 1 && table[i][0] < t) i++
  const a = table[i - 1], b = table[i]
  const share = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])))
  return a[column] + share * (b[column] - a[column])
}

function* linePoints() {
  for (const [from, to] of california.runs)
    for (let x = from; x <= to; x += .2)
      for (const [offset] of california.strokes)
        for (const side of [-1, 1]) yield ['California', x, at(california.axis, x) + side * offset]
  for (const [side, runs, column, toward] of
    [['west', northWilson.west, 1, 1], ['east', northWilson.east, 2, -1]])
    for (const [from, to] of runs)
      for (let z = from; z <= to; z += .2)
        yield ['Wilson ' + side, at(northWilson.curbs, z, column) + toward * northWilson.inset, z]
}

const roads = campus.surfaces.filter(([kind]) => kind === 'Road').map(([, ...rings]) => rings)
function asphalt(x, z) {
  return roads.some(rings => {
    let inside = false
    for (const ring of rings) {
      let [a, b] = ring.at(-1)
      for (const [u, v] of ring) {
        if (v > z !== b > z && x < (a - u) * (z - v) / (b - v) + u) inside = !inside
        a = u
        b = v
      }
    }
    return inside
  })
}

test('every lane line lies on surveyed asphalt', () => {
  let points = 0
  for (const [road, x, z] of linePoints()) {
    if (!asphalt(x, z)) throw Error(`${road} line leaves the road at ${x.toFixed(1)},${z.toFixed(1)}`)
    points++
  }
  expect(points).toBeGreaterThan(20000)
})

test('lane lines stop short of every painted crossing', () => {
  const crossings = [
    ...painted(c => crossingPaint(c, false)),
    ...painted(map).filter(r => within(r, [-260, 181, -229, 213.1])),
  ]
  for (const [road, x, z] of linePoints()) {
    const hit = crossings.find(r => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1)
    if (hit) throw Error(`${road} line runs over a crossing at ${x.toFixed(1)},${z.toFixed(1)}`)
  }
})

test('the California axis follows the middle of the surveyed road', () => {
  for (const x of [-340, -262, -200, -100, 0, 100, 200, 300]) {
    let north = 180, south = 215
    while (!asphalt(x, north)) north += .05
    while (!asphalt(x, south)) south -= .05
    expect(Math.abs((north + south) / 2 - at(california.axis, x))).toBeLessThan(.3)
  }
})

test('California has a centre turn lane in yellow; north Wilson has only white parking lines', () => {
  const yellow = california.strokes.filter(([, , colour]) => colour === 'yellow')
  expect(yellow).toHaveLength(2)
  for (const [offset] of yellow) expect(offset).toBeLessThan(2)
  expect(california.strokes.filter(([offset, , colour]) => colour === 'white' && offset > 4)).toHaveLength(1)
  // Footage north of California shows no centre line.
  const wilsonBranch = roadMarkShader.split('}else if')[1].split('\n  }')[0]
  expect(wilsonBranch).toContain('paint.y')
  expect(wilsonBranch).not.toContain('paint.x')
})

test('the terrain paints the markings on the road surface', () => {
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <map_fragment>' }
  soil(null, null, null, {}, {}).onBeforeCompile(shader)
  const code = shader.fragmentShader
  expect(code).toContain(roadMarkShader)
  const road = code.slice(code.indexOf('if(verge<=0.){'), code.indexOf('}else if(verge<.62){'))
  expect(road).toContain('roadMarks(campus,roadSpan)')
  for (const [x, z] of [...california.axis, ...northWilson.curbs.map(([z, west]) => [west, z])])
    for (const n of [x, z]) expect(roadMarkShader).toContain(n.toFixed(2))
})

test('the ground decal leaves the crossing to the sharper terrain paint', () => {
  const decal = painted(c => wilson(c))
  expect(decal.filter(r => within(r, [-260, 181, -229, 212.9]))).toHaveLength(0)
  // Its lane lines south of California are still there.
  expect(decal.length).toBeGreaterThan(0)
  for (const [x0, z0, x1, z1, walk] of Object.values(legs)) {
    const along = walk === 'x' ? [x0, z0, x1 - x0, z1 - z0] : [x0, z0, z1 - z0, x1 - x0]
    const [x, z, length, depth] = along.map(n => n.toFixed(2))
    expect(roadMarkShader).toContain(walk === 'x'
      ? `markLadder(vec2(p.x-(${x}),p.y-(${z})),aa,vec2((${length}),(${depth}))`
      : `markLadder(vec2(p.y-(${z}),p.x-(${x})),aa.yx,vec2((${length}),(${depth}))`)
  }
  for (const stop of wilsonStops)
    for (const n of stop) expect(roadMarkShader).toContain(`(${n.toFixed(2)})`)
})

// The terrain only paints where the road mask has asphalt.
test('each crossing leg lies on surveyed asphalt', () => {
  for (const [x0, z0, x1, z1] of Object.values(legs)) {
    let points = 0, on = 0
    for (let x = x0 + .25; x < x1; x += .25)
      for (let z = z0 + .25; z < z1; z += .25) {
        points++
        if (asphalt(x, z)) on++
      }
    expect(on / points).toBeGreaterThan(.97)
  }
})
