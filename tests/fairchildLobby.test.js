import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { Box3, BoxGeometry, Color, Group, Matrix4, Vector3 } from 'three'
import { roomKit } from '../src/interiors/roomKit'
import { serviceFloor } from '../src/world/fairchild/fairchildFittings'
import { stubRoomCanvas } from './roomCanvas'

// Depth x, height y, width along the wall z. All four face +X.
const fixtures = [
  ['stair level plaque', [-2.189, 1.54, 4.75], [0.027, 0.288, 0.229]],
  ['sconce', [-2.159, 2.115, 4.75], [0.094, 0.312, 0.194]],
  ['wall clock', [-7.351, 2.04, 1.59], [0.06, 0.32, 0.32]],
  ['portrait display', [-7.349, 1.87, 2.163], [0.078, 0.961, 0.554]],
]

let kit, parts

function instances(group) {
  const unit = new BoxGeometry()
  unit.computeBoundingBox()
  return group.children.flatMap((mesh) =>
    Array.from({ length: mesh.count }, (_, i) => {
      const matrix = new Matrix4(),
        color = new Color()
      mesh.getMatrixAt(i, matrix)
      mesh.getColorAt(i, color)
      const bounds = unit.boundingBox.clone().applyMatrix4(matrix)
      return { name: mesh.name, bounds, color }
    }),
  )
}

function within([, center, size]) {
  const envelope = new Box3()
    .setFromCenterAndSize(new Vector3(...center), new Vector3(...size))
    .expandByScalar(0.001)
  return parts.filter((p) => envelope.containsBox(p.bounds))
}

const luma = ({ r, g, b }) => 0.2126 * r + 0.7152 * g + 0.0722 * b

beforeAll(() => {
  stubRoomCanvas()
  kit = roomKit(43001)
  serviceFloor(kit, { at: (x, z, yaw = 0) => kit.fixture(x, z, yaw), sign() {} })
  const group = new Group()
  kit.finish(group)
  parts = instances(group)
})

afterAll(() => {
  kit.dispose()
  vi.unstubAllGlobals()
})

describe('Fairchild first-floor lobby fixtures', () => {
  it.each(fixtures)('places the %s at its estimated size', (...fixture) => {
    const [, center, size] = fixture
    const found = within(fixture)
    expect(found.length).toBeGreaterThan(1)
    const union = found.reduce((box, p) => box.union(p.bounds), new Box3())
    const actual = [union.getCenter(new Vector3()), union.getSize(new Vector3())]
    ;[center, size].forEach((expected, i) =>
      actual[i].toArray().forEach((value, axis) => expect(value).toBeCloseTo(expected[axis], 3)),
    )
  })

  it('marks the plaque with a dark numeral in front of its light face', () => {
    const found = within(fixtures[0])
    const face = found.find((p) => luma(p.color) > 0.5)
    const numeral = found.filter((p) => luma(p.color) < 0.1)
    expect(numeral).toHaveLength(3)
    for (const stroke of numeral)
      expect(stroke.bounds.max.x).toBeGreaterThan(face.bounds.max.x)
  })

  it('draws clock ticks and a pair of hands in front of the dial', () => {
    const found = within(fixtures[2])
    const face = found.find((p) => luma(p.color) > 0.5)
    const marks = found.filter((p) => luma(p.color) < 0.1 && p.bounds.max.x > face.bounds.max.x)
    expect(marks).toHaveLength(14)
  })

  it('shows rows of colored cards in front of the pale portrait screen', () => {
    const found = within(fixtures[3])
    const screen = found.find((p) => luma(p.color) > 0.5)
    const cards = found.filter((p) => p.bounds.max.x > screen.bounds.max.x)
    expect(cards).toHaveLength(9)
    expect(new Set(cards.map((p) => p.color.getHex())).size).toBeGreaterThan(2)
    const rows = new Set(cards.map((p) => p.bounds.getCenter(new Vector3()).y.toFixed(3)))
    expect(rows.size).toBe(3)
  })

  it('glows from the sconce diffuser only', () => {
    expect(within(fixtures[1]).filter((p) => p.name === 'box light')).toHaveLength(1)
  })

  it('adds no floor contacts or obstruction beside the stair wall', () => {
    for (const [, [x, , z]] of fixtures)
      expect(kit.contacts.some(([u, v]) => Math.hypot(u - x, v - z) < 0.1)).toBe(false)
    expect(kit.blocked(-1.9, 4.75)).toBe(false)
  })
})
