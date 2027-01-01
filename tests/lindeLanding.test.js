import { describe, expect, test } from 'vitest'
import { lindeLanding } from '../src/world/linde/lindeLanding'
import { stepIndex } from '../src/gameplay/stairs'

// A mock of the trial grades. The relief itself is adjusted separately.
const ground = (x, z) => (z < 123.1 ? 0.37 : x > -149 ? 0.96 : 0.91)
const person = 0.28,
  bike = 0.4
const front = 124.94,
  rear = 127.15

function landing() {
  const steps = stepIndex()
  const boxes = [],
    quads = [],
    posts = []
  const b = {
    steps,
    box: (...a) => boxes.push(a),
    quad: (...a) => quads.push(a),
    cyl: (...a) => posts.push(a),
    fine: (draw) => draw(),
    tread(...a) {
      steps.add(...a)
      b.box(...a)
    },
  }
  lindeLanding(b, ground)
  const height = (x, z) => steps.height(x, z, ground(x, z))
  return { steps, boxes, quads, posts, height }
}

// Follow a route in 4 cm moves, stopping at a contact or a rise over 20 cm.
function walk({ steps, height }, route, radius) {
  let [x, z] = route[0],
    y = height(x, z)
  for (let i = 1; i < route.length; i++) {
    const [a, c] = route[i - 1],
      [A, C] = route[i]
    const n = Math.ceil(Math.hypot(A - a, C - c) / 0.04)
    for (let j = 0; j <= n; j++) {
      const u = a + ((A - a) * j) / n,
        v = c + ((C - c) * j) / n,
        h = height(u, v)
      if (h - y > 0.2 || steps.solids.hits(u, v, radius, h + 0.2, h + 1.75))
        return { x, z, y, blocked: true }
      ;[x, z, y] = [u, v, h]
    }
  }
  return { x, z, y, blocked: false }
}

// Top of the handrail, 97 cm over the nosings, deck and ramp.
const railTop = (x) =>
  0.97 +
  (x < -157.7625
    ? 1.095 + 0.4 * (x + 158.85)
    : x < -154.25
      ? 1.53
      : 1.53 - (0.43 / 7.1) * (x + 154.25))

describe('supports', () => {
  test('four lower risers reach the lane across the full width', () => {
    const { height } = landing()
    for (const x of [-156.33, -155, -153.67])
      for (const [z, y] of [
        [122.33, 0.505],
        [122.65, 0.64],
        [122.97, 0.775],
        [123.4, 0.91],
        [123.69, 0.91],
      ])
        expect(height(x, z)).toBeCloseTo(y, 6)
  })

  test('the west flight, door deck and ramp meet at the sill', () => {
    const { height } = landing()
    for (const z of [125, 126, 127.1]) {
      for (let j = 0; j < 4; j++)
        expect(height(-158.85 + 0.3625 * (j + 0.5), z)).toBeCloseTo(1.095 + 0.145 * j, 6)
      for (const x of [-157.39, -155.8, -154.26]) expect(height(x, z)).toBeCloseTo(1.53, 6)
      expect(height(-154.249, z)).toBeCloseTo(1.53, 3)
      expect(height(-150.7, z)).toBeCloseTo(1.315, 6)
      expect(height(-147.15, z)).toBeCloseTo(1.1, 6)
    }
    expect(height(-155.8, 127.77)).toBeCloseTo(1.53, 6)
  })

  test('leaves the lane between the lower flight and the guard alone', () => {
    const { height } = landing()
    for (const x of [-158, -155, -151]) expect(height(x, 124.4)).toBe(0.91)
  })
})

describe('mesh', () => {
  test('the sloping surfaces coincide with their supports', () => {
    const { quads, steps } = landing()
    const tops = quads.filter(([p, q, r]) => {
      const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2])
      return up > 0 && Math.abs(r[2] - p[2]) > 0.5
    })
    // The ramp, then the fill between its rear guard and the building.
    expect(tops).toHaveLength(2)
    for (const quad of tops)
      for (const [x, y, z] of quad.slice(0, 4)) expect(steps.height(x, z, -10)).toBeCloseTo(y, 6)
    const zs = tops.flatMap((quad) => quad.slice(0, 4).map((v) => v[2]))
    expect(Math.min(...zs)).toBeCloseTo(front, 6)
    expect(Math.max(...zs)).toBeCloseTo(127.77, 6)
  })

  test('the western bed stops short of the Mudd arcade pier', () => {
    const { boxes } = landing()
    const piers = boxes.filter(
      ([x, , z, , , d]) => x < -156 && Math.abs(z - 123.215) < 0.38 + d / 2,
    )
    expect(piers.length).toBeGreaterThan(0)
    for (const [x, , , w] of piers) expect(x - w / 2).toBeGreaterThan(-157.764)
  })

  test('no box is rotated to imitate the incline', () => {
    const { boxes } = landing()
    expect(boxes.length).toBeGreaterThan(0)
    for (const box of boxes) expect(box.slice(7).every((angle) => !angle)).toBe(true)
  })

  test('posts support both ends of every guard', () => {
    const { posts } = landing()
    for (const [z, from, to] of [
      [front, -158.85, -147.15],
      [rear, -158.84, -157.4],
      [rear, -154.25, -147.15],
    ]) {
      const run = posts
        .filter((p) => Math.abs(p[2] - z) < 0.01 && p[0] >= from && p[0] <= to)
        .sort((p, q) => p[0] - q[0])
      expect(run[0][0] - from).toBeLessThan(0.04)
      expect(to - run.at(-1)[0]).toBeLessThan(0.04)
      for (let i = 1; i < run.length; i++) expect(run[i][0] - run[i - 1][0]).toBeLessThan(1.55)
      for (const [x, y, , , h] of run) {
        expect(y + h / 2).toBeGreaterThan(railTop(x) - 0.045)
        expect(y + h / 2).toBeLessThan(railTop(x))
      }
    }
  })
})

