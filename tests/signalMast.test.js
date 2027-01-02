import { describe, expect, test } from 'vitest'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { mastSolids, signalMast } from '../src/world/grounds/signalMast'

const X = 12,
  Y = 3,
  Z = -7
const arm = { reach: 4.82, root: 5.16, tip: 6.56 }
const directions = [
  ['south', 0, 0, 1],
  ['east', Math.PI / 2, 1, 0],
  ['north', Math.PI, 0, -1],
  ['west', -Math.PI / 2, -1, 0],
]

function draw(height, a, lamp, extension) {
  const cyls = [],
    boxes = [],
    circles = [],
    solids = []
  signalMast(
    {
      cyl: (...p) => cyls.push(p),
      box: (...p) => boxes.push(p),
      contacts: { circle: (...p) => circles.push(p), box: (...p) => solids.push(p) },
    },
    X,
    Y,
    Z,
    height,
    a,
    lamp,
    extension,
  )
  return { cyls, boxes, circles, solids }
}
// Same rotation order as Batch.shape.
function point([x, y, z, w, h, d, , ry = 0, rz = 0, rx = 0], i, j, k) {
  const turn = new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ'))
  return new Vector3(i, j, k).applyMatrix4(
    new Matrix4().compose(new Vector3(x, y, z), turn, new Vector3(w, h, d)),
  )
}
const ends = [-0.5, 0.5]
const corners = (box) =>
  ends.flatMap((i) => ends.flatMap((j) => ends.map((k) => point(box, i, j, k))))
const range = (values) => [Math.min(...values), Math.max(...values)]

test('a short mast is a pole on a wider pedestal, with nothing overhead', () => {
  const { cyls, boxes, circles, solids } = draw(4.2)
  expect(boxes).toEqual([])
  expect(solids).toEqual([])
  const [base, pole] = cyls
  expect(base[3] * 2).toBeCloseTo(0.235)
  expect(base[1] + base[4] / 2).toBeCloseTo(Y + 0.53)
  expect(pole[3] * 2).toBeCloseTo(0.155)
  expect(pole[1] + pole[4] / 2).toBeCloseTo(Y + 4.2)
  for (const [i, cyl] of cyls.entries()) {
    expect([cyl[0], cyl[2]]).toEqual([X, Z])
    expect(cyl[1] - cyl[4] / 2).toBeLessThan(Y)
    expect(circles[i].slice(0, 3)).toEqual([X, Z, cyl[3]])
    expect(circles[i][4]).toBeCloseTo(cyl[1] + cyl[4] / 2)
  }
  expect(circles).toHaveLength(2)
  expect(circles[1][3]).toBe(circles[0][4])
})

describe.each(directions)('facing %s', (_, a, u, v) => {
  const along = (p) => (p.x - X) * u + (p.z - Z) * v
  const across = (p) => (p.x - X) * v - (p.z - Z) * u

  test('keeps every fitting exactly on the axis', () => {
    const { boxes, solids } = draw(9.2, a, 2.6, arm)
    expect(boxes).toHaveLength(7)
    for (const box of boxes) {
      expect(u ? box[2] : box[0]).toBe(u ? Z : X)
      expect(along({ x: box[0], z: box[2] })).toBeGreaterThan(0)
      const [left, right] = range(corners(box).map(across))
      expect(left).toBeCloseTo(-box[3] / 2)
      expect(right).toBeCloseTo(box[3] / 2)
    }
    for (const solid of solids) expect(u ? solid[1] : solid[0]).toBe(u ? Z : X)
  })

  test.each([0.9, 2.6])('hangs the lamp %s m out on a shaft', (lamp) => {
    const [shaft, housing, lens] = draw(9.2, a, lamp).boxes
    expect(along({ x: housing[0], z: housing[2] })).toBeCloseTo(lamp)
    expect(housing[1]).toBeCloseTo(Y + 8.99)
    expect(housing.slice(3, 6)).toEqual([0.46, 0.22, 0.74])
    const [near, far] = range(corners(shaft).map(along))
    expect(near).toBeCloseTo(0)
    expect(far).toBeGreaterThan(lamp - 0.37)
    expect(far).toBeLessThan(lamp)
    expect(lens[6]).toBe('#fff8cf')
    const [low, high] = range(corners(lens).map((p) => p.y))
    const underside = housing[1] - housing[4] / 2
    expect(low).toBeLessThan(underside)
    expect(high).toBeGreaterThan(underside)
  })

  test.each([3.7, 4.82])('raises a %s m arm that flattens towards the tip', (reach) => {
    const { boxes } = draw(9.2, a, 0, { ...arm, reach })
    const pieces = boxes.slice(0, 3),
      collar = boxes[3]
    const start = point(pieces[0], 0, 0, -0.5),
      end = point(pieces[2], 0, 0, 0.5)
    expect(along(start)).toBeCloseTo(0)
    expect(start.y).toBeCloseTo(Y + 5.16)
    expect(along(end)).toBeCloseTo(reach)
    expect(end.y).toBeCloseTo(Y + 6.56)
    expect(along({ x: collar[0], z: collar[2] })).toBeCloseTo(reach)
    expect(collar[1]).toBeCloseTo(Y + 6.56)
    for (const [i, piece] of pieces.entries()) {
      expect(piece.slice(3, 5)).toEqual([0.135, 0.135])
      expect(piece[9]).toBeLessThan(i ? 0 : -0.3)
      if (!i) continue
      expect(piece[9]).toBeGreaterThan(pieces[i - 1][9])
      const joint = point(pieces[i - 1], 0, 0, 0.5)
      expect(point(piece, 0, 0, -0.5).distanceTo(joint)).toBeCloseTo(0.03)
    }
    // The root stays inside the pole.
    for (const p of boxes.flatMap(corners))
      if (along(p) < 0) expect(Math.hypot(along(p), across(p))).toBeLessThan(0.0775)
  })

  test('bounds each fitting with a contact and leaves the walk clear', () => {
    const { boxes, circles, solids } = draw(9.2, a, 2.6, arm)
    expect(solids).toHaveLength(boxes.length)
    for (const [i, [x, z, w, d, ry, bottom, top]] of solids.entries()) {
      const shape = corners(boxes[i]),
        center = along({ x, z })
      const [near, far] = range(shape.map(along)),
        [low, high] = range(shape.map((p) => p.y))
      expect(ry).toBe(a)
      expect(w).toBe(boxes[i][3])
      expect(center - d / 2).toBeCloseTo(near)
      expect(center + d / 2).toBeCloseTo(far)
      expect(bottom).toBeCloseTo(low)
      expect(top).toBeCloseTo(high)
      expect(bottom - Y).toBeGreaterThan(i < 3 ? 8.8 : 5.1)
    }
    for (const circle of circles) expect(circle[2]).toBeLessThan(0.12)
    expect(circles[1][4]).toBeCloseTo(Y + 9.2)
  })

  test('exports the same contacts that it draws with', () => {
    const { circles, solids } = draw(9.2, a, 0.9, arm)
    const boxes = [],
      rounds = []
    mastSolids(
      X,
      Y,
      Z,
      9.2,
      a,
      0.9,
      arm,
      (...p) => boxes.push(p),
      (...p) => rounds.push(p),
    )
    expect(boxes).toEqual(solids)
    expect(rounds).toEqual(circles)
  })
})

test('draws without a contact index', () => {
  const boxes = []
  signalMast({ cyl() {}, box: (...p) => boxes.push(p) }, X, Y, Z, 9.2, 0, 0.9)
  expect(boxes).toHaveLength(3)
})
