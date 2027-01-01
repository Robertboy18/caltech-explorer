import { test } from 'vitest'
import assert from 'node:assert/strict'
import * as T from 'three'
import { rosettes } from '../src/world/grounds/rosettes.js'

function planted() {
  const meshes = []
  rosettes({ add: (m) => meshes.push(m) }, {}, () => 0)
  return meshes
}

function transforms(mesh) {
  const matrix = new T.Matrix4()
  return Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix)
    const position = new T.Vector3(),
      scale = new T.Vector3()
    matrix.decompose(position, new T.Quaternion(), scale)
    return { position, scale }
  })
}

// The rigid 9×5 array which the bed replaces.
const before = Array.from({ length: 45 }, (_, i) => {
  const x = 52.25 + (i % 9) * 0.625 + 0.097 * Math.sin(i * 2.4)
  const z = -269.73 + Math.floor(i / 9) * 0.637 + 0.131 * Math.cos(i * 5)
  const scale = (0.88 + 0.21 * Math.sin(i * 4)) * (1 + 0.13 * Math.sin(17 * x + z))
  return { x, z, scale }
})

const isAccent = ({ scale }) => scale.y / scale.x > 0.8

test('Bechtel gate bed is low and narrow, with darker accents toward the doors', () => {
  const bed = transforms(planted().find((m) => m.count === 45))
  const low = bed.filter((p) => !isAccent(p)),
    accents = bed.filter(isAccent)
  assert.ok(accents.length >= 4 && accents.length <= 7)
  bed.forEach(({ position, scale }, i) => {
    const old = before[i]
    assert.ok(Math.hypot(position.x - old.x, position.z - old.z) < 0.5)
    assert.ok(scale.y <= old.scale)
    if (isAccent({ scale })) return
    const height = scale.y / old.scale,
      width = scale.x / old.scale
    assert.ok(height <= 0.6 && width <= 0.85)
    // The last two columns taper further toward the path.
    if (position.x >= 56.4) return
    assert.ok(height >= 0.5, `height ${height}`)
    assert.ok(width >= 0.75, `width ${width}`)
  })
  const mean = (list, f) => list.reduce((sum, p) => sum + f(p), 0) / list.length
  assert.ok(mean(accents, (p) => p.scale.y) > 1.3 * mean(low, (p) => p.scale.y))
  assert.ok(accents.every((p) => p.position.x > 55))
  // Leaves reach at most .63 local units; keep bare soil beside the path.
  // A band of visible soil separates the plant tips from Moore Walk.
  assert.ok(bed.every((p) => p.position.z + 0.63 * p.scale.x < -266.81))
  assert.ok(bed.every((p) => p.position.x + 0.63 * p.scale.x < 57.65))
})

test('planting is deterministic and limits tint to the gate bed with no extra draw calls', () => {
  const first = planted(),
    second = planted()
  assert.deepEqual(
    first.map((m) => m.count),
    [52, 45, 6, 6],
  )
  first.forEach((m, i) => {
    if (i !== 1) assert.equal(m.instanceColor, null)
    assert.equal(m.geometry, first[0].geometry)
    assert.equal(m.material, first[0].material)
    assert.deepEqual(m.instanceMatrix.array, second[i].instanceMatrix.array)
  })
  for (const m of [first[0], first[2], first[3]])
    for (const { scale } of transforms(m)) {
      assert.ok(Math.abs(scale.x - scale.y) < 1e-5)
      assert.ok(Math.abs(scale.x - scale.z) < 1e-5)
    }
})

test('the low rosettes are blue-green and tall ones darker, without replacing the atmospheric shader', () => {
  const bed = planted().find((m) => m.count === 45)
  const c = new T.Color()
  assert.ok(bed.instanceColor)
  transforms(bed).forEach((p, i) => {
    bed.getColorAt(i, c)
    if (isAccent(p)) assert.ok(c.g < 0.9 && c.r < 0.8)
    else assert.ok(c.b > c.r && c.g > 1)
  })
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <fog_fragment>' }
  bed.material.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /fogColor/)
})
