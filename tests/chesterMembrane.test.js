import * as T from 'three'
import { describe, expect, test, vi } from 'vitest'
import { chester } from '../src/world/north/chester'

// Hedges sit on the ground and are not part of these roofs.
vi.mock('../src/world/grounds/walkDetails', () => ({ hedge() {} }))

const tile = '#ae553c',
  deck = '#e9e5da',
  flashing = '#cbc6b9',
  seam = '#8d8980',
  glass = '#344454',
  trim = '#fff7e8'

// Local d runs out through the front wall and u along it. The grounds are
// round test values that leave each rim below its estimated deck.
const roofs = {
  '010': {
    x: 56.6, z: -421.12, a: 0, ground: 5.4, H: 5.25, D: 31, W: 33.24,
    outer: [-31.84, 0.84, 17.46], inner: [-27.4, -3.6, 13.1],
    crest: 13.3, low: 12.25, windows: 28, treads: 6,
  },
  '015': {
    x: 57, z: -385.47, a: 0.039, ground: 5.1, H: 7.72, D: 46.94, W: 13.6,
    outer: [-47.78, 0.84, 7.64], inner: [-45, -1.95, 4.95],
    crest: 14.6, low: 13.6, windows: 65, treads: 7,
  },
}
const codes = Object.keys(roofs)

function draw(code, ground = roofs[code].ground) {
  const boxes = [],
    quads = [],
    treads = []
  chester(
    {
      box: (...a) => boxes.push(a),
      quad: (...a) => quads.push(a),
      tread: (...a) => treads.push(a),
    },
    { code },
    () => ground,
  )
  return { boxes, quads, treads }
}

const place = ({ x, z, a }, d, u) => [
  x + d * Math.cos(a) + u * Math.sin(a),
  z - d * Math.sin(a) + u * Math.cos(a),
]

// Single-sided materials make a reversed face invisible to these rays.
function render({ boxes, quads }) {
  const meshes = quads.map(([a, b, c, d, color]) => {
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3),
    )
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial())
    mesh.name = color
    return mesh
  })
  for (const [x, y, z, w, h, d, color, ry = 0, rz = 0, rx = 0] of boxes) {
    const mesh = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial())
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.rotation.set(rx, ry, rz, 'YXZ')
    mesh.name = color
    mesh.updateMatrixWorld()
    meshes.push(mesh)
  }
  return (from, to) => {
    const ray = new T.Raycaster(
      new T.Vector3(...from),
      new T.Vector3(...to).normalize(),
    )
    const hit = ray.intersectObjects(meshes, false)[0]
    return hit && { color: hit.object.name, point: hit.point }
  }
}

function above(code, ground) {
  const shoot = render(draw(code, ground))
  return (d, u) => {
    const [x, z] = place(roofs[code], d, u)
    const hit = shoot([x, 90, z], [0, -1, 0])
    return hit && { color: hit.color, y: hit.point.y }
  }
}

function normal([a, b, c]) {
  const p = [a, b, c].map((v) => new T.Vector3(...v))
  return p[1].sub(p[0]).cross(p[2].sub(p[0])).normalize()
}