describe('routes', () => {
  const west = [
    [-155, 121.5],
    [-155, 124.25],
    [-159.6, 124.25],
    [-159.6, 126],
    [-155.8, 126],
    [-155.8, 127.35],
  ]
  const east = [
    [-155, 121.5],
    [-155, 124.25],
    [-146.3, 124.25],
    [-146.3, 126],
    [-155.8, 126],
    [-155.8, 127.35],
  ]

  test.each([person, bike])('both approaches reach the door and return at radius %f', (radius) => {
    const site = landing()
    for (const route of [west, east]) {
      const up = walk(site, route, radius)
      expect(up.blocked).toBe(false)
      expect(up.y).toBeCloseTo(1.53, 6)
      const down = walk(site, [...route].reverse(), radius)
      expect(down.blocked).toBe(false)
      expect(down.y).toBeCloseTo(0.37, 6)
    }
  })

  test.each([person, bike])('both shoulders are clear at radius %f', (radius) => {
    const site = landing(),
      gap = radius + 0.02
    for (const x of [-156.35 + gap, -153.65 - gap])
      expect(
        walk(
          site,
          [
            [x, 121.5],
            [x, 123.6],
          ],
          radius,
        ).blocked,
      ).toBe(false)
    for (const z of [front + 0.04 + gap, rear - 0.03 - gap]) {
      expect(
        walk(
          site,
          [
            [-160, z],
            [-146, z],
          ],
          radius,
        ).blocked,
      ).toBe(false)
      expect(
        walk(
          site,
          [
            [-146, z],
            [-160, z],
          ],
          radius,
        ).blocked,
      ).toBe(false)
    }
  })

  test.each([person, bike])(
    'the guard stops direct and diagonal crossings at radius %f',
    (radius) => {
      const site = landing()
      const direct = walk(
        site,
        [
          [-155, 121.5],
          [-155, 127.35],
        ],
        radius,
      )
      expect(direct.blocked).toBe(true)
      expect(direct.z).toBeGreaterThan(124)
      expect(direct.z).toBeLessThan(front - radius)
      for (const crossing of [
        [
          [-158.6, 123.9],
          [-156, 126.5],
        ],
        [
          [-155, 123.9],
          [-157.5, 126.5],
        ],
        [
          [-155, 123.9],
          [-152, 126.5],
        ],
        [
          [-151, 123.9],
          [-148.5, 126.5],
        ],
        [
          [-158.7, 124.2],
          [-158.7, 126],
        ],
        [
          [-147.3, 124.2],
          [-147.3, 126],
        ],
      ]) {
        const inward = walk(site, crossing, radius)
        expect(inward.blocked).toBe(true)
        expect(inward.z).toBeLessThan(front)
        const outward = walk(site, [...crossing].reverse(), radius)
        expect(outward.blocked).toBe(true)
        expect(outward.z).toBeGreaterThan(front)
      }
    },
  )

  test('the narrow pockets behind the rear guards are closed at each end', () => {
    const site = landing()
    for (const [from, to] of [
      [-160, -158],
      [-155.8, -158.2],
      [-155.8, -153],
      [-146, -148.2],
    ])
      expect(
        walk(
          site,
          [
            [from, 127.47],
            [to, 127.47],
          ],
          person,
        ).blocked,
      ).toBe(true)
  })

  test('the low side walls block entry across the lower risers', () => {
    const site = landing()
    for (const [from, to] of [
      [-157.5, -155],
      [-152.5, -155],
    ])
      expect(
        walk(
          site,
          [
            [from, 122.6],
            [to, 122.6],
          ],
          person,
        ).blocked,
      ).toBe(true)
  })
})

describe('flight', () => {
  test('guard contacts descend with the visible rails', () => {
    const { solids } = landing().steps
    for (const [z, from, to] of [
      [front, -158.8, -147.2],
      [rear, -158.7, -157.5],
      [rear, -154.1, -147.3],
    ])
      for (let x = from; x <= to; x += 0.05) {
        expect(solids.hits(x, z, 0.01, railTop(x) - 0.03, 5)).toBe(true)
        expect(solids.hits(x, z, 0.01, railTop(x) + 0.07, 5)).toBe(false)
      }
  })

  test('nothing hangs over the deck, the ramp or the lower flight', () => {
    const { solids } = landing().steps
    for (const x of [-158, -155.8, -151, -148])
      expect(solids.hits(x, 126, bike, 1.6, 5)).toBe(false)
    expect(solids.hits(-155, 122.7, 1.7, 0.98, 5)).toBe(false)
  })

  test('registers level flights without paving decals or full-height rails', () => {
    const { steps } = landing()
    expect(steps.landings).toHaveLength(2)
    expect(steps.landings.every((flight) => flight.pave === false)).toBe(true)
    expect([...steps.blocked.tiles()]).toHaveLength(0)
  })
})
