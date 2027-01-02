import { describe, expect, it, vi } from 'vitest'
import { reflects, isWindow } from '../src/materials/glazing'
import { calderBridge } from '../src/world/chemistry/calder'

vi.mock('../src/world/chemistry/calderRelief', () => ({ calderRelief: () => {} }))

const base = 10
const boxes = []
calderBridge(
  {
    box: (x, y, z, w, h, d, c) => boxes.push({ x, y: y - base, z, w, h, d, c }),
    quad: () => {},
  },
  { code: '030', base, h: 15 },
)

const doors = [-108.06, -117.46]
const silver = '#c6c8c4'
const near = (a, b) => Math.abs(a - b) < 1e-6
const north = (x) => boxes.filter((q) => Math.abs(q.x - x) < 1.04 && q.z < 19.24 && q.y < 3)

describe('Calder north doors', () => {
  it.each(doors)('hangs silver loop pulls on both leaves at %s', (x) => {
    const grips = north(x).filter((q) => q.c === silver && near(q.h, 0.3))
    expect(grips).toHaveLength(2)
    for (const grip of grips) expect(grip.y).toBeCloseTo(1.1)
    expect((grips[0].x + grips[1].x) / 2).toBeCloseTo(x)
  })

  it.each(doors)('glazes one continuous transom over the pair at %s', (x) => {
    const transoms = north(x).filter((q) => near(q.x, x) && q.w > 1.8 && q.y > 2)
    expect(transoms).toHaveLength(1)
    expect(transoms[0].h / 2.815).toBeCloseTo(0.29)
    expect(isWindow(reflects(transoms[0].c))).toBe(true)
    expect(north(x).filter(p => isWindow(reflects(p.c)) && p.h>1.5)).toHaveLength(2)
  })

  it.each([-109.36, -116.16])('backs a plaque on the inner jamb at %s', (x) => {
    const plaques = boxes.filter((q) => near(q.x, x) && near(q.y, 1.8))
    expect(plaques).toHaveLength(1)
    expect(plaques[0].w).toBeCloseTo(0.39)
    expect(plaques[0].h).toBeCloseTo(0.13)
    expect(plaques[0].z - plaques[0].d / 2).toBeCloseTo(19.23)
    // Embedded in the pier face at z 19.26, so the two never share a plane.
    expect(plaques[0].z + plaques[0].d / 2).toBeGreaterThan(19.26)
  })

  it.each(doors)('keeps the south pair at %s unchanged', (x) => {
    const south = boxes.filter((q) => Math.abs(q.x - x) < 1.04 && near(q.z, 27.16))
    expect(south.map((q) => [+(q.x - x).toFixed(9), +q.y.toFixed(9), q.w, q.h, q.d, q.c])).toEqual([
      [expect.closeTo(0, 9), 1.35, 2.06, 2.93, 0.13, '#3c3633'],
      [-0.47, 1.42, 0.83, 2.55, 0.15, '#526070'],
      [0.47, 1.42, 0.83, 2.55, 0.15, '#526070'],
    ])
  })
})
