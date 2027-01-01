import { expect, test } from 'vitest'
import { pedestrianHead, trafficBulbs, trafficHead } from '../src/world/grounds/signalHeads'

const AT = [12, 5, -7]
const YAWS = [0, Math.PI / 2, Math.PI, -Math.PI / 2]
const SIZES = [
  [false, { width: 0.47, height: 1.2, depth: 0.235, radius: 0.129 }],
  [true, { width: 0.55, height: 1.36, depth: 0.29, radius: 0.153 }],
]

// Boxes in the head's own frame: across, up and out of the face.
function draw(head, a, high, fine = true) {
  const boxes = []
  let detail = false
  const b = {
    box: (x, y, z, w, h, d, color, yaw) => {
      const dx = x - AT[0],
        dz = z - AT[2]
      boxes.push({
        across: dx * Math.cos(yaw) - dz * Math.sin(yaw),
        up: y - AT[1],
        out: dx * Math.sin(yaw) + dz * Math.cos(yaw),
        w,
        h,
        d,
        color,
        yaw,
        detail,
      })
    },
  }
  if (fine)
    b.fine = (paint) => {
      detail = true
      paint()
      detail = false
    }
  head(b, ...AT, a, high)
  return boxes
}

test.each(SIZES)('the traffic housing is centered and sized (high: %s)', (high, size) => {
  for (const a of YAWS) {
    const boxes = draw(trafficHead, a, high)
    for (const p of boxes) expect(p.yaw).toBe(a)
    const [body, plate] = boxes
    for (const p of [body, plate]) {
      expect(p.across).toBeCloseTo(0, 6)
      expect(p.up).toBeCloseTo(0, 6)
      expect(p.w).toBe(size.width)
      expect(p.h).toBe(size.height)
    }
    expect(body.out + body.d / 2).toBeCloseTo(size.depth / 2, 6)
    expect(plate.out - plate.d / 2).toBeCloseTo(-size.depth / 2, 6)
    expect(body.out - body.d / 2).toBeCloseTo(plate.out + plate.d / 2, 6)
  }
})

test.each(SIZES)('three lenses sit clear of the face, red on top (high: %s)', (high, size) => {
  for (const [a, axis] of [
    [YAWS[0], 0],
    [YAWS[1], 1],
    [YAWS[2], 0],
    [YAWS[3], 1],
  ]) {
    const lights = [['kept']]
    trafficBulbs(lights, ...AT, a, high)
    expect(lights).toHaveLength(4)
    const bulbs = lights.slice(1)
    bulbs.forEach(([x, y, z, yaw, way, j, radius], k) => {
      const out = size.depth / 2 + 0.007
      expect(x).toBeCloseTo(AT[0] + out * Math.sin(a), 6)
      expect(z).toBeCloseTo(AT[2] + out * Math.cos(a), 6)
      expect([yaw, way, j, radius]).toEqual([a, axis, k, size.radius])
      expect(Math.abs(y - AT[1]) + radius).toBeLessThan(size.height / 2)
    })
    expect(bulbs[1][1]).toBeCloseTo(AT[1], 6)
    expect(bulbs[0][1] - bulbs[1][1]).toBeCloseTo(bulbs[1][1] - bulbs[2][1], 6)
    expect(bulbs[0][1] - bulbs[1][1]).toBeGreaterThan(2 * size.radius)
  }
})

test.each(SIZES)('each lens has a visor and a rim behind it (high: %s)', (high, size) => {
  const boxes = draw(trafficHead, 0, high)
  const lights = []
  trafficBulbs(lights, ...AT, 0, high)
  const front = size.depth / 2
  const visors = boxes.filter((p) => !p.detail && p.out > front)
  const rims = boxes.filter((p) => p.detail)
  expect(visors).toHaveLength(3)
  expect(rims).toHaveLength(12)
  for (const [, y, , , , , radius] of lights) {
    const up = y - AT[1]
    expect(
      visors.filter((v) => v.up - v.h / 2 > up + radius && v.up - up < radius + 0.04),
    ).toHaveLength(1)
  }
  for (const p of rims) expect(p.out + p.d / 2).toBeLessThan(front + 0.007)
})

test('the pedestrian head is a square box with its hand on the front', () => {
  for (const a of YAWS) {
    const boxes = draw(pedestrianHead, a)
    const [body] = boxes
    expect([body.w, body.h, body.d]).toEqual([0.46, 0.46, 0.218])
    for (const value of [body.across, body.up, body.out]) expect(value).toBeCloseTo(0, 6)
    const marks = boxes.filter((p) => p.detail)
    expect(marks).toHaveLength(5)
    const plate = boxes.find((p) => p.w === 0.39)
    for (const p of marks) {
      expect(p.yaw).toBe(a)
      expect(p.out - p.d / 2).toBeGreaterThan(plate.out + plate.d / 2)
      expect(Math.abs(p.across) + p.w / 2).toBeLessThan(plate.w / 2)
      expect(Math.abs(p.up) + p.h / 2).toBeLessThan(plate.h / 2)
    }
  }
})

test('heads still draw without a fine-detail pass', () => {
  expect(draw(trafficHead, 0, false, false)).toHaveLength(5)
  expect(draw(pedestrianHead, 0, false, false)).toHaveLength(4)
})
