import { expect, test } from 'vitest'
import campus from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { galleryOpen, labFront } from '../src/world/other/labCourt'
import { grid } from './terrainFixture'

const lab = structuredClone(campus.buildings.find((o) => o.code === '027'))
placeBuilding(lab, grid.elevation)
const x = -212.15, z = 77.856
const length = Math.hypot(108.15, 0.136), pitch = length / 27, entry = 20.5 * pitch
const pos = (u, y, r) => [
  x + (108.15 * u + 0.136 * r) / length,
  lab.base + y,
  z + (108.15 * r - 0.136 * u) / length,
]
const boxes = [], planes = [], leaves = [], recess = []
const [cx, , cz] = pos(entry, 0, 0)
const box = (u, y, w, h, r, d) => boxes.push({ u, y, w, h, r, d })
const plane = (u, y, w, h, r) => planes.push({ u, y, w, h, r })
const b = {
  quad(a, b, c, d) {
    const corners = [a, b, c, d]
    if (corners.every(([x, , z]) => Math.abs(x - cx) < 1.4 && z < cz - 3.5))
      recess.push(corners)
  },
  shape(_, x, y, z, w, h, d) {
    leaves.push({ u: x - cx, y: y - lab.base, r: z - cz, w, h, d })
  },
}
labFront(b, lab, length, plane, box, pos)

test('the south-facing Merkin lettering clears the cornice, projecting stair bay and vines', () => {
  for (const [y, width, height] of [[4.68, 4.62, 0.48], [4.41, 3.2, 0.31]]) {
    const support = planes.find((p) => p.r === 0 && p.u <= entry - width / 2 &&
      p.u + p.w >= entry + width / 2 && p.y < y - height / 2 && p.y + p.h > y + height / 2)
    expect(support).toBeDefined()
    const overlaps = boxes.filter((p) => p.r + p.d / 2 > 0.06 &&
      Math.abs(p.u - entry) < (width + p.w) / 2 && Math.abs(p.y - y) < (height + p.h) / 2)
    expect(overlaps).toHaveLength(0)
    const foliage = leaves.filter((p) => p.r + p.d > 0.06 &&
      Math.abs(p.u) < width / 2 + p.w && Math.abs(p.y - y) < height / 2 + p.h)
    expect(foliage).toHaveLength(0)
  }
})

test('the inner arch spans the flight and a sloped rail runs down each wall', () => {
  const vault = recess.filter((face) => face.every(([, y]) => y > lab.base + 2.4) &&
    Math.max(...face.map((p) => p[2])) - Math.min(...face.map((p) => p[2])) > 2.5)
  expect(vault.length).toBeGreaterThan(12)
  const crown = Math.max(...vault.flat().map((p) => p[1])) - lab.base
  expect(crown).toBeGreaterThan(3.4)
  expect(crown).toBeLessThan(4)
  for (const side of [-1, 1]) {
    const rail = recess.find((face) => face.every(([x, y]) =>
      (x - cx) * side > 1 && y - lab.base > 0.8 && y - lab.base < 2))
    expect(rail).toBeDefined()
    const [top, , , foot] = [...rail].sort((a, b) => a[2] - b[2])
    expect(top[1] - foot[1]).toBeGreaterThan(0.8)
    expect(foot[2] - top[2]).toBeGreaterThan(1.7)
  }
})

test('the tiled flight rises inside the rear arch and the gallery stays clear', () => {
  const steps = boxes.filter((p) => Math.abs(p.u - entry) < 0.1 && p.r < -3.55 &&
    p.w > 1.8 && p.h > 0.1 && p.h < 0.2 && p.d >= 0.22).sort((a, b) => a.y - b.y)
  expect(steps).toHaveLength(7)
  const [x, y, z] = pos(entry, steps[0].y - steps[0].h / 2, -3.55)
  expect(y).toBeCloseTo(grid.elevation(x, z), 2)
  for (const [i, step] of steps.entries()) {
    expect(step.r + step.d / 2).toBeLessThanOrEqual(-3.55)
    if (i) {
      const last = steps[i - 1]
      expect(step.y - step.h / 2).toBeCloseTo(last.y + last.h / 2)
      expect(step.r + step.d / 2).toBeCloseTo(last.r - last.d / 2)
    }
  }
  const wall = planes.filter((p) => p.u < entry && p.u + p.w > entry &&
    p.y < 2 && p.y + p.h > 1.8 && p.r >= -3.56)
  expect(wall).toHaveLength(0)
  const closed = boxes.find((p) => Math.abs(p.u - entry) < 0.1 && p.r < steps.at(-1).r &&
    p.h >= 2 && p.w > 1.5 && p.w < 2.5)
  expect(closed).toBeDefined()
  for (const u of [entry - 2, entry, entry + 2]) {
    const [x, y, z] = pos(u, 1.66, -2.4)
    expect(galleryOpen(lab, x, z, y)).toBe(true)
  }
})
