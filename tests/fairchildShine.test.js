import { afterEach, test, expect, vi } from 'vitest'
import { libraryFloor } from '../src/world/fairchild/fairchildFloor'

// Record the drawing commands rather than rasterizing them.
const log = vi.hoisted(() => ({ ops: [] }))
vi.mock('../src/interiors/roomKit', () => ({
  painted: (w, h, draw) => {
    draw(document.createElement('canvas').getContext('2d'), w, h)
    return null
  },
}))
vi.mock('../src/interiors/roomDetails', () => ({ pool: () => {} }))

afterEach(() => vi.unstubAllGlobals())

function draw(level) {
  log.ops = []
  const context = new Proxy(
    {
      fillRect(x, z, w, d) {
        log.ops.push({ kind: 'rect', x, z, w, d, style: this.fillStyle })
      },
      arc(x, z, r) {
        log.ops.push({ kind: 'arc', x, z, r, style: this.fillStyle })
      },
      lineTo(x, z) {
        log.ops.push({ kind: 'line', x, z, style: this.strokeStyle })
      },
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      createPattern: () => 'weave',
    },
    { get: (target, key) => (key in target ? target[key] : () => {}) },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  const random = vi.fn(() => 0.5)
  libraryFloor({ random, contacts: [], seats: [], scene: { add() {} } }, level, [])
  return { ops: log.ops, draws: random.mock.calls.length }
}

const grit = ['#6b47222e', '#f3d79a38', '#8a6a3c26'],
  glint = ['#fff3cc12', '#fff8e030'],
  plug = ['#6f6a5ccc', '#c4c0b0'],
  kick = ['#2a1a0c24', '#2a1a0c48']
const finish = [...grit, ...glint, ...plug, ...kick]
const styled = (ops, styles) => ops.filter((o) => styles.includes(o.style))

test('the terrazzo has fine irregular grit across the foyer', () => {
  const flecks = styled(draw(1).ops, grit)
  expect(flecks.length).toBeGreaterThan(2000)
  expect(flecks.length).toBeLessThanOrEqual(3600)
  for (const o of flecks) expect(Math.max(o.w, o.d)).toBeLessThanOrEqual(0.05)
  expect(new Set(flecks.map((o) => o.x.toFixed(2))).size).toBeGreaterThan(1000)
})

test('ceiling reflections are long thin rippled lines', () => {
  const lines = styled(draw(1).ops, glint)
  expect(lines.length).toBeGreaterThan(0)
  for (const o of lines) expect(Math.min(o.w, o.d)).toBeLessThanOrEqual(0.14)
  const ripple = lines.filter((o) => Math.abs(o.z + o.d / 2 + 0.715) < 0.1 && Math.abs(o.x) < 1.3)
  expect(new Set(ripple.map((o) => (o.z + o.d / 2).toFixed(3))).size).toBeGreaterThan(2)
})

test('maintenance plugs sit in round metal pairs', () => {
  const rims = styled(draw(1).ops, [plug[0]])
  expect(rims.length).toBeGreaterThan(0)
  expect(rims.length % 2).toBe(0)
  for (let i = 0; i < rims.length; i += 2) {
    expect(rims[i].kind).toBe('arc')
    expect(rims[i + 1].z).toBe(rims[i].z)
    expect(rims[i + 1].x - rims[i].x).toBeLessThan(0.25)
  }
})

test('the finish stays on the foyer floor, under the mats', () => {
  const { ops } = draw(1)
  const marks = styled(ops, finish)
  for (const o of marks) {
    const rx = o.r ?? 0
    expect(o.x - rx).toBeGreaterThanOrEqual(-7.541)
    expect(o.x + (o.w ?? rx)).toBeLessThanOrEqual(7.541)
    expect(o.z - rx).toBeGreaterThanOrEqual(-3.921)
    expect(o.z + (o.d ?? rx)).toBeLessThanOrEqual(4.571)
  }
  const mat = ops.findIndex((o) => o.style === '#404344')
  const landing = ops.findIndex((o) => o.style === '#cfc0a2')
  for (const o of marks) {
    expect(ops.indexOf(o)).toBeLessThan(mat)
    expect(ops.indexOf(o)).toBeLessThan(landing)
  }
})

test('kick edges get contact darkness', () => {
  const marks = styled(draw(1).ops, kick)
  expect(marks.some((o) => o.kind === 'rect')).toBe(true)
  expect(marks.some((o) => o.kind === 'line')).toBe(true)
})

test('the finish is deterministic and leaves the shared random stream alone', () => {
  const first = draw(1)
  expect(draw(1)).toEqual(first)
  expect(first.draws).toBe(draw(2).draws)
})

test.each([0, 2, 3])('floor %i has no foyer finish', (level) => {
  expect(styled(draw(level).ops, finish)).toEqual([])
})
