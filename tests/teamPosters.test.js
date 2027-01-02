import { afterEach, expect, test, vi } from 'vitest'
import { teamPosters } from '../src/world/braun/braunFinish'

afterEach(() => vi.unstubAllGlobals())

// Only the simple calls the posters need. Text and images are absent.
function paint() {
  const canvases = []
  vi.stubGlobal('document', {
    createElement() {
      const rects = [],
        discs = []
      const context = {
        fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: this.fillStyle }) },
        beginPath() {},
        arc(x, y, r) { this.head = { x, y, r } },
        fill() { discs.push({ ...this.head, color: this.fillStyle }) },
      }
      const canvas = { getContext: () => context, rects, discs }
      canvases.push(canvas)
      return canvas
    },
  })
  const texture = teamPosters()
  texture.dispose()
  return { canvases, ...texture.image }
}

const uniforms = ['#d96532', '#8b8e91', '#202b4c', '#efe2c4']
const posters = (rects) =>
  Array.from({ length: 7 }, (_, i) => rects.filter((r) => r.x >= i * 173 && r.x < i * 173 + 148))

test('seven off-white posters share the one existing canvas, with thin alternating red accents', () => {
  const { canvases, width, height, rects } = paint()
  expect(canvases).toHaveLength(1)
  expect([width, height]).toEqual([1200, 196])
  const sheets = rects.filter((r) => r.w === 148 && r.h === 196)
  expect(sheets.map((r) => r.x)).toEqual([0, 173, 346, 519, 692, 865, 1038])
  for (const [i, poster] of posters(rects).entries()) {
    const red = poster.filter((r) => r.color === '#a9322f')
    expect(red.length).toBeGreaterThan(0)
    for (const r of red) expect(Math.min(r.w, r.h)).toBeLessThanOrEqual(4)
    expect(red.every((r) => (i % 2 ? r.h > r.w : r.w > r.h))).toBe(true)
  }
})

test('uniformed groups sit above two to four dark thumbnails and several fine lines', () => {
  const { rects, discs } = paint()
  const arrangements = new Set(),
    counts = new Set()
  for (const poster of posters(rects)) {
    const players = poster.filter((r) => uniforms.includes(r.color) && r.y < 110)
    expect(players.length).toBeGreaterThanOrEqual(5)
    const thumbs = poster.filter((r) => r.color === '#29242a')
    expect(thumbs.length).toBeGreaterThanOrEqual(2)
    expect(thumbs.length).toBeLessThanOrEqual(4)
    const lines = poster.filter((r) => r.color === '#55505a')
    expect(lines.length).toBeGreaterThanOrEqual(3)
    for (const r of thumbs) expect(r.y).toBeGreaterThan(Math.max(...players.map((p) => p.y + p.h)))
    for (const r of lines) {
      expect(r.h).toBeLessThanOrEqual(3)
      expect(r.y).toBeGreaterThan(thumbs[0].y + thumbs[0].h)
    }
    counts.add(thumbs.length)
    arrangements.add(JSON.stringify(players.map((r) => [r.x - poster[0].x, r.y, r.w, r.h])))
  }
  expect(counts.size).toBeGreaterThan(1)
  expect(arrangements.size).toBeGreaterThanOrEqual(3)
  expect(discs.length).toBeGreaterThan(35)
  for (const color of uniforms) expect(rects.some((r) => r.color === color)).toBe(true)
})

test('the posters paint the same way every time', () => {
  const first = paint(),
    second = paint()
  expect(second.rects).toEqual(first.rects)
  expect(second.discs).toEqual(first.discs)
})