describe.each(codes)('Building %s roof', (code) => {
  const roof = roofs[code]
  const { outer, inner, crest, low, ground, H } = roof
  const rim = ground + H

  test('tile climbs from the eave to the crest on all four sides', () => {
    const at = above(code)
    const middle = (i) => (outer[i] + inner[i]) / 2
    for (const [d, u] of [
      [middle(0), 1],
      [middle(1), 1],
      [-12, middle(2)],
      [-12, -middle(2)],
    ]) {
      const hit = at(d, u)
      expect(hit.color).toBe(tile)
      expect(hit.y).toBeCloseTo((rim + crest) / 2, 3)
    }
    const heights = draw(code)
      .quads.filter((q) => q[4] === tile)
      .flatMap((q) => q.slice(0, 4).map((p) => p[1]))
    expect(Math.min(...heights)).toBeCloseTo(rim, 6)
    expect(Math.max(...heights)).toBeCloseTo(crest, 6)
  })

  test('only the new roof shows from above, right out to the eave', () => {
    const at = above(code)
    const [d0, d1, U] = outer
    for (let i = 0; i <= 24; i++)
      // An odd count keeps rays off the deck's central triangle edge.
      for (let j = 0; j <= 15; j++) {
        const d = d0 + 0.015 + ((d1 - d0 - 0.03) * i) / 24,
          u = -U + 0.015 + ((2 * U - 0.03) * j) / 15
        expect([tile, deck, seam], `${d}, ${u}`).toContain(at(d, u)?.color)
      }
  })

  test('a dark seam follows the foot of the inner wall', () => {
    const at = above(code)
    const [d0, d1, U] = inner
    for (const [inset, color] of [
      [0.1, seam],
      [0.5, deck],
    ])
      for (const [d, u] of [
        [d0 + inset, 2],
        [d1 - inset, 2],
        [-12, U - inset],
        [-12, inset - U],
      ])
        expect(at(d, u).color).toBe(color)
  })

  test('flashing faces the deck below every side of the crest', () => {
    const shoot = render(draw(code))
    const [d0, d1, U] = inner
    const from = place(roof, -12, 2)
    for (const [d, u] of [
      [d0, 2],
      [d1, 2],
      [-12, U],
      [-12, -U],
    ]) {
      const to = place(roof, d, u)
      const hit = shoot(
        [from[0], crest - 0.05, from[1]],
        [to[0] - from[0], 0, to[1] - from[1]],
      )
      expect(hit.color).toBe(flashing)
      expect(hit.point.x).toBeCloseTo(to[0], 3)
      expect(hit.point.z).toBeCloseTo(to[1], 3)
    }
  })

  test('tile and deck normals point up and flashing stands vertical', () => {
    const { quads } = draw(code)
    const roofing = quads.filter((q) => [tile, deck, seam].includes(q[4]))
    const walls = quads.filter((q) => q[4] === flashing)
    expect(roofing.length).toBeGreaterThan(4)
    expect(walls.length).toBeGreaterThanOrEqual(4)
    for (const q of roofing) expect(normal(q).y).toBeGreaterThan(0.5)
    for (const q of walls) expect(normal(q).y).toBeCloseTo(0, 6)
  })

  test('a different ground never sinks the deck into the walls', () => {
    for (const datum of [0, ground, 20]) {
      const { quads } = draw(code, datum)
      const span = (colors) => {
        const ys = quads
          .filter((q) => colors.includes(q[4]))
          .flatMap((q) => q.slice(0, 4).map((p) => p[1]))
        return [Math.min(...ys), Math.max(...ys)]
      }
      const [eave, top] = span([tile]),
        [bottom] = span([deck, seam])
      expect(eave).toBeCloseTo(datum + H, 6)
      // The cornice stands 35 mm above the nominal rim.
      expect(bottom).toBeGreaterThan(datum + H + 0.035)
      expect(top - bottom).toBeCloseTo(crest - low, 6)
      if (datum <= ground) expect(top).toBeCloseTo(crest, 6)
    }
  })

  test('walls, cornice, windows and entry steps keep their places', () => {
    const { boxes, treads } = draw(code)
    const { D, W, a } = roof
    const [x, z] = place(roof, -D / 2, 0)
    const has = (y, size, color) =>
      boxes.some(
        (q) =>
          q[6] === color &&
          q[7] === a &&
          [x, y, z, ...size].every((v, i) => Math.abs(v - q[i]) < 1e-9),
      )
    expect(has(ground + H / 2 - 1, [D, H + 2, W], '#f8e9cf')).toBe(true)
    expect(has(rim - 0.08, [D + 1.62, 0.23, W + 1.62], trim)).toBe(true)
    expect(boxes.filter((q) => q[6] === glass)).toHaveLength(roof.windows)
    expect(treads).toHaveLength(roof.treads)
  })
})

test('Building 10 falls gently to a level service break', () => {
  const at = above('010')
  for (const s of [-1, 1]) {
    expect(at(-12, s * 13).y).toBeCloseTo(13.14, 3)
    expect(at(-12, s * 6.73).y).toBeCloseTo((13.14 + 12.25) / 2, 3)
    expect(at(-12, s * 0.4).y).toBeCloseTo(12.25, 3)
  }
})

test('Building 15 keeps one level deck', () => {
  const at = above('015')
  for (const u of [-4.8, -3, 0.2, 3, 4.8])
    for (const d of [-44.9, -30, -12, -2.05])
      expect(at(d, u).y).toBeCloseTo(13.6, 3)
})

test('the cottage at Building 11 keeps its gables', () => {
  const { boxes, quads } = draw('011', 5)
  expect(boxes.filter((q) => q[6] === '#58544f')).toHaveLength(4)
  expect(quads.filter((q) => q[4] === '#f8e9cf')).toHaveLength(8)
  const colors = [...boxes.map((q) => q[6]), ...quads.map((q) => q[4])]
  for (const c of [tile, deck, flashing, seam]) expect(colors).not.toContain(c)
})
