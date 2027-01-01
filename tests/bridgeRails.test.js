import { describe, expect, it, vi } from 'vitest'
import { mappedStairs, stepIndex } from '../src/gameplay/stairs.js'

// Keep the other hand-built stairs out, so only the fixture flights are measured.
vi.mock('../src/world/gates/gatesStairs', () => ({ gatesStairs() {} }))
vi.mock('../src/world/beckman/biologyEast', () => ({ biologyEast() {}, biologyLanding() {} }))
vi.mock('../src/world/linde/lindeLanding', () => ({ lindeLanding() {} }))
vi.mock('../src/world/dabney/dabneySteps', () => ({ dabneySteps() {} }))
vi.mock('../src/world/other/downs', () => ({ downsSteps() {} }))
vi.mock('../src/world/keck/keckEngineering', () => ({ terraceHeight() {} }))
vi.mock('../src/world/grounds/poolSteps', () => ({ poolSteps() {} }))
vi.mock('../src/world/beckman/beckman', () => ({ eastAuditoriumSteps() {} }))
vi.mock('../src/world/hall/hallSteps', () => ({ hallSteps: [], courtStairs: [], courtFoot: 0, courtHead: 0, courtWidth: 0 }))
vi.mock('../src/world/houses/northPorch', () => ({ northPorch() {} }))
vi.mock('../src/world/houses/houseCourts', () => ({ houseSteps() {} }))
vi.mock('../src/world/jorgensen/jorgensenEntry', () => ({ labEntry() {} }))
vi.mock('../src/world/annenberg/annenberg', () => ({ stairTreads() {} }))
vi.mock('../src/world/grounds/lilyEntry', async (original) => ({ ...(await original()), lilyEntry() {} }))
vi.mock('../src/world/throop/pondBridges.js', () => ({ pondDeck() {} }))
vi.mock('../src/world/grounds/westLawn', () => ({ stairPaths: (paths) => paths }))

const crossing = 146.4
const south = 152
const width = 2.2
const pads = [0.3, 0.55] // walker, bike
const flights = [
  { index: 136, x: -44.1, north: 147.164 },
  { index: 128, x: -21.09, north: 147.1675 },
]

function build(x, grade) {
  const paths = [[[[x, crossing], [x, south]], width, 'steps']]
  const steps = stepIndex(),
    posts = [],
    treads = []
  const b = {
    steps,
    tread: (...args) => { if (Math.abs(args[0]-x)<.01) treads.push(args) },
    box() {},
    cyl: (px, y, pz) => posts.push([px, pz]),
  }
  const height = (px, pz) => grade * (pz - crossing)
  mappedStairs(b, { paths }, height, height)
  return { steps, posts, treads }
}

describe.each(flights)('Bridge rails on path $index', ({ x, north }) => {
  // The flight may climb either way; only its north end is trimmed.
  describe.each([0.2, -0.2])('grade %s', (grade) => {
    const { steps, posts, treads } = build(x, grade)

    it('lets walkers and bikes cross both ways', () => {
      const eastward = Array.from({ length: 121 }, (_, i) => x - 3 + i * 0.05)
      for (const pad of pads)
        for (const px of [...eastward, ...eastward.toReversed()])
          expect(steps.blocked(px, crossing, pad)).toBe(false)
    })

    it('still blocks side trips inside the flight', () => {
      for (const pad of pads)
        for (const side of [-1, 1])
          expect(steps.blocked(x + side * (width / 2 - 0.065), 147.8, pad)).toBe(true)
    })

    it('draws the rails over the same span as contact', () => {
      const zs = posts.map(([, pz]) => pz)
      expect(Math.min(...zs)).toBeCloseTo(north, 6)
      expect(Math.max(...zs)).toBeCloseTo(south, 6)
    })

    it('keeps the treads and paving full length', () => {
      expect(Math.min(...treads.map((t) => t[2] - t[3] / 2))).toBeCloseTo(crossing, 2)
      expect(steps.landings[0].length).toBeCloseTo(south - crossing, 6)
    })
  })
})
