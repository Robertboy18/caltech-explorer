import { describe, expect, it } from 'vitest'
import { churchFront } from '../src/world/chemistry/chemistry'
import { streetFace } from '../src/world/wilson/wilsonLabs'

const edge = 4.05,
  silver = '#b1b6b4',
  glass = '#243440',
  stone = '#aaa79e'

// Record face-local geometry: pos keeps (u, v, depth) as given.
function record(draw) {
  const planes = [],
    boxes = [],
    quads = [],
    solids = []
  const b = {
    quad: (p, q, r, s) => quads.push([p, q, r, s]),
    box: (...args) => solids.push(args),
  }
  const plane = (u, v, w, h, d, color) => planes.push({ u, v, w, h, d, color })
  const box = (u, v, w, h, d, t, color) => boxes.push({ u, v, w, h, d, t, color })
  const pos = (u, v, d) => [u, v, d]
  const result = draw(b, plane, box, pos)
  return { result, planes, boxes, quads, solids }
}

const street = (i, len) =>
  record((b, plane, box, pos) =>
    streetFace(b, { code: '029', h: 12, base: 0 }, i, len, plane, box, pos, () => 0),
  )

const leaves = ({ planes }) => planes.filter((p) => p.color === glass && p.v === 0 && p.w === 2)
const transom = ({ planes }) => planes.find((p) => p.color === glass && p.w === 4 && p.v > 2)

describe('Church west entrance', () => {
  const west = street(5, edge)

  it('has four glazed leaves with frames, bars and kickplates', () => {
    expect(west.result).toBe(true)
    expect(leaves(west).map((p) => p.h)).toEqual([2.27, 2.27])
    expect(west.boxes.filter((p) => p.color === silver && p.h === 2.27)).toHaveLength(5)
    expect(west.boxes.filter((p) => p.color === silver && p.w === 0.92)).toHaveLength(4)
    expect(west.planes.filter((p) => p.color === silver && p.v === 0 && p.h === 0.26)).toHaveLength(
      4,
    )
  })

  it('sits a 4.9m screened transom directly on the doors', () => {
    expect(transom(west)).toMatchObject({ v: 2.27, h: 4.9 })
    // Four panes by five rows.
    expect(west.planes.filter((p) => p.color === silver && p.h === 4.9)).toHaveLength(3)
    expect(west.planes.filter((p) => p.color === silver && p.w === 4)).toHaveLength(4)
    // Long diagonals spanning six diamond columns by five rows.
    expect(west.quads).toHaveLength(28)
    for (const [, v] of west.quads.flat()) {
      expect(v).toBeGreaterThan(2.25)
      expect(v).toBeLessThan(7.19)
    }
  })

  it('closes the head with a short trim stone', () => {
    const trim = west.boxes.filter((p) => p.color === stone)
    expect(trim).toHaveLength(1)
    expect(trim[0].v - trim[0].h / 2).toBeCloseTo(7.17)
    expect(trim[0].w).toBe(edge)
  })

  it('stays within the edge and keeps the wall', () => {
    const spans = [
      ...west.planes.map((p) => [p.u, p.u + p.w]),
      ...west.boxes.map((p) => [p.u - p.w / 2, p.u + p.w / 2]),
      ...west.quads.flat().map(([u]) => [u, u]),
    ]
    for (const [left, right] of spans) {
      expect(left).toBeGreaterThanOrEqual(-1e-9)
      expect(right).toBeLessThanOrEqual(edge + 1e-9)
    }
    expect(west.planes[0]).toMatchObject({ u: 0, v: -4, w: edge, h: 16 })
    expect(west.solids).toHaveLength(0)
  })
})

describe('Church north entrance', () => {
  it('is bypassed by the street facades', () => {
    const north = street(0, 20)
    expect(north.result).toBe(false)
    expect([...north.planes, ...north.boxes, ...north.quads, ...north.solids]).toHaveLength(0)
  })

  it('keeps its taller doors, transom and side lattices', () => {
    const north = record((b, plane, box, pos) => churchFront(b, { h: 12 }, 0, 20, plane, box, pos))
    expect(leaves(north).map((p) => p.h)).toEqual([2.38, 2.38])
    expect(transom(north)).toMatchObject({ u: 8, v: 2.38, h: 5.1 })
    expect(north.planes.filter((p) => p.color === glass && p.w === 0.82)).toHaveLength(2)
    expect(north.quads.length).toBeGreaterThan(28)
    for (const side of [-1, 1])
      expect(north.quads.flat().some(([u]) => side * (u - 10) > 4)).toBe(true)
  })
})

it('anchors both ends of every push bar through to the glass', () => {
  const { boxes } = street(5, edge)
  const bars = boxes.filter((p) => p.w === 0.92)
  expect(bars).toHaveLength(4)
  for (const bar of bars)
    for (const sign of [-1, 1])
      expect(
        boxes.some(
          (p) =>
            Math.abs(p.u - bar.u - sign * 0.39) < 0.01 &&
            p.d - p.t / 2 <= 0.065 &&
            p.d + p.t / 2 >= bar.d - bar.t / 2 &&
            p.v === bar.v,
        ),
      ).toBe(true)
})
