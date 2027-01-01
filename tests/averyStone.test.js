import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { averyPaving } from '../src/world/avery/averyFloor'
import { stubRoomCanvas } from './roomCanvas'

const w = 6.5,
  d = 8.55

function paint() {
  const fills = [],
    stamps = [],
    images = []
  const { createElement } = document
  vi.stubGlobal('document', {
    createElement() {
      const canvas = createElement()
      canvas.getContext('2d').putImageData = (image) => images.push(image)
      return canvas
    },
  })
  let at, flip
  averyPaving(
    {
      fillRect(...rect) {
        fills.push([this.fillStyle, ...rect])
      },
      save() {},
      restore() {},
      translate(x, z) {
        at = [x, z]
      },
      scale(x, z) {
        flip = [x, z]
      },
      drawImage(image, ...args) {
        stamps.push({ image, at, flip, source: args.slice(0, 4), target: args.slice(4) })
      },
    },
    w,
    d,
  )
  vi.stubGlobal('document', { createElement })
  const [grout, ...stones] = fills
  return { fills, grout, stones, stamps, images }
}

const channels = (tint) => [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16))
const mean = (tint) => channels(tint).reduce((a, b) => a + b) / 3

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

describe('Avery slate paving', () => {
  it('lays half-metre stones in warm dark grout a few millimetres wide', () => {
    const { grout, stones } = paint()
    expect(grout.slice(1)).toEqual([-w, -d, 2 * w, 2 * d])
    const [r, g, b] = channels(grout[0])
    expect(r).toBeGreaterThan(b)
    expect(g).toBeGreaterThanOrEqual(b)
    for (const [tint] of stones) expect(mean(grout[0])).toBeLessThan(mean(tint))
    for (const axis of [1, 2]) {
      const lines = [...new Set(stones.map((stone) => stone[axis]))].sort((a, z) => a - z)
      for (let i = 1; i < lines.length; i++) {
        const pitch = lines[i] - lines[i - 1]
        expect(pitch).toBeGreaterThanOrEqual(0.45)
        expect(pitch).toBeLessThanOrEqual(0.55)
        const joint = pitch - stones[0][axis + 2]
        expect(joint).toBeGreaterThanOrEqual(0.002 - 1e-9)
        expect(joint).toBeLessThanOrEqual(0.004 + 1e-9)
      }
    }
  })

  it('keeps the stone colours dark and muted', () => {
    const tints = new Set(paint().stones.map(([tint]) => tint))
    expect(tints.size).toBeGreaterThanOrEqual(8)
    for (const tint of tints) {
      expect(Math.max(...channels(tint)) - Math.min(...channels(tint))).toBeLessThanOrEqual(28)
      expect(mean(tint)).toBeLessThan(115)
    }
  })

  it('mottles every stone once from a varied part of one texture', () => {
    const { stones, stamps, images } = paint()
    expect(images).toHaveLength(1)
    expect(stamps).toHaveLength(stones.length)
    expect(new Set(stamps.map(({ image }) => image)).size).toBe(1)
    stamps.forEach(({ at, source, target }, i) => {
      const [, x, z, width, depth] = stones[i]
      expect(at[0]).toBeCloseTo(x + width / 2, 6)
      expect(at[1]).toBeCloseTo(z + depth / 2, 6)
      expect(target).toEqual([-width / 2, -depth / 2, width, depth])
      const [sx, sy, sw, sh] = source
      expect(Math.min(sx, sy)).toBeGreaterThanOrEqual(0)
      expect(sx + sw).toBeLessThanOrEqual(images[0].data.length ** 0.5 / 2)
      expect(sy + sh).toBeLessThanOrEqual(images[0].data.length ** 0.5 / 2)
    })
    const crops = new Set(stamps.map(({ source, flip }) => `${source},${flip}`))
    expect(crops.size).toBeGreaterThan(stamps.length * 0.98)
  })

  it('layers both lighter and darker translucent mineral in the texture', () => {
    const { data } = paint().images[0]
    const alphas = new Set(),
      reds = []
    for (let i = 0; i < data.length; i += 4) {
      alphas.add(data[i + 3])
      reds.push(data[i])
    }
    expect(alphas.size).toBeGreaterThan(40)
    expect(Math.max(...alphas)).toBeLessThanOrEqual(110)
    expect(reds.some((red) => red < 50)).toBe(true)
    expect(reds.some((red) => red > 100)).toBe(true)
  })

  it('paints the same floor on every visit', () => {
    const first = paint(),
      second = paint()
    expect(second.fills).toEqual(first.fills)
    expect(second.stamps.map(({ source, flip }) => [source, flip])).toEqual(
      first.stamps.map(({ source, flip }) => [source, flip]),
    )
    expect(second.images[0].data).toEqual(first.images[0].data)
  })

  it('still lays the flat stones on a context that cannot draw images', () => {
    const fills = []
    averyPaving({ fillRect: (...rect) => fills.push(rect) }, w, d)
    expect(fills).toHaveLength(paint().fills.length)
  })
})
