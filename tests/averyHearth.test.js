import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { avery, chamber } from '../src/world/avery/averyDining'
import { averyHearth } from '../src/world/avery/averyGallery'
import { averyPaving } from '../src/world/avery/averyFloor'
import { campusRoom } from '../src/interiors/campusRooms'
import { roundSet, sides } from '../src/interiors/roomDetails'
import { roomKit } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

const w = 5.7,
  d = 8.55,
  h = 8.1
const spring = 0.39
const contactTint = '#241910'

const kitFor = () => ({ ...roomKit(31514), code: '099', w, d, h, dayPanes: [] })

function recorder() {
  const fills = []
  return {
    fills,
    fillRect(...rect) {
      fills.push([this.fillStyle, ...rect])
    },
  }
}

function paving() {
  const c = recorder()
  averyPaving(c, chamber.r, chamber.r)
  const [grout, ...rest] = c.fills
  // Mottling is translucent, so opaque six-digit tints are whole stones.
  return { fills: c.fills, grout, stones: rest.filter(([tint]) => tint.length === 7) }
}

function hearth() {
  const boxes = []
  const k = kitFor()
  averyHearth({
    ...k,
    box(...args) {
      const [x, y, z, width, height, depth, tint, finish = 'matte', , , roll = 0] = args
      boxes.push({ x, y, z: z + d, width, height, depth, tint, finish, roll })
      k.box(...args)
    },
  })
  return { k, boxes }
}

const channels = (tint) => [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16))
const mean = (tint) => channels(tint).reduce((a, b) => a + b) / 3
const radius = ({ x, y }) => Math.hypot(x, y - spring)

function contains(b, x, y, z) {
  const c = Math.cos(b.roll),
    s = Math.sin(b.roll)
  const u = (x - b.x) * c + (y - b.y) * s,
    v = (y - b.y) * c - (x - b.x) * s
  return Math.abs(u) < b.width / 2 && Math.abs(v) < b.height / 2 && Math.abs(z - b.z) < b.depth / 2
}

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

