import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { paintAveryScene } from '../src/world/avery/averyArt'
import { painted } from '../src/interiors/roomKit'
import { stubRoomCanvas } from './roomCanvas'

const W = 768,
  H = 336

// Records every call and style write. Methods the room stub lacks stay
// undefined, so using one fails the test.
function record() {
  const target = document.createElement('canvas').getContext('2d')
  const log = []
  const c = new Proxy(target, {
    get(obj, key) {
      const value = obj[key]
      if (typeof value !== 'function') return value
      return (...args) => {
        log.push([key, ...args])
        const result = value.apply(obj, args)
        if (!result?.addColorStop) return result
        return { addColorStop: (at, color) => log.push(['addColorStop', at, color]) }
      }
    },
    set(obj, key, value) {
      log.push(['set', key, typeof value === 'string' ? value : 'gradient'])
      obj[key] = value
      return true
    },
  })
  paintAveryScene(c)
  return log
}

function hsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    d = max - min,
    l = (max + min) / 2
  const sector = !d
    ? 0
    : max === r
      ? ((g - b) / d + 6) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4
  return { h: sector * 60, s: d ? d / (1 - Math.abs(2 * l - 1)) : 0, l }
}

// The points each drawing call can reach.
function extent([name, ...a]) {
  if (name === 'moveTo' || name === 'lineTo') return [a]
  if (name === 'bezierCurveTo') return [a.slice(0, 2), a.slice(2, 4), a.slice(4, 6)]
  if (name === 'fillRect') return [a.slice(0, 2), [a[0] + a[2], a[1] + a[3]]]
  if (name === 'ellipse' || name === 'arc') {
    const [rx, ry, angle] = name === 'arc' ? [a[2], a[2], 0] : a.slice(2, 5)
    const halfW = Math.hypot(rx * Math.cos(angle), ry * Math.sin(angle))
    const halfH = Math.hypot(rx * Math.sin(angle), ry * Math.cos(angle))
    return [
      [a[0] - halfW, a[1] - halfH],
      [a[0] + halfW, a[1] + halfH],
    ]
  }
  return []
}

describe('Avery street miniature', () => {
  beforeEach(stubRoomCanvas)
  afterEach(() => vi.unstubAllGlobals())

  it('paints a room texture at the mounted size', () => {
    const texture = painted(W, H, paintAveryScene)
    expect([texture.image.width, texture.image.height]).toEqual([W, H])
  })

  it('keeps every mark on the canvas', () => {
    const points = record().flatMap(extent)
    expect(points.length).toBeGreaterThan(0)
    for (const [x, y] of points) {
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(W)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(H)
    }
  })

  it('draws the same picture every time without Math.random', () => {
    const random = vi.spyOn(Math, 'random')
    expect(record()).toEqual(record())
    expect(random).not.toHaveBeenCalled()
    random.mockRestore()
  })

  it('stays within the small mark budget', () => {
    const marks = record().filter(([name]) => name === 'beginPath' || name === 'fillRect')
    expect(marks.length).toBeLessThan(280)
  })

  it('uses the late sun street palette and no lettering', () => {
    const log = record()
    const colors = log
      .map(([name, , value]) => (name === 'set' || name === 'addColorStop' ? value : ''))
      .filter((v) => /^#[0-9a-f]{6}/i.test(v))
      .map(hsl)
    const has = (from, to, minL, maxL) =>
      colors.some(({ h, s, l }) => h >= from && h <= to && s > 0.18 && l >= minL && l <= maxL)
    expect(has(170, 195, 0.45, 0.8)).toBe(true) // turquoise sky
    expect(has(68, 100, 0.3, 0.7)).toBe(true) // lime leaves
    expect(has(44, 60, 0.45, 0.75)).toBe(true) // yellow leaves
    expect(has(35, 55, 0.76, 0.92)).toBe(true) // cream stucco
    expect(has(0, 14, 0.25, 0.48)).toBe(true) // brick red
    expect(has(205, 235, 0.1, 0.3)).toBe(true) // navy glass
    expect(has(10, 24, 0.45, 0.65)).toBe(true) // orange-red awning
    expect(has(255, 310, 0.6, 0.86)).toBe(true) // lilac paving
    expect(has(20, 36, 0.65, 0.85)).toBe(true) // apricot paving
    expect(log.some(([name]) => name === 'fillText')).toBe(false)
  })

  it('balances saved contexts and finishes every path', () => {
    let depth = 0,
      open = false
    for (const [name] of record()) {
      if (name === 'save') depth++
      if (name === 'restore') expect(--depth).toBeGreaterThanOrEqual(0)
      if (name === 'beginPath') {
        expect(open).toBe(false)
        open = true
      }
      if (['moveTo', 'lineTo', 'bezierCurveTo', 'ellipse', 'arc'].includes(name))
        expect(open).toBe(true)
      if (name === 'fill' || name === 'stroke') {
        expect(open).toBe(true)
        open = false
      }
    }
    expect(depth).toBe(0)
    expect(open).toBe(false)
  })
})
