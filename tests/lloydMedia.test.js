import { describe, expect, it, vi } from 'vitest'
import { lloyd } from '../src/world/houses/houseRooms'

// Only Lloyd's own boxes and footprints matter here, so skip canvas and glazing.
vi.mock('../src/interiors/roomKit', async (load) => ({ ...(await load()), painted: () => null }))
vi.mock('../src/interiors/roomDetails', async (load) => ({ ...(await load()), gardenWindow: () => {} }))

const w = 4.85,
  d = 5.8,
  h = 3.46

function build() {
  const boxes = [],
    solids = []
  const noop = () => {}
  const local = { box: noop, drum: noop, rounded: noop, solid: noop, panel: noop }
  const features = lloyd({
    w,
    d,
    h,
    seats: [],
    contact: noop,
    rounded: noop,
    box: (x, y, z, sx, sy, sz, color) => boxes.push({ x, y, z, sx, sy, sz, color }),
    solid: (x, z, sx, sz) => solids.push({ x, z, sx, sz }),
    drum: noop,
    panel: noop,
    fixture: () => local,
    random: () => 0.5,
  })
  // Nothing else in the room comes this close to the +X wall.
  const media = boxes.filter((b) => b.x + b.sx / 2 > 4.3)
  return { features, media, solids }
}

const covers = (s, x, z) => Math.abs(x - s.x) <= s.sx / 2 && Math.abs(z - s.z) <= s.sz / 2

describe('Lloyd media wall', () => {
  it('is a small set of centered pieces inside the room on the +X wall', () => {
    const { media } = build()
    expect(media.length).toBeGreaterThanOrEqual(4)
    expect(media.length).toBeLessThanOrEqual(6)
    for (const b of media) {
      expect(b.z).toBeCloseTo(0)
      expect(b.sz).toBeLessThanOrEqual(2.6)
      expect(b.x + b.sx / 2).toBeLessThanOrEqual(w + 1e-6)
      expect(b.x - b.sx / 2).toBeGreaterThanOrEqual(w - 0.4)
      expect(b.y - b.sy / 2).toBeGreaterThanOrEqual(0)
      expect(b.y + b.sy / 2).toBeLessThan(h)
    }
    expect(Math.max(...media.map((b) => b.x + b.sx / 2))).toBeCloseTo(w)
  })

  it('blocks every part deeper than 0.2 m and leaves the floor ahead open', () => {
    const { features, media, solids } = build()
    const deep = media.filter((b) => w - (b.x - b.sx / 2) > 0.2 + 1e-6)
    expect(deep.length).toBeGreaterThan(0)
    for (const b of deep)
      for (const x of [b.x - b.sx / 2, b.x + b.sx / 2])
        for (const z of [b.z - b.sz / 2, b.z + b.sz / 2])
          expect(
            solids.some((s) =>
              covers(s, x - Math.sign(x - b.x) * 1e-6, z - Math.sign(z - b.z) * 1e-6),
            ),
          ).toBe(true)
    for (const [x, z] of [
      [features.spawn.x, features.spawn.z],
      [0.23, 2.55],
      [4, 0],
      [4, 2.55],
    ])
      expect(solids.some((s) => covers(s, x, z))).toBe(false)
  })
})