describe('Avery paving', () => {
  it('covers the generic slab joints with half-metre stones and narrow dark grout', () => {
    const { grout, stones } = paving()
    expect(grout.slice(1)).toEqual([-chamber.r, -chamber.r, 2 * chamber.r, 2 * chamber.r])
    const xs = [...new Set(stones.map(([, x]) => x))].sort((a, b) => a - b)
    const zs = [...new Set(stones.map(([, , z]) => z))].sort((a, b) => a - b)
    expect(stones).toHaveLength(xs.length * zs.length)
    for (const line of [xs, zs])
      for (let i = 1; i < line.length; i++) {
        expect(line[i] - line[i - 1]).toBeGreaterThanOrEqual(0.45)
        expect(line[i] - line[i - 1]).toBeLessThanOrEqual(0.55)
      }
    const [, , , width, depth] = stones[0]
    for (const joint of [xs[1] - xs[0] - width, zs[1] - zs[0] - depth]) {
      expect(joint).toBeGreaterThan(0.0029)
      expect(joint).toBeLessThan(0.0031)
    }
    for (const [tint] of stones) expect(mean(tint) - mean(grout[0])).toBeGreaterThan(26)
  })

  it('mixes dark, desaturated stones without a repeating stripe', () => {
    const { stones } = paving()
    const tints = new Set(stones.map(([tint]) => tint))
    expect(tints.size).toBeGreaterThanOrEqual(6)
    for (const tint of tints) {
      const rgb = channels(tint)
      expect(Math.max(...rgb) - Math.min(...rgb)).toBeLessThanOrEqual(28)
      expect(mean(tint)).toBeLessThan(115)
    }
    const at = new Map(stones.map(([tint, x, z]) => [`${x},${z}`, tint]))
    const xs = [...new Set(stones.map(([, x]) => x))]
    const zs = [...new Set(stones.map(([, , z]) => z))]
    let same = 0
    for (const z of zs)
      for (let i = 1; i < xs.length; i++)
        same += at.get(`${xs[i]},${z}`) === at.get(`${xs[i - 1]},${z}`)
    expect(same / stones.length).toBeLessThan(0.33)
  })

  it('paints the same floor on every visit and keeps all fills in the room', () => {
    const { fills } = paving()
    expect(paving().fills).toEqual(fills)
    for (const [, x, z, width, depth] of fills) {
      expect(x).toBeGreaterThanOrEqual(-w - 1e-6)
      expect(z).toBeGreaterThanOrEqual(-d - 1e-6)
      expect(x + width).toBeLessThanOrEqual(w + 1e-6)
      expect(z + depth).toBeLessThanOrEqual(d + 1e-6)
    }
  })

  it('leaves the furniture contact shadows above the stone', () => {
    const canvases = []
    const { createElement } = document
    vi.stubGlobal('document', {
      createElement() {
        const canvas = createElement()
        const c = canvas.getContext('2d')
        const fills = []
        c.fillRect = (...rect) => fills.push([c.fillStyle, ...rect])
        canvases.push({ canvas, fills })
        return canvas
      },
    })
    const room = campusRoom('099')
    const { grout, stones } = paving()
    const isGrout = (fill) => JSON.stringify(fill) === JSON.stringify(grout)
    const { fills } = canvases.find((entry) => entry.fills.some(isGrout))
    const tints = fills.map(([tint]) => tint)
    const base = fills.findIndex(isGrout)
    const lastStone = Math.max(
      ...[...new Set(stones.map(([tint]) => tint))].map((tint) => tints.lastIndexOf(tint)),
    )
    expect(base).toBeGreaterThan(tints.lastIndexOf('#261c0d32'))
    expect(lastStone).toBeGreaterThan(base)
    expect(tints.indexOf(contactTint)).toBeGreaterThan(lastStone)
    const k = kitFor()
    avery(k)
    expect(tints.filter((tint) => tint === contactTint)).toHaveLength(2 * k.contacts.length)
    room.dispose()
  })
})

describe('Avery hearth', () => {
  it('nests pale outer stones around a recessed dark lining', () => {
    const { boxes } = hearth()
    const rings = new Map()
    for (const b of boxes.filter(({ roll }) => Math.abs(roll) > 0.01)) {
      const key = radius(b).toFixed(3)
      rings.set(key, [...(rings.get(key) ?? []), b])
    }
    // The keystone in each odd course is upright.
    const crowns = boxes.filter(
      (b) => Math.abs(b.roll) < 0.01 && Math.abs(b.x) < 1e-6 && rings.has(radius(b).toFixed(3)),
    )
    expect(rings.size).toBe(2)
    expect(crowns).toHaveLength(2)
    const [inner, outer] = [...rings.keys()].sort((a, b) => a - b).map((key) => rings.get(key))
    for (const ring of [inner, outer]) {
      const angles = ring.map((b) => Math.atan2(b.y - spring, b.x))
      expect(Math.min(...angles)).toBeLessThan(0.15)
      expect(Math.max(...angles)).toBeGreaterThan(Math.PI - 0.15)
      for (const { tint } of ring) {
        if (ring === inner) expect(mean(tint)).toBeLessThan(100)
        else expect(mean(tint)).toBeGreaterThan(155)
      }
    }
    const face = (b) => b.z + b.depth / 2
    expect(Math.min(...outer.map(face))).toBeGreaterThan(Math.max(...inner.map(face)))
    expect(radius(inner[0]) + inner[0].height / 2).toBeCloseTo(
      radius(outer[0]) - outer[0].height / 2,
      6,
    )
  })

  it('opens onto a dark firebox set behind the arch', () => {
    const { boxes } = hearth()
    for (let x = -0.75; x <= 0.76; x += 0.15)
      for (let y = 0.37; y < 2; y += 0.1) {
        if (y > spring && Math.hypot(x, y - spring) > 0.8) continue
        for (let z = 0.36; z < 1.3; z += 0.06)
          expect(boxes.some((b) => contains(b, x, y, z))).toBe(false)
        const back = boxes.find((b) => contains(b, x, y, 0.32))
        expect(mean(back.tint)).toBeLessThan(50)
      }
  })

  it('raises a tiled hearth inside its original footprint', () => {
    const { boxes } = hearth()
    const tiles = boxes.filter((b) => b.z > 1 && b.y + b.height / 2 < 0.33 && b.width < 0.55)
    expect(tiles.length).toBeGreaterThanOrEqual(18)
    expect(Math.max(...tiles.map((b) => b.y + b.height / 2))).toBeCloseTo(0.32, 6)
    for (const b of boxes.filter(({ y }) => y < 0.33)) {
      expect(b.z + b.depth / 2).toBeLessThanOrEqual(1.33)
      expect(Math.abs(b.x) + b.width / 2).toBeLessThanOrEqual(2.18 + 1e-6)
    }
  })

  it('uses the shared box batch and repeats exactly', () => {
    const { k, boxes } = hearth()
    expect(hearth().boxes).toEqual(boxes)
    expect(new Set(boxes.map(({ finish }) => finish))).toEqual(new Set(['matte']))
    expect(k.assembly.children).toHaveLength(0)
    k.finish()
    expect(k.assembly.children.map(({ name }) => name)).toEqual(['box matte'])
  })
})

