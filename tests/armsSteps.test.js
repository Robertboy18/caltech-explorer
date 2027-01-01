import { describe, expect, test } from 'vitest'
import { armsSteps } from '../src/world/arms/armsSteps'
import { stepIndex } from '../src/gameplay/stairs'

const deck = 1.41,
  crown = 2.32,
  foot = 0.062
const person = 0.28,
  bike = 0.4
const level = () => foot
// Slightly different grades at the west and east feet.
const uneven = (x) => (x < -127.475 ? 0.05 : 0.075)

// Surveyed frame: u runs east along the wall, s runs south from it.
const length = Math.hypot(13.51, 0.02)
const P = (u, s) => [
  -127.475 + (13.51 * u + 0.02 * s) / length,
  139.86 + (13.51 * s - 0.02 * u) / length,
]
const local = ([x, y, z]) => {
  const a = x + 127.475,
    b = z - 139.86
  return {
    // Normalize coordinate conversion noise on the two end faces.
    u: Number(((13.51 * a - 0.02 * b) / length).toFixed(10)),
    s: (0.02 * a + 13.51 * b) / length,
    y,
  }
}

function site(ground = level) {
  const steps = stepIndex()
  const boxes = [],
    quads = []
  const b = {
    steps,
    box: (...a) => boxes.push(a),
    quad: (...a) => quads.push(a),
    tread(...a) {
      steps.add(...a)
      b.box(...a)
    },
  }
  armsSteps(b, ground)
  const height = (u, s) => {
    const [x, z] = P(u, s)
    return steps.height(x, z, ground(x, z))
  }
  const hits = (u, s, radius, bottom, top) => steps.solids.hits(...P(u, s), radius, bottom, top)
  return { steps, boxes, quads, height, hits }
}

// Follow a route in 4 cm moves, stopping at a contact or a rise over 20 cm.
function walk({ height, hits }, route, radius) {
  let [u, s] = route[0],
    y = height(u, s)
  for (let i = 1; i < route.length; i++) {
    const [a, c] = route[i - 1],
      [A, C] = route[i]
    const n = Math.ceil(Math.hypot(A - a, C - c) / 0.04)
    for (let j = 0; j <= n; j++) {
      const v = a + ((A - a) * j) / n,
        w = c + ((C - c) * j) / n,
        h = height(v, w)
      if (h - y > 0.2 || hits(v, w, radius, h + 0.2, h + 1.75)) return { u, s, y, blocked: true }
      ;[u, s, y] = [v, w, h]
    }
  }
  return { u, s, y, blocked: false }
}

// Top of the guard, level over the landing and 91 cm above each foot.
const guardTop = (u, g = foot) => crown - (Math.max(0, Math.abs(u) - 3) * (deck - g)) / 2.8

describe('supports', () => {
  test.each([
    ['level', level],
    ['uneven', uneven],
  ])('nine equal rises climb from each foot on %s grades', (_, ground) => {
    const { height } = site(ground)
    for (const side of [-1, 1]) {
      const g = ground(...P(side * 5.8, 1.28))
      for (const s of [-0.05, 1.28, 2.43]) {
        for (let j = 0; j < 8; j++)
          expect(height(side * (5.8 - 0.35 * (j + 0.5)), s)).toBeCloseTo(
            g + ((j + 1) * (deck - g)) / 9,
            6,
          )
        for (const u of [0, 1.5, 2.99]) expect(height(side * u, s)).toBeCloseTo(deck, 6)
      }
    }
  })

  test('every joint is closed and takes the upper tread', () => {
    const { height } = site()
    for (const side of [-1, 1])
      for (let j = 1; j <= 8; j++)
        for (const s of [-0.05, 1.28, 2.43])
          expect(height(side * (5.8 - 0.35 * j), s)).toBeCloseTo(
            foot + ((j + 1) * (deck - foot)) / 9,
            6,
          )
  })

  test('leaves the surrounding ground alone', () => {
    const { height } = site()
    for (const [u, s] of [
      [-5.82, 1.28],
      [5.82, 1.28],
      [0, -0.08],
      [0, 2.46],
      [-4, 2.7],
    ])
      expect(height(u, s)).toBe(foot)
  })

  test('step-only builders need no drawing methods', () => {
    const steps = stepIndex()
    armsSteps({ steps, tread: (...a) => steps.add(...a) }, level)
    expect(steps.height(...P(0, 1.28), foot)).toBeCloseTo(deck, 6)
  })
})

