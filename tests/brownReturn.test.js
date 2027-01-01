import { describe, expect, it } from 'vitest'
import { facadeBay } from '../src/world/houses/facades'
import { landing } from '../src/wayfinding/landings'

// Scott Brown Gym, west facing return beside the track (edge 12).
const len = 4.88
const base = 10
const door = { u: 1.59, z: 447.26 }

function emit(ground = () => base) {
  const planes = [], boxes = [], samples = []
  let draws = 0
  const pos = (u, v, d) => [-80.37 + u * .01 / len - d, base + v, 445.67 + u]
  const rect = (u, v, w, h, color) =>
    ({ left: u - w / 2, right: u + w / 2, bottom: v, top: v + h, color })
  facadeBay(
    {},
    { code: '001', h: 3.36, base },
    len,
    (u, v, w, h, depth, color) => planes.push({ ...rect(u + w / 2, v, w, h, color), depth }),
    (u, v, w, h, depth, thick, color) => boxes.push({ ...rect(u, v - h / 2, w, h, color), back:depth-thick/2 }),
    pos,
    () => { draws++; return 0.5 },
    (x, z) => {
      samples.push([x, z])
      return ground(x, z)
    },
    12,
  )
  const isSash = p => Math.abs(p.bottom - 1.61) < 1e-6 || Math.abs(p.bottom - 1.678) < 1e-6
  const isTrim = q => Math.abs((q.bottom + q.top) / 2 - 2.84) < 1e-6
  return {
    samples,
    draws,
    sashes: planes.filter(isSash),
    trims: boxes.filter(isTrim),
    door: planes.filter(p => !isSash(p)),
    hardware: boxes.filter(q => !isTrim(q)),
  }
}

const leafOf = parts => parts.find(p => p.color === '#245587')

describe('Brown Gym trackside return door', () => {
  it('sets one blue leaf at the surveyed offset in a dark recess', () => {
    const { door: parts, hardware } = emit()
    expect(parts.filter(p => p.color === '#245587')).toHaveLength(1)
    const leaf = leafOf(parts)
    expect((leaf.left + leaf.right) / 2).toBeCloseTo(door.u, 6)
    expect(leaf.right - leaf.left).toBeGreaterThan(.9)
    expect(leaf.right - leaf.left).toBeLessThan(1.1)
    expect(parts.some(p => p.color === '#35414c' && p.left < leaf.left && p.right > leaf.right)).toBe(true)
    // Kick plate, pull, two jambs and a head.
    expect(parts).toHaveLength(3)
    expect(hardware).toHaveLength(4)
    const pull = hardware.find(q => q.top - q.bottom < .3 && q.top - q.bottom > .2)
    expect(pull.back).toBeLessThanOrEqual(leaf.depth)
    for (const q of [...parts, ...hardware]) {
      expect(q.left).toBeGreaterThan(.9)
      expect(q.right).toBeLessThan(2.3)
    }
  })

  it('stands on the grade in front of the door', () => {
    const level = emit(), raised = emit(() => base + .2)
    expect(level.samples).toHaveLength(1)
    expect(level.samples[0][0]).toBeLessThan(-80.37)
    expect(level.samples[0][1]).toBeCloseTo(door.z, 2)
    expect(Math.min(...level.door.map(p => p.bottom))).toBeCloseTo(0, 6)
    expect(leafOf(raised.door).bottom - leafOf(level.door).bottom).toBeCloseTo(.2, 6)
    expect(raised.sashes).toEqual(level.sashes)
    expect(raised.trims).toEqual(level.trims)
  })

  it('clears the old sash from the leaf and keeps the other sash and trim', () => {
    const { sashes, trims, door: parts, draws } = emit()
    const leaf = leafOf(parts)
    expect(sashes.filter(p => p.left < leaf.right && p.right > leaf.left)).toEqual([])
    expect(sashes).toHaveLength(2) // Frame and glass of the remaining light.
    expect(sashes[0].left).toBeCloseTo(len / 2 + .12, 6)
    expect(trims).toHaveLength(2)
    expect(draws).toBe(0)
  })

  it('is reached by the west #001 approach', () => {
    const west = landing({ code: '001' }).find(([, label]) => label === 'West entrance')
    const [x, z] = west[0]
    expect(x).toBeLessThan(-80.37)
    expect(Math.abs(z - door.z)).toBeLessThan(.5)
    expect(Math.hypot(x + 80.37, z - door.z)).toBeLessThan(2.5)
  })
})