describe('Avery layout', () => {
  it('keeps every seat in its original order and place', () => {
    const k = kitFor(),
      original = kitFor()
    const features = avery(k)
    for (const s of sides)
      for (const z of [-6.87, -2.86, 1.17, 5.2])
        roundSet(original, s * 3.15, z, 1.14, 4, '#c29260', '#a56434', true)
    expect(original.seats.length).toBeGreaterThan(0)
    expect(k.seats.slice(0, 32)).toEqual(original.seats)
    expect(k.seats).toHaveLength(66)
    expect(features.spawn).toEqual({ x: -0.64, z: 5.22, yaw: 0.21, pitch: 0.124 })
  })

  it('keeps the hearth collision and contact shadow', () => {
    const { k } = hearth()
    expect(k.contacts).toEqual([[0, -d + 0.664, 4.36, 1.33, 0.36, 0]])
    const front = -d + 0.664 + 1.33 / 2 + 0.23
    expect(k.blocked(0, front - 0.01)).toBe(true)
    expect(k.blocked(0, front + 0.01)).toBe(false)
    expect(k.blocked(2.4, -d + 0.7)).toBe(true)
    expect(k.blocked(2.42, -d + 0.7)).toBe(false)
  })
})

it('keeps the light breast plain below the upper clock without a second black screen', () => {
  const { boxes } = hearth()
  for (const x of [-1.63, -0.12, 1.67]) {
    const front = boxes.filter((b) => contains(b, x, 3.47, 0.92)).at(-1)
    expect(mean(front.tint)).toBeGreaterThan(182)
  }
  expect(boxes.some((b) => b.y > 2.9 && b.z > 0.86 && b.width > 1 && mean(b.tint) < 75)).toBe(false)
})

it('keeps the opening low over the hearth and the outer stonework pale', () => {
  const { boxes } = hearth()
  const arch = boxes.filter((b) => Math.abs(b.roll) > 0.01)
  const edge = Math.max(...arch.map((b) => Math.abs(b.x) + b.height / 2))
  const apex = Math.max(...arch.map((b) => b.y + b.height / 2))
  expect((apex - 0.32) / (edge * 2)).toBeLessThan(0.55)
  const outer = arch.filter((b) => Math.abs(b.x) > edge - 0.25)
  expect(Math.min(...outer.map((b) => mean(b.tint)))).toBeGreaterThan(155)
})
