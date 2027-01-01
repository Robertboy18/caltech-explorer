import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { court } from '../src/world/braun/braunCourt'
import { gym } from '../src/world/braun/braunGym'
import { stubRoomCanvas } from './roomCanvas'

const { halfWidth: W, center: C } = court

// Arial Bold advance widths in ems, for the glyphs on the two boards.
const advance = {
  A: 0.722, C: 0.722, D: 0.722, I: 0.278, N: 0.722, S: 0.667,
  i: 0.278, n: 0.611, o: 0.611, s: 0.556, v: 0.556, ' ': 0.278,
}
const textWidth = ({ text, size }) => [...text].reduce((sum, c) => sum + advance[c] * size, 0)

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

// Record the flat fills and lettering painted onto each canvas.
function recordCanvas() {
  stubRoomCanvas()
  const plain = document.createElement.bind(document)
  vi.stubGlobal('document', {
    createElement(tag) {
      const canvas = plain(tag)
      const ctx = canvas.getContext('2d')
      ctx.closePath = ctx.strokeRect = ctx.setLineDash = () => {}
      canvas.rects = []
      canvas.words = []
      ctx.fillRect = (x, y, w, h) => canvas.rects.push({ x, y, w, h, color: ctx.fillStyle })
      ctx.fillText = (text, x, y) =>
        canvas.words.push({
          text,
          x,
          y,
          color: ctx.fillStyle,
          align: ctx.textAlign,
          size: Number(/([\d.]+)px/.exec(ctx.font)[1]),
        })
      return canvas
    },
  })
}

// The colour behind a word is the last fill covering its middle.
function backing(canvas, word) {
  const y = word.y - word.size * 0.36
  return canvas.rects.findLast(
    (r) => word.x >= r.x && word.x <= r.x + r.w && y >= r.y && y <= r.y + r.h,
  ).color
}

describe('Braun spectator wall boards', () => {
  let room
  beforeAll(() => {
    recordCanvas()
    room = gym()
  })
  afterAll(() => {
    room?.dispose()
    vi.unstubAllGlobals()
  })

  function panels(width, height) {
    const found = []
    room.scene.traverse((o) => {
      const p = o.geometry?.parameters
      if (o.geometry?.type === 'PlaneGeometry' && p.width === width && p.height === height)
        found.push(o)
    })
    return found
  }
  function board(width, height, u) {
    const found = panels(width, height)
    expect(found).toHaveLength(1)
    const [mesh] = found
    expect(mesh.position.x).toBeCloseTo(W - 0.081)
    expect(mesh.position.y).toBeCloseTo(3.681)
    // Seen from the court, facing this wall, +z is to the right.
    expect(mesh.position.z).toBeCloseTo(C + u)
    expect(mesh.rotation.y).toBeCloseTo(-Math.PI / 2)
    const canvas = mesh.material.map.image
    // Square texture pixels keep the lettering from stretching.
    expect(canvas.width / canvas.height / (width / height)).toBeCloseTo(1, 2)
    for (const word of canvas.words) {
      expect(word.align).toBe('center')
      expect(word.x - textWidth(word) / 2).toBeGreaterThanOrEqual(8)
      expect(word.x + textWidth(word) / 2).toBeLessThanOrEqual(canvas.width - 8)
      expect(word.y - word.size * 0.72).toBeGreaterThanOrEqual(8)
      expect(word.y).toBeLessThanOrEqual(canvas.height - 8)
      expect(word.size).toBeGreaterThanOrEqual(36)
      expect(contrast(word.color, backing(canvas, word))).toBeGreaterThanOrEqual(4.5)
    }
    return canvas
  }

  it('hangs an ivory plaque with a blue SCIAC field, white lettering and a thin underline on the left', () => {
    const canvas = board(1.05, 0.42, -1.754)
    expect(canvas.words.map((w) => w.text)).toEqual(['SCIAC'])
    const [word] = canvas.words
    const [plaque, field, underline] = canvas.rects
    expect(luminance(plaque.color)).toBeGreaterThan(0.7)
    expect(luminance(field.color)).toBeLessThan(0.05)
    expect(backing(canvas,word)).toBe(field.color)
    expect(luminance(word.color)).toBeGreaterThan(.7)
    expect(underline.y).toBeGreaterThan(word.y)
    expect(underline.h).toBeLessThanOrEqual(canvas.height * 0.05)
    expect(underline.w).toBeGreaterThanOrEqual(textWidth(word) * 0.9)
  })

  it('hangs a near-square dark NCAA Division III sign on the right', () => {
    const canvas = board(1, 1.1, 1.754)
    expect(canvas.words.map((w) => w.text)).toEqual(['NCAA', 'Division III'])
    const [ncaa, division] = canvas.words
    const [ground, field] = canvas.rects
    expect(luminance(ground.color)).toBeLessThan(0.03)
    expect(backing(canvas, ncaa)).toBe(field.color)
    expect(backing(canvas, division)).toBe(ground.color)
    expect(division.y - division.size * 0.72).toBeGreaterThan(field.y + field.h)
  })

  it('keeps the central emblem where it was', () => {
    const [emblem] = panels(2.113, 1.811)
    expect(emblem.position.x).toBeCloseTo(W - 0.089)
    expect(emblem.position.y).toBeCloseTo(5.002)
    expect(emblem.position.z).toBeCloseTo(C)
  })
})
