import assert from 'node:assert/strict'
import { guggenheimRamp } from '../src/world/galcit/guggenheimRamp'
import { stepIndex } from '../src/gameplay/stairs'

// Runs under either Vitest or the Node test runner.
const { test } = process.env.VITEST ? await import('vitest') : await import('node:test')

const lo = -1.811,
  mid = -1.598,
  hi = -1.435,
  walk = -1.811
const side = (walk + mid) / 2
const decks = [
  [34.25, 35.6875, 118.625, 121.75, lo, mid],
  [35.6875, 37.45, 118.625, 120.25, hi, hi],
  [35.6875, 37.45, 120.25, 121.75, hi, mid],
  [34.625, 37.45, 121.75, 123, mid, mid],
  [34.25, 34.625, 121.75, 123, side, side],
]
const runs = [
  [
    [34.25, 118.625, lo],
    [34.25, 121.75, mid],
  ],
  [
    [34.25, 121.75, mid],
    [34.64, 121.75, mid],
  ],
  [
    [35.6875, 118.625, hi],
    [35.6875, 120.25, hi],
  ],
  [
    [35.6875, 120.25, hi],
    [35.6875, 121.75, mid],
  ],
  [
    [37.395, 120.25, hi],
    [37.395, 121.75, mid],
  ],
  [
    [37.395, 121.75, mid],
    [37.395, 123, mid],
  ],
  [
    [35.6875, 118.625, hi],
    [37.45, 118.625, hi],
  ],
  [
    [34.25, 123, mid],
    [37.45, 123, mid],
  ],
]

