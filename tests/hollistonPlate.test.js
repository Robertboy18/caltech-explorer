import assert from 'node:assert/strict'
import { test, vi } from 'vitest'
import { courtNumbers } from '../src/world/catalina/catalinaSigns'
import * as T from 'three'
import { Batch } from '../src/engine/build'
import { stepIndex } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { hollistonFace } from '../src/world/holliston/holliston'

// Use the real geometry builder with only the canvas API stubbed.
function build() {
  const texts = [],
    arcs = [],
    canvases = [],
    meshes = []
  const ctx = {
    fillRect() {},
    beginPath() {},
    fill() {},
    stroke() {},
    arc(x, y, r) {
      arcs.push([x, y, r])
    },
    fillText(text, x, y, max) {
      texts.push({ text, x, y, max, font: this.font })
    },
  }
  const document = {
    createElement() {
      const canvas = { getContext: () => ctx }
      canvases.push(canvas)
      return canvas
    },
  }
  vi.stubGlobal('document', document)
  try {
    courtNumbers({ add: (mesh) => meshes.push(mesh) }, [], () => 0)
  } finally {
    vi.unstubAllGlobals()
  }
  return { texts, arcs, canvases, meshes }
}

// Each sign is one quad of six vertices.
function quads(mesh) {
  const { position, uv } = mesh.geometry.attributes
  return Array.from({ length: position.count / 6 }, (_, q) => {
    const vertices = Array.from({ length: 6 }, (_, k) => q * 6 + k)
    const range = (attribute, axis) => {
      const values = vertices.map((i) => attribute.array[i * attribute.itemSize + axis])
      return [Math.min(...values), Math.max(...values)]
    }
    return {
      vertices,
      x: range(position, 0),
      y: range(position, 1),
      z: range(position, 2),
      left: range(uv, 0)[0] * 1024,
      right: range(uv, 0)[1] * 1024,
      top: (1 - range(uv, 1)[1]) * 512,
      bottom: (1 - range(uv, 1)[0]) * 512,
    }
  })
}

const near = (actual, expected, slack = 1e-3) =>
  assert.ok(Math.abs(actual - expected) < slack, `${actual} is not near ${expected}`)
const middle = ([low, high]) => (low + high) / 2
const size = ([low, high]) => high - low

test('HR signs share the one street-number atlas and mesh', () => {
  const { canvases, meshes } = build()
  assert.equal(canvases.length, 1)
  assert.deepEqual([canvases[0].width, canvases[0].height], [1024, 512])
  assert.equal(meshes.length, 1)
  assert.equal(meshes[0].geometry.groups.length, 0)
  assert.equal(quads(meshes[0]).length, 4)
})

test('HR lettering and medallion sit north of 399 at the estimated size', () => {
  const [, , lettering, medallion] = quads(build().meshes[0])
  for (const sign of [lettering, medallion]) {
    near(sign.x[0], 208.768)
    near(sign.x[1], 208.768)
    near(middle(sign.z), -124.19)
  }
  near(middle(lettering.y), 3.62)
  near(size(lettering.z), 2.16)
  near(middle(medallion.y), 3.07)
  // The 40 px disc within its 44 px cut-out is 0.4 m across.
  near((size(medallion.z) * 40) / 44, 0.4)
  assert.ok(medallion.y[1] < lettering.y[0])
})

test('HR signs face east and read left to right, upright and unstretched', () => {
  const mesh = build().meshes[0]
  const { position, uv } = mesh.geometry.attributes
  for (const sign of quads(mesh).slice(2)) {
    for (const start of [0, 3]) {
      const [a, b, c] = sign.vertices
        .slice(start, start + 3)
        .map((i) => new T.Vector3().fromBufferAttribute(position, i))
      assert.ok(b.sub(a).cross(c.sub(a)).x > 0)
    }
    for (const i of sign.vertices) {
      // Canvas left is south (+z), canvas top is up.
      const u = uv.getX(i) * 1024,
        v = (1 - uv.getY(i)) * 512
      near(u, position.getZ(i) > middle(sign.z) ? sign.left : sign.right, 0.01)
      near(v, position.getY(i) > middle(sign.y) ? sign.top : sign.bottom, 0.01)
    }
    near(size(sign.z) / size(sign.y), (sign.right - sign.left) / (sign.bottom - sign.top))
  }
})

test('HR art stays inside the spare cell without overlapping', () => {
  const { texts, arcs, meshes } = build()
  const [, , lettering, medallion] = quads(meshes[0])
  for (const sign of [lettering, medallion]) {
    assert.ok(sign.left >= 770 && sign.right <= 1022)
    assert.ok(sign.top >= 401.9 && sign.bottom <= 478.1)
  }
  assert.ok(lettering.bottom < medallion.top)
  const line = texts.at(-1)
  assert.equal(line.text, 'HUMAN RESOURCES')
  assert.match(line.font, /27px Arial, sans-serif/)
  assert.ok(line.x - line.max / 2 >= lettering.left - 0.01)
  assert.ok(line.x + line.max / 2 <= lettering.right + 0.01)
  assert.deepEqual(arcs, [
    [896, 456, 20],
    [896, 456, 5],
  ])
})

test('street numbers are unchanged', () => {
  const { texts, meshes } = build()
  assert.deepEqual(
    texts.map(({ text }) => text),
    ['399', '3 7 0', 'HUMAN RESOURCES'],
  )
  const [holliston, street] = quads(meshes[0])
  for (const [sign, x, y, z, width, left] of [
    [holliston, 208.771, 3.26, -121.01, 0.572, 256],
    [street, 247.029, 5.966, -240.18, 1.22, 512],
  ]) {
    near(middle(sign.x), x)
    near(middle(sign.y), y)
    near(middle(sign.z), z)
    near(size(sign.z), width)
    near(sign.left, left, 0.01)
    near(sign.top, 400, 0.01)
  }
})

test('the raised trim never crosses the lettering or medallion', () => {
  const [, , ...art] = quads(build().meshes[0])
  const b = new Batch(Object.assign(stepIndex(), { contacts: createContacts() }), [])
  const pos = (u, v, d) => [208.74 + d, 1.313 + v, -107.65 - u]
  const trim = []
  function box(u, v, w, h, d, t, colour) {
    if (colour === '#947b5e') trim.push({ z: pos(u, v, d)[2], w })
  }
  assert.ok(
    hollistonFace(
      b,
      { code: '084', base: 1.313 },
      5,
      18.47,
      () => {},
      box,
      pos,
      () => 1.8,
    ),
  )
  assert.equal(trim.length, 2)
  for (const { z, w } of trim)
    for (const sign of art) assert.ok(z - w / 2 > sign.z[1] + 0.05 || z + w / 2 < sign.z[0] - 0.05)
})
