import { describe, expect, it } from 'vitest'
import { jorgensen } from '../src/world/jorgensen/jorgensen'

// Record boxes in the entrance facade's local coordinates.
function record() {
  const boxes = []
  const builder = {
    contacts: undefined,
    box: (x, v, z, w, h, d, c) =>
      boxes.push({ u: x - 131.78, v, r: z + 31.58, w, h, d, c }),
  }
  const b = new Proxy(builder, {
    get: (target, key) => (key in target ? target[key] : () => {}),
  })
  jorgensen(b, { quad() {} }, { base: 0 }, () => 0)
  return boxes.filter((p) => Math.abs(p.r + 1.4) < 0.11)
}

describe('Jorgensen recessed entrance', () => {
  const boxes = record()

  it('has two framed double doors between a solid post and jambs', () => {
    const kickplates = boxes.filter((p) => p.h < 0.25 && p.w > 0.9 && p.w < 1.01 && p.v < 0.3)
    expect(kickplates.map((p) => p.u).sort((a, b) => a - b)).toEqual(
      [-1.7, -0.7, 0.7, 1.7].map((u) => expect.closeTo(u)),
    )
    expect(boxes.some((p) => Math.abs(p.u) < 0.001 && p.w === 0.4 && p.h > 2.5)).toBe(true)
    for (const s of [-1, 1])
      expect(boxes.some((p) => Math.abs(p.u - s * 2.24) < 0.001 && p.h > 3)).toBe(true)
  })

  it('staggers two tall pulls at each seam', () => {
    const pulls = boxes.filter((p) => p.w < 0.04 && p.h > 0.8 && p.r > -1.35)
    for (const s of [-1, 1]) {
      const pair = pulls.filter((p) => Math.abs(p.u - s * 1.2) < 0.15)
      expect(pair).toHaveLength(2)
      expect(pair[0].v).not.toBe(pair[1].v)
    }
  })

  it('keeps the dark glazing grid out of the leaves and transom', () => {
    const cutting = boxes.filter(
      (p) => p.c === '#484840' && Math.abs(p.u) < 2.2 && p.v - p.h / 2 < 3.4,
    )
    expect(cutting).toEqual([])
  })
})
