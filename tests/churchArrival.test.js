import { expect, test } from 'vitest'
import { churchBarrier, churchFront } from '../src/world/chemistry/chemistry'

const panels = [], bars = [], boxes = []
const center = 15.24 / 2
churchFront({ quad: (...a) => bars.push(a) }, { h: 13 }, 0, 15.24,
  (...a) => panels.push(a), (...a) => boxes.push(a), (...a) => a)

// Count the visible crossings, independent of where the strips are joined.
function crossings(h, left, right, slope) {
  const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const xs = []
  for (const [a, b, c, d] of bars) {
    const [x, y] = midpoint(a, d), [u, v] = midpoint(b, c)
    if ((h - y) * slope <= 0 || (v - h) * slope <= 0) continue
    const at = x + (u - x) * (h - y) / (v - y)
    if (at > left && at < right) xs.push(at)
  }
  return xs.sort((a, b) => a - b)
}

test.each([-1, 1])('Church entrance has six crosses across four panes and six rows in each side grille (slope %i)', slope => {
  for (let row = 0; row < 5; row++) {
    const xs = crossings(2.38 + (row + .5) * 5.1 / 5, center - 2, center + 2, slope)
    expect(xs).toHaveLength(6)
    xs.forEach((x, j) => expect(x).toBeCloseTo(center - 2 + (j + .5) * 4 / 6))
  }
  for (const x of [center - 5, center + 5]) {
    for (let row = 0; row < 6; row++) {
      const xs = crossings(1 + (row + .5) * 2.6 / 6, x - .41, x + .41, slope)
      expect(xs).toHaveLength(3)
      expect(xs[1]).toBeCloseTo(x)
    }
  }
})

test('a single pale transom and its framing stay behind the diagonal screen', () => {
  expect(panels.filter(([, y, w, h]) => y > 2.38 && w === 4 && h > .9)).toHaveLength(1)
  const frame = panels.filter(([, , , , d]) => d > .065 && d < .12)
  const uprights = frame.filter(([, , w, h]) => w < .07 && h > 5)
  const rails = frame.filter(([, , w, h]) => w === 4 && h < .07)
  expect(uprights).toHaveLength(3)
  expect(rails).toHaveLength(4)
  uprights.forEach(([x, , w], i) => expect(x + w / 2).toBeCloseTo(center + i - 1))
  rails.forEach(([, y, , h], i) => expect(y + h / 2).toBeCloseTo(2.38 + (i + 1) * 1.02))
})

test('the four glazed leaves have individual lower rails and a single shared central jamb', () => {
  const jambs = boxes.filter(([, y, w, h]) => y === 1.19 && w < .1 && h === 2.38)
  expect(jambs).toHaveLength(5)
  expect(new Set(jambs.map(b => b[0])).size).toBe(5)
  const bases = panels.filter(([, y, w, h, d]) => y === 0 && w > .8 && w < 1 && h > .18 && h < .35 && d > .065)
  expect(bases).toHaveLength(4)
  for (const [x, , w] of bases) {
    for (let z = 4; z <= 8; z += .25)
      expect(churchBarrier(-175.58 - (x + w / 2 - center), z, .52)).toBe(false)
  }
})

test('rack loops stop a wheel while leaving the gaps and central approach open', () => {
  for (const pad of [.22, .52]) for (const side of [-1, 1]) {
    for (const offset of [3.25, 4.61, 5.97]) {
      for (const z of [5.47, 6.27, 7.07]) {
        expect(churchBarrier(-175.58 + side * offset, z, pad)).toBe(true)
        expect(churchBarrier(-175.58 + side * (offset + .68), z, pad)).toBe(false)
      }
      expect(churchBarrier(-175.58 + side * offset, 7.75, pad)).toBe(false)
    }
  }
})

test('three rack loops rise above each screen wall, outside the doorway', () => {
  for (const side of [-1, 1]) {
    const section = boxes.filter(([x]) => (x - center) * side > 2.3)
    const wall = section.find(([, , w, , d]) => w > 5 && d > 3)
    const rails = section.filter(([, , w, h, , d]) => w < .08 && h < .08 && d > 1.5)
    expect(rails).toHaveLength(3)
    for (const [x, h] of rails) {
      expect(h - wall[1] - wall[3] / 2).toBeGreaterThan(.1)
      const uprights = section.filter(([u, , w, , , depth]) => x === u && w < .08 && depth < .08)
      expect(uprights).toHaveLength(2)
      for (const [, y, , height] of uprights) expect(y + height / 2).toBeCloseTo(h)
    }
  }
})
