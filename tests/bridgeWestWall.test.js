import { describe, expect, it } from 'vitest'
import { facadeBay } from '../src/world/houses/facades'

// Facilities #033W edge 2, walked from north to south with the path to the west.
const start = [-106.83, 127.34],
  end = [-106.78, 166.41]
const len = Math.hypot(end[0] - start[0], end[1] - start[1])
const height = 13.201,
  base = -0.231,
  belt = 1.48 - base
const glass = '#333842',
  stone = '#aaa79f',
  brass = '#a98a55'
const doorColors = ['#48382f', '#694737', '#4f3528', '#ab8d61']

function draw(edge = 2, code = '033W') {
  const planes = [],
    boxes = [],
    shapes = []
  const b = {
    fine: (draw) => draw(),
    quad: (a, b, c, d, color) => shapes.push({ a, b, c, d, color }),
  }
  let tints = 0
  const pos = (u, v, d) => [
    start[0] + ((end[0] - start[0]) * u) / len - d,
    base + v,
    start[1] + ((end[1] - start[1]) * u) / len,
  ]
  const z = (u) => pos(u, 0, 0)[2]
  const plane = (u, v, w, h, d, color) => planes.push({ z: z(u + w / 2), v, w, h, d, color })
  const box = (u, v, w, h, d, D, color) => boxes.push({ z: z(u), v, w, h, d, D, color })
  const rnd = () => {
    tints++
    return 0.5
  }
  const drawn = facadeBay(
    b,
    { code, h: height, base },
    len,
    plane,
    box,
    pos,
    rnd,
    () => -0.894,
    edge,
  )
  return { drawn, planes, boxes, tints, shapes }
}

const panes = (face) => face.planes.filter((p) => p.color === glass)
const paneAt = (face, z, floor) =>
  panes(face).find((p) => Math.abs(p.z - z) < 0.05 && (p.v < belt ? 0 : p.v < 5 ? 1 : 2) === floor)

// Count the lights from the bars drawn within one sash.
function lights(face, pane) {
  const inside = face.planes.filter(
    (p) =>
      p.d > pane.d &&
      Math.abs(p.z - pane.z) < pane.w / 2 &&
      p.v >= pane.v - 0.001 &&
      p.v < pane.v + pane.h,
  )
  return [
    inside.filter((p) => Math.abs(p.w - 0.043) < 1e-6).length + 1,
    inside.filter((p) => Math.abs(p.h - 0.036) < 1e-6).length + 1,
  ]
}

describe('Bridge west wall', () => {
  it('has no portal and keeps the campus tint sequence', () => {
    const face = draw()
    expect(face.drawn).toBe(true)
    expect(face.tints).toBe(0)
    const all = [...face.planes, ...face.boxes]
    expect(all.filter((p) => doorColors.includes(p.color))).toEqual([])
    // No lintel, canopy or wall interruption in the former door bay.
    expect(all.filter((p) => p.v < belt && p.w > 1.4 && p.w < len - 0.01)).toEqual([])
  })

  it('fills the former door bay to match its neighbors', () => {
    const face = draw()
    expect(panes(face)).toHaveLength(30)
    for (const floor of [0, 1, 2]) {
      const window = paneAt(face, 148.8285, floor)
      expect(window).toBeDefined()
      for (const z of [144.92, 152.74]) {
        const flank = paneAt(face, z, floor)
        expect(flank).toBeDefined()
        for (const key of ['v', 'w', 'h', 'd']) expect(window[key]).toBeCloseTo(flank[key], 6)
      }
    }
  })

  it('divides every lower sash four by three and every upper sash four by five', () => {
    const face = draw()
    for (const pane of panes(face)) expect(lights(face, pane)).toEqual([4, pane.v < belt ? 3 : 5])
  })

  it('keeps the two photographed rows below the projecting lattice ledge', () => {
    const face = draw()
    for (const z of [141.01, 144.92, 148.83, 152.74]) {
      const low = paneAt(face, z, 0),
        tall = paneAt(face, z, 1)
      expect(low.v + base).toBeCloseTo(-0.41, 1)
      expect(low.v + base + low.h).toBeCloseTo(0.68, 1)
      expect(tall.v + base).toBeCloseTo(2.5, 1)
      expect(tall.v + base + tall.h).toBeCloseTo(4.45, 1)
    }
    const ledge = face.boxes.find((p) => Math.abs(p.w - 11.72) < 0.1)
    expect(ledge.v + base).toBeCloseTo(4.95, 1)
    expect(ledge.z).toBeCloseTo(144.92, 1)
    const lights = face.shapes.filter((q) => q.color === '#465569')
    expect(lights.length).toBeGreaterThanOrEqual(6)
    const axes = new Set(lights.map((q) => ((q.a[2] + q.b[2]) / 2).toFixed(2)))
    expect(axes.size).toBe(6)
    for (const center of [141.01, 144.92, 148.83])
      for (const side of [-1, 1])
        expect([...axes].some((z) => Math.abs(Number(z) - center - side * 0.244) < 0.025)).toBe(
          true,
        )
  })

  it('uses one stone plane up to the first belt, behind the sashes', () => {
    const face = draw()
    const finish = face.planes.filter((p) => p.color === stone)
    expect(finish).toHaveLength(1)
    const [wall] = finish
    expect(wall.w).toBeCloseTo(len, 6)
    expect(wall.v).toBeLessThan(0)
    expect(wall.v + wall.h).toBeCloseTo(belt, 6)
    expect(wall.d).toBeGreaterThan(0)
    for (const other of face.planes) if (other !== wall) expect(other.d).toBeGreaterThan(wall.d)
    // The existing trim course covers the change of finish.
    expect(face.boxes.some((p) => p.w > len && Math.abs(p.v - belt) < 1e-6)).toBe(true)
  })

  it('sets one small plaque on clear stone between the windows', () => {
    const face = draw()
    const plaques = face.boxes.filter((p) => p.color === brass)
    expect(plaques).toHaveLength(1)
    const [plaque] = plaques
    expect(plaque.z).toBeCloseTo(146.59, 2)
    expect(plaque.w).toBeCloseTo(0.58, 1)
    expect(plaque.h).toBeCloseTo(0.58, 1)
    expect(plaque.v + base).toBeCloseTo(0.1, 1)
    expect(plaque.v + plaque.h / 2).toBeLessThan(belt)
    // The back is embedded in the stone and the front stands clear of it.
    const wall = face.planes.find((p) => p.color === stone)
    expect(plaque.d - plaque.D / 2).toBeLessThan(wall.d)
    expect(plaque.d + plaque.D / 2).toBeGreaterThan(wall.d)
    for (const z of [144.92, 148.8285]) {
      const pane = paneAt(face, z, 0)
      expect(Math.abs(plaque.z - pane.z)).toBeGreaterThan((plaque.w + pane.w + 0.22) / 2)
    }
  })

  it.each([
    [3, '033W'],
    [2, '033E'],
  ])('leaves edge %i of %s alone', (edge, code) => {
    const face = draw(edge, code)
    const all = [...face.planes, ...face.boxes]
    expect(all.some((p) => p.color === '#694737')).toBe(true)
    expect(all.some((p) => [stone, brass].includes(p.color))).toBe(false)
    for (const pane of panes(face)) expect(lights(face, pane)).toEqual([3, pane.v < belt ? 3 : 4])
  })
})