describe('mesh', () => {
  test('sixteen treads and a landing stand upright on buried bases', () => {
    const { boxes } = site()
    expect(boxes).toHaveLength(17)
    for (const [, y, , , h, , , yaw, ...tilt] of boxes) {
      expect(yaw).toBeCloseTo(0.001480384, 9)
      expect(tilt.every((angle) => !angle)).toBe(true)
      expect(y - h / 2).toBeLessThan(foot - 0.1)
    }
  })

  test('the guard stays inside its strip and reaches the coping line', () => {
    const { quads } = site()
    const points = quads.flatMap((quad) => quad.slice(0, 4).map(local))
    for (const { u, s, y } of points) {
      expect(Math.abs(u)).toBeLessThan(5.8 + 1e-6)
      expect(Math.abs(s - 2.55)).toBeLessThan(0.11 + 1e-6)
      expect(y).toBeLessThan(guardTop(u) + 1e-6)
    }
    for (const u of [-5.8, -3, 3, 5.8]) {
      const ys = points.filter((p) => Math.abs(p.u - u) < 1e-6).map((p) => p.y)
      expect(Math.max(...ys)).toBeCloseTo(guardTop(u), 6)
    }
    expect(guardTop(5.8)).toBeCloseTo(foot + 0.91, 6)
  })

  // Is there masonry on a lengthwise face at this point of the elevation?
  const covered = (quads, u, y) =>
    quads.some((quad) => {
      const [a, b, c, d] = quad.slice(0, 4).map(local)
      if ([b, c, d].some((p) => Math.abs(p.s - a.s) > 1e-6)) return false
      if (b.u - a.u < 1e-6 || u < a.u || u > b.u) return false
      const t = (u - a.u) / (b.u - a.u)
      const p = a.y + t * (b.y - a.y),
        q = d.y + t * (c.y - d.y)
      return y >= Math.min(p, q) && y <= Math.max(p, q)
    })

  test('only the band over the landing is pierced', () => {
    const { quads } = site()
    let open = 0,
      count = 0
    for (let u = -2.995; u < 3; u += 0.01) {
      expect(covered(quads, u, 1.6)).toBe(true)
      expect(covered(quads, u, 2.17)).toBe(true)
      count++
      if (!covered(quads, u, 1.96)) open++
    }
    expect(open / count).toBeGreaterThan(0.3)
    expect(open / count).toBeLessThan(0.6)
    for (const u of [-2.89, 2.89]) expect(covered(quads, u, 1.96)).toBe(true)
    for (const side of [-1, 1])
      for (let cm = 305; cm <= 580; cm += 5) {
        const u = (side * cm) / 100
        for (const drop of [0.15, 0.4, 0.7])
          expect(covered(quads, u, guardTop(u) - drop), JSON.stringify({ u, drop })).toBe(true)
      }
  })

  test('faces have area and the coping winds upward', () => {
    const { quads } = site()
    const normal = (p, q, r) => {
      const a = q.map((v, i) => v - p[i]),
        b = r.map((v, i) => v - p[i])
      return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    }
    for (const [a, b, c, d] of quads) {
      expect(Math.hypot(...normal(a, b, c))).toBeGreaterThan(1e-5)
      expect(Math.hypot(...normal(a, c, d))).toBeGreaterThan(1e-5)
    }
    // Lengthwise facets that touch the crest.
    const crest = quads.filter((quad) => {
      const points = quad.slice(0, 4).map(local)
      return points.filter(({ u, y }) => Math.abs(y - guardTop(u)) < 1e-6).length === 2
    })
    expect(crest).toHaveLength(6)
    for (const [a, b, c] of crest) expect(normal(a, b, c)[1]).toBeGreaterThan(0)
  })

  test('stays within a small triangle budget', () => {
    const { boxes, quads } = site()
    expect(boxes.length * 12 + quads.length * 2).toBeLessThan(450)
  })
})

describe('contacts', () => {
  test.each([
    ['level', level],
    ['uneven', uneven],
  ])('step down with the visible guard on %s grades', (_, ground) => {
    const { hits } = site(ground)
    for (let u = -5.75; u < 5.76; u += 0.05) {
      const top = guardTop(u, ground(...P(Math.sign(u) * 5.8, 1.28)))
      expect(hits(u, 2.55, 0.01, top - 0.03, 5)).toBe(true)
      expect(hits(u, 2.55, 0.01, top + 0.07, 5)).toBe(false)
    }
  })

  test('reach the foundation and leave the open sides clear', () => {
    const { hits, steps } = site()
    for (const u of [-5.7, 0, 5.7]) {
      expect(hits(u, 2.55, 0.01, -0.25, -0.12)).toBe(true)
      expect(hits(u, 2.55, 0.01, -0.5, -0.27)).toBe(false)
    }
    for (const u of [-6, 6]) expect(hits(u, 2.55, 0.1, -0.5, 5)).toBe(false)
    expect([...steps.blocked.tiles()]).toHaveLength(0)
  })
})

describe('routes', () => {
  const across = [
    [-7, 1.28],
    [7, 1.28],
  ]

  test.each([person, bike])('both flights are clear in both directions at radius %f', (radius) => {
    for (const ground of [level, uneven])
      for (const route of [across, [...across].reverse()]) {
        const place = site(ground)
        const up = walk(place, [route[0], [0, 1.28]], radius)
        expect(up.blocked).toBe(false)
        expect(up.y).toBeCloseTo(deck, 6)
        const over = walk(place, route, radius)
        expect(over.blocked).toBe(false)
        expect(over.y).toBeCloseTo(ground(...P(...route[1])), 6)
      }
  })

  test.each([person, bike])('the shoulder beside the guard is clear at radius %f', (radius) => {
    const s = 2.44 - radius - 0.02
    const route = [
      [-7, s],
      [7, s],
    ]
    expect(walk(site(), route, radius).blocked).toBe(false)
    expect(walk(site(), [...route].reverse(), radius).blocked).toBe(false)
  })

  test.each([person, bike])('the guard stops crossings along its length at radius %f', (radius) => {
    const place = site()
    for (const u of [-5.6, -4.4, -3, 0, 3, 4.4, 5.6]) {
      const out = walk(
        place,
        [
          [u, 1.28],
          [u, 4],
        ],
        radius,
      )
      expect(out.blocked).toBe(true)
      expect(out.s).toBeLessThan(2.44)
      const inward = walk(
        place,
        [
          [u, 4],
          [u, 1.28],
        ],
        radius,
      )
      expect(inward.blocked).toBe(true)
      expect(inward.s).toBeGreaterThan(2.66)
    }
  })
})
