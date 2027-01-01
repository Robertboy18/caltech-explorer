import { describe, expect, test } from 'vitest'
import { steeleWalk, steeleWalkBoxes } from '../src/world/steele/steeleWalk'
import { streetBarrier } from '../src/world/wilson/wilsonLabs'

// Sloping ground, so sampling anywhere but (99, -75) shifts every height.
const ground = (x, z) => x * 0.01 + z * 0.02
const deck = ground(99, -75) + 4.36

function build() {
  const shown = [],
    solid = []
  steeleWalk(
    {
      box: (...a) => shown.push(a),
      steps: { solids: { box: (...a) => solid.push(a) } },
    },
    ground,
  )
  return { shown, solid }
}

function near(actual, expected) {
  expect(actual).toHaveLength(expected.length)
  actual.forEach((v, i) => expect(v).toBeCloseTo(expected[i], 6))
}

// Visible box [x,y,z,w,h,d] as a contact [x,z,w,d,angle,bottom,top].
const contact = ([x, y, z, w, h, d]) => [x, z, w, d, 0, y - h / 2, y + h / 2]

describe('Steele to Powell-Booth walk', () => {
  test('keeps the original decks, posts, rails and colour', () => {
    const { shown } = build()
    expect(shown).toHaveLength(92)
    expect(shown.every((a) => a.length === 7 && a[6] === '#f6f1e6')).toBe(true)

    const decks = shown.filter((a) => a[3] === 4)
    expect(decks).toHaveLength(2)
    near(decks[0].slice(0, 6), [99, deck, -75.2, 4, 0.28, 9.4])
    near(decks[1].slice(0, 6), [99, deck + 3.27, -75.2, 4, 0.28, 9.4])

    const posts = shown.filter((a) => a[4] === 3.29)
    expect(posts).toHaveLength(4)
    near(posts[0].slice(0, 6), [97.16, deck + 1.64, -78.53, 0.14, 3.29, 0.14])
    near(posts[3].slice(0, 6), [100.84, deck + 1.64, -71.87, 0.14, 3.29, 0.14])

    const rails = shown.filter((a) => a[5] === 8.4)
    expect(rails).toHaveLength(2)
    near(rails[0].slice(0, 6), [97.09, deck + 1.12, -75.2, 0.09, 0.082, 8.4])
    near(rails[1].slice(0, 6), [100.91, deck + 1.12, -75.2, 0.09, 0.082, 8.4])

    const balusters = shown.filter((a) => a[3] === 0.042)
    expect(balusters).toHaveLength(84)
    near(balusters[0].slice(0, 6), [97.09, deck + 0.61, -79.25, 0.042, 1.02, 0.045])
    near(balusters[83].slice(0, 6), [100.91, deck + 0.61, -71.05, 0.042, 1.02, 0.045])
  })

  test('emits the eight shared contacts at the deck height', () => {
    const { solid } = build()
    expect(solid).toHaveLength(8)
    expect(solid.flat().every(Number.isFinite)).toBe(true)
    steeleWalkBoxes(deck).forEach((box, i) => near(solid[i], box))
  })

  test('fits the deck and post contacts to the visible boxes', () => {
    const { shown, solid } = build()
    shown.filter((a) => a[3] === 4).forEach((a, i) => near(solid[i], contact(a)))
    shown.filter((a) => a[4] === 3.29).forEach((a, i) => near(solid[2 + i], contact(a)))
  })

  test('runs each side contact from the deck surface to the handrail top', () => {
    const { shown, solid } = build()
    shown
      .filter((a) => a[5] === 8.4)
      .forEach((a, i) => {
        const rail = contact(a),
          side = solid[6 + i]
        near(side.slice(0, 5), rail.slice(0, 5))
        expect(side[5]).toBeCloseTo(deck + 0.14, 6)
        expect(side[6]).toBeCloseTo(rail[6], 6)
      })
  })

  test('leaves the walkway clear between the posts and between the decks', () => {
    const [lower, upper, ...edges] = steeleWalkBoxes(0)
    expect(upper[5] - lower[6]).toBeCloseTo(2.99, 6)
    for (const [x, , w] of edges) expect(Math.abs(x - 99) - w / 2).toBeGreaterThan(1.76)
  })

  test('still draws without a contact store', () => {
    for (const steps of [undefined, {}]) {
      const shown = []
      steeleWalk({ box: (...a) => shown.push(a), steps }, ground)
      expect(shown).toHaveLength(92)
    }
  })
})

describe('street barrier', () => {
  test('no longer blocks the walk at heights above local ground', () => {
    for (const x of [97.1, 99, 100.9])
      for (const z of [-79.4, -75.2, -71.4])
        for (let h = 0; h < 9; h += 0.1) expect(streetBarrier(x, z, h, 0.3)).toBe(false)
  })

  test('keeps the Alles tables and the masonry walls', () => {
    expect(streetBarrier(-207.25, 31, 0.5, 0.3)).toBe(true)
    expect(streetBarrier(-207.25, 31, 1, 0.3)).toBe(false)
    expect(streetBarrier(-77, 185.32, 1, 0.3)).toBe(true)
    expect(streetBarrier(-221, -211.74, 1, 0.3)).toBe(true)
  })
})

test('both decks and the upper posts block a shared flight but the middle and ground walk stay open', async () => {
  const { flightBlock } = await import('../rooms/playfield')
  const { grid } = await import('./terrainFixture')
  const y = grid.elevation(99, -75) + 4.36
  for (const x of [97.4, 99, 100.65])
    for (const z of [-77.9, -75.4, -73.28]) {
      for (const h of [0, 3.27])
        expect(flightBlock({ x, z, y: y + h }), [x, z, h].join('/')).toBe(true)
      expect(flightBlock({ x, z, y: y - 2 })).toBe(false)
    }
  expect(flightBlock({ x: 99, z: -75.2, y: y + 1.7 })).toBe(false)
  for (const x of [97.16, 100.84])
    for (const z of [-78.53, -71.87]) expect(flightBlock({ x, z, y: y + 2.2 })).toBe(true)
})
