import { describe, expect, it } from 'vitest'
import { isWindow, reflects } from '../src/materials/glazing'
import { facadeBay } from '../src/world/houses/facades'

const len = 109.15 - 75.02
const base = 10
const door = { u: 3.664, left: 1.964, right: 5.364 }
const cut = { left: 1.874, right: 5.454 }

function emit(edge = 7, ground = () => base) {
  const planes = [], boxes = [], samples = []
  const pos = (u, v, d) => [-75.02 - u, base + v, 416.24 - d]
  facadeBay(
    {},
    { code: '001', h: 3.36, base },
    len,
    (u, v, w, h, depth, color) => planes.push({ left: u, right: u + w, v, h, depth, color }),
    (u, v, w, h, depth, thick, color) =>
      boxes.push({ left: u - w / 2, right: u + w / 2, v, h, depth, thick, color }),
    pos,
    () => 0.5,
    (x, z) => {
      samples.push([x, z])
      return ground(x, z)
    },
    edge,
  )
  const isWindow = p => Math.abs(p.v - 1.61) < 1e-6 || Math.abs(p.v - 1.678) < 1e-6
  const isTrim = q => Math.abs(q.v - 2.84) < 1e-6
  return {
    samples,
    windows: planes.filter(isWindow),
    trims: boxes.filter(isTrim),
    door: planes.filter(p => !isWindow(p)),
    doorBoxes: boxes.filter(q => !isTrim(q)),
  }
}

const overlaps = q => q.left < cut.right - 1e-6 && q.right > cut.left + 1e-6
const bays = Math.round(len / 2.2)
const span = len / bays

describe('Brown Gym north sliding doorway', () => {
  it('reflects on all four large door lights and keeps the hardware opaque', () => {
    const glass = emit().door.filter(p=>isWindow(reflects(p.color)))
    expect(glass).toHaveLength(4)
    expect(glass.every(p=>p.h>2.3)).toBe(true)
    // Door glazing has no office blinds or white ceiling strips halfway up a leaf.
    expect(new Set(glass.map(p=>reflects(p.color)))).toEqual(new Set([5]))
  })

  it('samples grade in front of the surveyed door center', () => {
    const { samples } = emit()
    expect(samples).toHaveLength(1)
    expect(samples[0][0]).toBeCloseTo(-78.684, 3)
    expect(samples[0][1]).toBeCloseTo(416.06, 3)
  })

  it('removes high glazing and trim only across the door and reveal', () => {
    const { windows, trims } = emit()
    expect([...windows, ...trims].filter(overlaps)).toEqual([])
    expect(Math.max(...trims.filter(q => q.left < door.u).map(q => q.right))).toBeCloseTo(cut.left, 3)
    expect(Math.min(...trims.filter(q => q.right > door.u).map(q => q.left))).toBeCloseTo(cut.right, 3)
    // Bays beyond the doorway keep their original size and position.
    const rest = trims.filter(q => q.left > 3 * span - 1e-6)
    expect(rest).toHaveLength(bays - 3)
    rest.forEach((q, i) => {
      expect(q.left).toBeCloseTo((i + 3) * span, 6)
      expect(q.right).toBeCloseTo((i + 4) * span, 6)
    })
  })

  it('leaves other edges unchanged', () => {
    const other = emit(9)
    expect(other.windows).toHaveLength(bays * 2)
    expect(other.trims).toHaveLength(bays)
    expect(other.door).toEqual([])
    expect(other.samples).toEqual([])
  })

  it('keeps the doorway within its reveal, height and flush threshold', () => {
    const { door: parts, doorBoxes } = emit()
    expect(doorBoxes).toEqual([])
    expect(Math.min(...parts.map(p => p.left))).toBeCloseTo(cut.left, 3)
    expect(Math.max(...parts.map(p => p.right))).toBeCloseTo(cut.right, 3)
    expect(Math.min(...parts.map(p => p.v))).toBeCloseTo(0, 6)
    expect(Math.max(...parts.map(p => p.v + p.h))).toBeLessThanOrEqual(2.55)
    const threshold = parts.filter(p => p.h <= 0.03 + 1e-6)
    expect(threshold).toHaveLength(1)
    expect(threshold[0].v).toBeCloseTo(0, 6)
  })

  it('has overlapping moving leaves with kicks, bars and red strips', () => {
    const { door: parts } = emit()
    const kicks = parts.filter(p => Math.abs(p.h - 0.25) < 1e-6)
    const bars = parts.filter(p => Math.abs(p.h - 0.19) < 1e-6)
    const strips = parts.filter(p => p.color === '#7c2a2a')
    expect(kicks).toHaveLength(4)
    expect(bars).toHaveLength(2)
    expect(strips).toHaveLength(2)
    for (const bar of bars) expect(bar.v + bar.h / 2).toBeCloseTo(1, 6)
    expect(bars[0].right).toBeGreaterThan(bars[1].left)
    expect(Math.abs(bars[0].depth - bars[1].depth)).toBeGreaterThan(0.02)
  })

  it('follows shifted grade without moving the high windows', () => {
    const level = emit(), raised = emit(7, () => base + 0.2)
    expect(raised.windows).toEqual(level.windows)
    expect(raised.trims).toEqual(level.trims)
    expect(raised.door).toHaveLength(level.door.length)
    raised.door.forEach((p, i) => expect(p.v - level.door[i].v).toBeCloseTo(0.2, 6))
  })
})

it('leaves two visible masonry piers and no fragment of a pane beside the sliders',()=>{
  for(const {left,right} of emit().windows){
    expect(right-left).toBeGreaterThan(1.1)
    expect(right<=cut.left-.21 || left>=cut.right+.21).toBe(true)
  }
})
