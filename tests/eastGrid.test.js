import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { lindeCourt } from '../src/world/linde/lindeCourt'

// The patio has its own geometry. Only the wall is under test here.
vi.mock('../src/world/linde/lindePatio', () => ({ lindePatio() {} }))

const source = readFileSync(new URL('../src/materials/detail.js', import.meta.url), 'utf8')
const orange = '#a55030', wall = '#ede2d3', base = 2

// A stand-in for the footprint, with the portal midway between two bays.
const south = 161.15, len = 36.9
const eastPos = (u, y, d) => [-147.12 + d, base + y, south - u]
const northPos = (u, y, d) => [-170 + u, base + y, 127 - d]

function build(pos, length) {
  const parts = []
  const add = (kind, u, y, w, h, front, color) => parts.push({
    kind, front, color, y: [y - h / 2, y + h / 2], z: [south - u - w / 2, south - u + w / 2],
  })
  const plane = (l, y, w, h, d, color) => add('plane', l + w / 2, y + h / 2, w, h, d, color)
  const wallBox = (u, y, w, h, d, depth, color) => add('box', u, y, w, h, d + depth / 2, color)
  const b = { quad() {}, vertex() {}, fine: draw => draw() }
  expect(lindeCourt(b, { base, h: 13 }, length, plane, wallBox, pos)).toBe(true)
  return parts
}

const middle = ([a, b]) => (a + b) / 2
const meets = (a, b) => a[0] < b[1] && b[0] < a[1]
const overlaps = (part, parts) => parts.filter(other =>
  other !== part && other.color !== wall && meets(part.z, other.z) && meets(part.y, other.y))

function plaques() {
  const parts = build(eastPos, len)
  const at = z => parts.filter(p => p.kind === 'box' && Math.abs(middle(p.z) - z) < .02 && p.y[1] - p.y[0] < 1)
  return { parts, dark: at(135.6), bright: at(138.45) }
}

test('a dark plaque hangs clear of the casements', () => {
  const { parts, dark } = plaques()
  expect(dark).toHaveLength(1)
  const channels = dark[0].color.match(/\w\w/g).map(c => parseInt(c, 16))
  expect(Math.max(...channels)).toBeLessThan(80)
  expect(overlaps(dark[0], parts)).toEqual([])
})

test('one orange panel sits below the nearer lamp', () => {
  const { parts, bright } = plaques()
  expect(bright).toHaveLength(1)
  expect(bright[0].color).toBe(orange)
  expect(parts.filter(p => p.color === orange)).toHaveLength(1)
  expect(overlaps(bright[0], parts)).toEqual([])
  const glass = parts.find(p => p.color === '#fff3cf' && Math.abs(middle(p.z) - 138.6) < .02)
  expect(meets(bright[0].z, glass.z)).toBe(true)
  expect(bright[0].y[1]).toBeLessThan(glass.y[0])
})

test('the plaques stay shallow and leave the north door alone', () => {
  const { dark, bright } = plaques()
  for (const { front } of [...dark, ...bright]) {
    expect(front).toBeGreaterThan(.02)
    expect(front).toBeLessThan(.1)
  }
  expect(build(northPos, 20).filter(p => p.color === orange)).toHaveLength(1)
})

const branch = source.slice(source.indexOf('}else if(lindeCrossing || linde'), source.indexOf('}else if(brick){'))

test('the strip is confined to its envelope on the Linde terrace', () => {
  const box = branch.match(/if\(x>= (\S+) && x<= (\S+) && z>=(\S+) && z<=([\d.]+)\)/)
  expect(box.slice(1).map(Number)).toEqual([-147.04, -146.24, 133, 137.8])
  // One definition and one call, inside the fired clay branch.
  expect(source.match(/lindePanels\(/g)).toHaveLength(2)
  expect(branch).toContain('lindePanels(')
})

test('the grid lines converge to their average instead of aliasing', () => {
  // Run the scalar shader helper itself.
  const [, body] = source.match(/float lindeLine\(float t,float span,float w\)\{([^}]+)\}/)
  const run = new Function('t', 'span', 'w', 'floor', 'min', 'fract', body.replace(/float /g, 'let '))
  const line = (t, span, w) => run(t, span, w, Math.floor, Math.min, v => v - Math.floor(v))
  for (const t of [0, 1, 7]) expect(line(t, .12, .005)).toBeCloseTo(1)
  for (const t of [.5, 3.3, 6.8]) expect(line(t, .12, .005)).toBeCloseTo(0)
  for (let t = 0; t < 8; t += .13) {
    expect(line(t, .12, 1)).toBeCloseTo(.12)
    expect(Math.abs(line(t, .12, 9.4) - .12)).toBeLessThan(.015)
  }
})
