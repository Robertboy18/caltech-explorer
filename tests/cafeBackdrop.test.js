import { test, expect } from 'vitest'
import { Group } from 'three'
import { diningBackdrop } from '../src/world/hameetman/cafePatio'
import { cafeOrigin } from '../src/interiors/cafeView'
import { isBulb } from '../src/engine/lighting'

function view(base) {
  const boxes = [],
    cylinders = []
  const sample =
    (output) =>
    (...p) =>
      output.push(p)
  const kit = { box: sample(boxes), drum: sample(cylinders), finish: () => [] }
  const scene = new Group()
  diningBackdrop(kit, scene, base, [])
  const [east, height, south] = cafeOrigin(base)
  const unproject = ([u, y, v, w, h, d, color, finish, ...turn]) => ({
    x: east - u,
    y: height + y,
    z: south - v,
    w,
    h,
    d,
    color,
    finish,
    turn,
  })
  return { boxes: boxes.map(unproject), cylinders: cylinders.map(unproject) }
}

test.each([-1.36, -1.39])(
  'the café sees the complete dining stair at its outdoor height at datum %s',
  (base) => {
    const { boxes, cylinders } = view(base)
    const lights = [...boxes, ...cylinders].filter(
      (b) => b.x > 148 && b.x < 155 && b.z > 20 && b.z < 24 && isBulb(b.color),
    )
    expect(lights.filter((p) => p.color === '#aed3ce')).toHaveLength(2)
    expect(lights.filter((p) => p.color === '#fff2ca')).toHaveLength(2)
    for (const p of lights) expect(p.finish, p.color).toBe('light')
    const stairs = boxes.filter((b) => Math.abs(b.z - 21.24) < 0.001 && b.h === 0.3)
    expect(stairs).toHaveLength(8)
    const last = stairs.at(-1)
    const deck = boxes.find((b) => b.w === 5.215)
    expect(last.x + last.w / 2).toBeCloseTo(deck.x - deck.w / 2, 5)
    expect(last.y + last.h / 2).toBeCloseTo(deck.y + deck.h / 2, 5)
    expect(stairs[2].y + stairs[2].h / 2).toBeCloseTo(-0.88)
  },
)
