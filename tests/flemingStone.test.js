import { expect, test } from 'vitest'
import { Ray, Vector3 } from 'three'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import { houses, portal } from '../src/world/houses/housePortals'

function model(code = '057') {
  const { face, center } = houses[code]
  const contacts = createContacts()
  const b = new Batch({ contacts })
  const blocks = [], shape = b.box.bind(b)
  b.box = (x, y, z, w, h, d, color, ...rest) => {
    blocks.push({ u: x - center, y, v: face - z, w, h, d, color })
    shape(x, y, z, w, h, d, color, ...rest)
  }
  portal(b, { code, base: 0 }, houses[code], () => {})
  const solid = (u, h, v) => !!contacts.hits(center + u, face - v, .01, h, h + .02)
  return { b, blocks, solid }
}

test('Fleming has a continuous stone field behind the carved scrolls and the tablet', () => {
  const { blocks } = model()
  // Follow the reveal back from each carving to the existing wall.
  for (const [u, y, projection] of [[-.53, 4.72, .18], [.53, 4.72, .18],
    [0, 5.14, .4], [0, 4.31, .235], [-.86, 4.32, .23], [.86, 4.32, .23]]) {
    for (let v = .008; v <= projection; v += .008) {
      const found = blocks.some(p => Math.abs(p.u - u) <= p.w / 2 &&
        Math.abs(p.y - y) <= p.h / 2 && Math.abs(p.v - v) <= p.d / 2 + 1e-6)
      expect(found, 'gap at ' + [u, y, v]).toBe(true)
    }
  }
})

test.each(['057', '059'])('both wall braces at %s reach their sconce stems', code => {
  const { blocks } = model(code)
  for (const s of [-1, 1]) {
    const x = s * (code === '057' ? 2.01 : 1.862)
    const reach = blocks.filter(p => Math.abs(p.u - x) < .01 && p.d > .27 &&
      p.w < .08 && Math.abs(p.y - 2.323) < .03)
    expect(reach).toHaveLength(1)
    expect(reach[0].v - reach[0].d / 2).toBeLessThan(.074)
    expect(reach[0].v + reach[0].d / 2).toBeGreaterThan(.473)
  }
})

test('the projected stonework stops a flying camera without closing the portal at head height', () => {
  const { solid } = model()
  expect(solid(0, 5.08, .322)).toBe(true)
  expect(solid(1.26, 4.574, .269)).toBe(true)
  expect(solid(0, 4.18, .135)).toBe(true)
  expect(solid(0, 1.82, .09)).toBe(false)
  expect(solid(.75, 2.33, .086)).toBe(false)
  expect(solid(1.39, 5.31, .24)).toBe(false)
  expect(solid(0, 4.89, .57)).toBe(false)
})

test('the short gap in the two lintel bands stays covered when trim is culled', () => {
  const { b } = model()
  const triangles = []
  const nearField = []
  const { center, face } = houses['057']
  const vertex = i => new Vector3().fromArray(b.p, i * 3)
  for (let i = 0; i < b.count; i += 3) {
    let far = true
    for (let k = 0; k < b.trim.length; k += 2) if (i >= b.trim[k] && i < b.trim[k + 1]) {
      far = false
      break
    }
    const x = b.p[3 * i] - center, z = face - b.p[3 * i + 2]
    if (far && b.p[3 * i + 1] >= 4 && z > -.1)
      nearField.push([vertex(i), vertex(i + 1), vertex(i + 2)])
    if (far && Math.abs(x) < 1.66 && b.p[3 * i + 1] > 4.32 && z > .3)
      triangles.push([x, b.p[3 * i + 1]])
  }
  expect(triangles.some(([x, y]) => Math.abs(x) < .5 && y > 5.28)).toBe(true)
  for (const s of [-1, 1])
    expect(triangles.some(([x, y]) => x * s > 1 && y > 4.59)).toBe(true)
  // Check the retained surfaces, including either side of the return.
  const point = new Vector3()
  for (const s of [-1, 1]) for (const a of [.225, .29, .37, .375, .451, .5, .575, .642]) {
    const eye = new Vector3(center + s * Math.sin(a) * 2.35, 2.85 + Math.cos(a) * 2.35, face - 1)
    const ray = new Ray(eye, new Vector3(0, 0, 1))
    expect(nearField.some(t => ray.intersectTriangle(...t, false, point) &&
      face - point.z > (a < .373 ? .207 : .401))).toBe(true)
  }
  // A sight line across the reveal catches an open side between sweeps.
  for (const s of [-1, 1]) {
    const a = .373, radius = 2.35
    const step = new Vector3(center + s * Math.sin(a) * radius, 2.85 + Math.cos(a) * radius, face - .33)
    const direction = new Vector3(s * Math.cos(a), -Math.sin(a), 0)
    const ray = new Ray(step.clone().addScaledVector(direction, -.04), direction)
    expect(nearField.some(t => ray.intersectTriangle(...t, false, point) && point.distanceTo(step) < .001))
      .toBe(true)
  }
})

test('touching leaves of the relief sit at different depths and meet the backing', () => {
  const { blocks } = model()
  for (const s of [-1, 1]) {
    const leaves = blocks.filter(p => p.u * s > 0 && p.y > 4.1 && p.y < 4.44 &&
      p.w > .11 && p.w < .12 && p.h < .05).sort((a,b) => s * (a.u - b.u))
    expect(leaves.length).toBeGreaterThan(8)
    for (const [index, leaf] of leaves.entries()) {
      expect(leaf.v - leaf.d / 2).toBeLessThan(.253)
      if (index) expect(Math.abs(leaf.v - leaves[index - 1].v)).toBeGreaterThan(.002)
    }
  }
})
