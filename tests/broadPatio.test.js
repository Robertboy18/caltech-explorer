import { test, expect } from 'vitest'
import { staticBlock, arrivalBlock } from '../rooms/playfield'
import { broadPatio, metalTable } from '../src/world/grounds/metalTable'
import { broadBarrier, broadTables, broadLawn } from '../src/world/broad/broadCafe'
import { umbrellaOrange, teakFrame, patioTeak } from '../src/world/grounds/commons'

function fixture() {
  const covers = [],
    frames = []
  const b = {
    box(x, y, z, w, h, d, tint) {
      frames.push(tint)
    },
    cyl(x, y, z, r, h, tint) {
      frames.push(tint)
    },
    shape(mesh, x, y, z, w, h, d, tint) {
      covers.push({ mesh, x, y, z, tint })
    },
  }
  return { b, covers, frames }
}

test('both Broad groups have blue shades over pale frames, registered to the patio blockers', () => {
  const { b, covers, frames } = fixture()
  const ground = (x, z) => 1.7 + 0.02 * x + 0.01 * z
  broadPatio(b, ground)
  const shaded = broadTables.filter((t) => t[2])
  expect(covers.map((s) => [s.x, s.z])).toEqual(shaded.map(([x, z]) => [x, z]))
  expect(covers.filter((s) => s.x < -140)).toHaveLength(6)
  expect(new Set(covers.map((s) => s.mesh)).size).toBe(1)
  expect(new Set(covers.map((s) => s.tint))).toEqual(new Set(['#217a96']))
  for (const { x, y, z, mesh } of covers) {
    const eave = y - ground(x, z) - mesh.parameters.height / 2
    expect(eave).toBeCloseTo(2.27, 3)
    expect(broadBarrier(x + 1.12, z, eave + 0.01, 0)).toBe(true)
    expect(broadBarrier(x + 1.12, z, eave - 0.01, 0)).toBe(false)
  }
  expect(frames).toContain('#aeb8b9')
  expect(frames.some((c) => patioTeak.includes(c))).toBe(false)
  expect(frames).not.toContain(umbrellaOrange)
})

test('the other campus courtyards retain their teak trim', () => {
  const { b, frames } = fixture()
  metalTable(b, () => 0, 0, 0)
  expect(frames).toContain(teakFrame)
  expect(frames).not.toContain('#aeb8b9')
})

test('the shorter flowering trees and the tall pair shade the grass, with room to pass', () => {
  const west = broadLawn.filter(([x]) => x < -150)
  const east = broadLawn.filter(([x]) => x > -147.6)
  expect(west).toHaveLength(2)
  expect(east).toHaveLength(2)
  for (const [x, z, , h, , , , spread] of broadLawn) {
    expect(spread).toBeGreaterThan(0)
    expect(x).toBeGreaterThan(-163)
    expect(z).toBeLessThan(-237)
    expect(z).toBeGreaterThan(-247.4)
    expect(Math.abs(x + 148.8)).toBeGreaterThan(2)
    expect(Math.abs(x + 139)).toBeGreaterThan(1.7)
    expect(broadBarrier(x, z, 0, 0.62)).toBe(false)
    expect(h > 9).toBe(x > -148)
  }
})

test('the same lawn is open to room arrivals between the two rows, with no spawns in trunks', () => {
  for (const blocked of [staticBlock, arrivalBlock, (x, z) => arrivalBlock(x, z, true)]) {
    for (const [x, z] of broadLawn) expect(blocked(x, z), `stem ${x},${z}`).toBe(true)
    for (const x of [-165.18, -148.8]) {
      for (let z = -248; z <= -236; z += 0.25) expect(blocked(x, z), `${x},${z}`).toBe(false)
    }
  }
})
