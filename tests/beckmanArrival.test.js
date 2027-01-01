import { expect, test } from 'vitest'
import { coveredPatios } from '../src/world/beckman/coveredPatios'
import { isWindow, reflects } from '../src/materials/glazing'
import { stepIndex } from '../src/gameplay/stairs'

function patios(dir) {
  const boxes = [], faces = [], steps = stepIndex()
  const mesh = {
    steps,
    tread: steps.add,
    box: (...args) => boxes.push(args),
    quad: (...args) => faces.push(args),
  }
  coveredPatios(mesh, 0.41, () => 0, dir)
  const flight = steps.landings.find(({ dz }) => dz === dir)
  return { boxes, faces, steps, flight }
}

test('the two pool-side entrances have nine-light casements on either side of the door', () => {
  for (const dir of [-1, 1]) {
    const { faces, flight } = patios(dir)
    const lights = faces.filter(([a, b, , d, color]) =>
      isWindow(reflects(color)) && Math.abs(b[0] - a[0]) < 0.5 && d[1] - a[1] < 0.5)
    expect(lights).toHaveLength(18)
    for (const side of [-1, 1]) {
      const panes = lights.filter(([a]) => (a[0] - flight.x) * side > 1.8)
      expect(panes).toHaveLength(9)
      expect(new Set(panes.map(([a]) => a[0])).size).toBe(3)
      expect(new Set(panes.map(([a]) => a[1])).size).toBe(3)
      for (const [a, b] of panes) {
        expect(Math.sign(b[0] - a[0])).toBe(-dir)
        expect((a[2] - flight.z) * dir).toBeGreaterThan(flight.length + 2)
      }
    }
  }
})

test('the east stair divider has open spans but stops bikes and cameras between posts', () => {
  for (const dir of [-1, 1]) {
    const { boxes, steps, flight } = patios(dir)
    const { x, z, length } = flight
    const posts = boxes.filter(([X, , Z, w, h]) =>
      X === x && w < 0.05 && h > 0.9 && Math.abs(Z - z) <= length + 0.001)
    expect(posts).toHaveLength(4)
    for (let j = 1; j < 20; j++) {
      const t = j / 20, Z = z + dir * t * length
      expect(steps.blocked(x, Z, 0.28)).toBe(true)
      expect(steps.solids.hits(x, Z, 0.04, t + 0.69, t + 0.75)).toBe(true)
      expect(steps.solids.hits(x, Z, 0.04, t + 1.28, t + 1.35)).toBe(false)
      for (const lane of [-1, 1]) {
        expect(steps.blocked(x + lane, Z, 0.28)).toBe(false)
        // The shared edge at t = 0.5 supports the higher tread.
        expect(steps.height(x + lane, Z, 0)).toBeCloseTo((Math.floor(t * 6) + 1) / 6)
      }
    }
  }
})

test('tile faces wrap down the east risers while the side walls stay exposed', () => {
  for (const dir of [-1, 1]) {
    const { boxes, faces, flight } = patios(dir)
    const caps = boxes.filter(([x, , , w, , d]) =>
      x === flight.x && w > flight.width && d < 0.4)
    const risers = faces.filter(([a, b, , d]) =>
      (b[0] - a[0]) * -dir > flight.width - 0.05 && d[1] > a[1] && d[1] <= 1)
    expect(caps).toHaveLength(6)
    expect(risers).toHaveLength(caps.length)
    for (const [i, [a, , , d, color]] of risers.entries()) {
      expect((a[2] - flight.z) * dir).toBeCloseTo(i * flight.length / 6, 1)
      expect(a[1]).toBeCloseTo(i / 6, 1)
      expect(d[1]).toBeGreaterThan((i + 1) / 6 - 0.06)
      expect(color).toBe(caps[i][6])
    }
  }
})