function near(actual, expected, label, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} instead of ${expected}`)
}

function model() {
  const index = stepIndex(),
    adds = [],
    boxes = [],
    envelopes = [],
    samples = []
  const steps = {
    ...index,
    add(...a) {
      adds.push(a)
      index.add(...a)
    },
    solids: {
      ...index.solids,
      box(...a) {
        envelopes.push(a)
        return index.solids.box(...a)
      },
    },
  }
  const ground = (x, z) => {
    samples.push([x, z])
    return walk
  }
  guggenheimRamp({ steps, box: (...a) => boxes.push(a) }, ground)
  return { index, adds, boxes, envelopes, samples }
}

// A point on a box rotated by yaw, then by its slope, as in Batch.shape.
function point([x, y, z, , , , , yaw = 0, tilt = 0], u, v) {
  const along = u * Math.cos(tilt) - v * Math.sin(tilt)
  return [
    x + along * Math.cos(yaw),
    y + u * Math.sin(tilt) + v * Math.cos(tilt),
    z - along * Math.sin(yaw),
  ]
}

function follow(route, visit) {
  for (let i = 1; i < route.length; i++) {
    const [x, z] = route[i - 1],
      [X, Z] = route[i]
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.05)
    for (let j = 0; j <= n; j++) visit(x + ((X - x) * j) / n, z + ((Z - z) * j) / n)
  }
}

test('each deck uses its measured center, extent and slope', () => {
  const { adds, samples } = model()
  assert.deepEqual(samples, [[34.235, 122.375]])
  assert.equal(adds.length, decks.length)
  decks.forEach(([west, east, north, south, yNorth, ySouth], i) => {
    const [x, y, z, w, h, d, color, angle, slope] = adds[i]
    near(x, (west + east) / 2, 'x')
    near(y, (yNorth + ySouth - 0.8) / 2, 'y')
    near(z, (north + south) / 2, 'z')
    near(w, south - north, 'width')
    near(h, 0.8, 'height')
    near(d, east - west, 'depth')
    near(angle, -Math.PI / 2, 'angle')
    near(slope, (ySouth - yNorth) / (south - north), 'slope')
    assert.equal(typeof color, 'string')
  })
})

test('the drawn slabs meet at their edges and match the walking surface', () => {
  const { index, boxes } = model()
  decks.forEach(([west, east, north, south, yNorth, ySouth], i) => {
    const slab = boxes[i],
      length = slab[3]
    near(slab[4], 0.8, 'thickness')
    near(slab[5], east - west, 'depth')
    for (const [u, z, y] of [
      [-length / 2, north, yNorth],
      [length / 2, south, ySouth],
    ]) {
      const edge = point(slab, u, 0.4)
      near(edge[0], (west + east) / 2, 'edge x')
      near(edge[1], y, 'edge level')
      near(edge[2], z, 'edge z')
    }
    for (const t of [-0.45, -0.2, 0, 0.2, 0.45]) {
      const [x, y, z] = point(slab, t * length, 0.4)
      near(index.height(x, z, -9), y, 'walking level')
    }
  })
})

test('the ramp climbs smoothly to the landing with room to walk', () => {
  const { index } = model()
  let last
  follow(
    [
      [35, 118.65],
      [35.1, 122.375],
      [36.5, 122.375],
      [36.5, 119.4],
      [37.3, 119.4],
    ],
    (x, z) => {
      const y = index.height(x, z, walk)
      if (last !== undefined)
        assert.ok(Math.abs(y - last) < 0.012, `step of ${y - last} at ${x}, ${z}`)
      assert.equal(index.solids.hits(x, z, 0.3, y + 0.02, y + 1.8), false, `blocked at ${x}, ${z}`)
      last = y
    },
  )
  near(last, hi, 'landing')
})

test('the side step splits the rise from the west walk', () => {
  const { index } = model()
  const levels = [34, 34.4, 35.1].map((x) => index.height(x, 122.375, walk))
  near(levels[1] - levels[0], (mid - walk) / 2, 'first rise')
  near(levels[2] - levels[1], (mid - walk) / 2, 'second rise')
  follow(
    [
      [33.8, 122.375],
      [35.1, 122.375],
    ],
    (x, z) => {
      const y = index.height(x, z, walk)
      assert.equal(index.solids.hits(x, z, 0.3, y + 0.02, y + 1.8), false, `blocked at ${x}, ${z}`)
    },
  )
})

test('guards follow the decks closely and leave the air above clear', () => {
  const { index, envelopes } = model()
  for (const [, , , width, , bottom] of envelopes) {
    near(width, 0.056, 'envelope width')
    near(bottom, -2.2, 'envelope foot')
  }
  for (const [[x, z, y], [X, Z, Y]] of runs)
    for (let t = 0.05; t < 1; t += 0.05) {
      const u = x + (X - x) * t,
        v = z + (Z - z) * t,
        deck = y + (Y - y) * t
      const top = index.solids.contactTop(u, v, 0.001, deck, deck + 0.1)
      assert.notEqual(top, undefined, `gap at ${u}, ${v}`)
      const spare = top - deck - 0.94
      assert.ok(spare > -1e-9 && spare <= 0.04 + 1e-9, `guard is ${spare} off at ${u}, ${v}`)
      // Allow for the slope under a flying visitor's 0.3 m radius.
      assert.equal(
        index.solids.hits(u, v, 0.3, deck + 1.01, deck + 2.8),
        false,
        `flight blocked at ${u}, ${v}`,
      )
    }
})

test('guards end at the measured points and leave the openings free', () => {
  const { index } = model()
  const { hits } = index.solids
  // Just inside each free end, then just beyond it.
  for (const [x, z, X, Z] of [
    [34.25, 118.635, 34.25, 118.605],
    [34.63, 121.75, 34.66, 121.75],
    [35.6875, 121.74, 35.6875, 121.77],
    [37.395, 120.26, 37.395, 120.23],
    [37.44, 118.625, 37.47, 118.625],
    [37.44, 123, 37.47, 123],
    [34.26, 123, 34.23, 123],
  ]) {
    assert.equal(hits(x, z, 0.001, -1.4, -0.8), true, `no guard at ${x}, ${z}`)
    assert.equal(hits(X, Z, 0.001, -1.4, -0.8), false, `guard past its end at ${X}, ${Z}`)
  }
  assert.equal(hits(34.25, 122.375, 0.3, -1.6, 0.2), false)
  assert.equal(hits(37.45, 119.4, 0.3, -1.4, 0.4), false)
})

test('top and intermediate rails follow every sloping run', () => {
  const { boxes } = model()
  const metal = boxes.slice(decks.length)
  for (const [from, to] of runs)
    for (const v of [0.915, 0.5]) {
      const found = metal.some((b) =>
        [
          [-1, from],
          [1, to],
        ].every(([end, [x, z, y]]) => {
          const p = point(b, (end * b[3]) / 2, 0)
          return Math.hypot(p[0] - x, p[1] - y - v, p[2] - z) < 1e-9
        }),
      )
      assert.ok(found, `missing rail at ${v} from ${from} to ${to}`)
    }
})

test('supports reach the ground without doubling up at corners', () => {
  const { boxes } = model()
  const posts = boxes.slice(decks.length).filter((b) => b[4] > 1)
  for (const [i, [x, y, z, , h]] of posts.entries()) {
    near(y - h / 2, -2.2, 'post foot')
    for (const [X, , Z] of posts.slice(i + 1)) assert.ok(Math.hypot(X - x, Z - z) > 0.08)
  }
  for (const line of runs)
    for (const [x, z] of line)
      assert.ok(
        posts.some((p) => Math.hypot(p[0] - x, p[2] - z) < 0.06),
        `no post near ${x}, ${z}`,
      )
  assert.ok(boxes.length < 40)
})

test('a drawing-only batch needs no step index', () => {
  const boxes = []
  guggenheimRamp({ box: (...a) => boxes.push(a) }, () => walk)
  assert.equal(boxes.length, model().boxes.length)
})
