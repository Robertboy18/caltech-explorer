import { test } from 'vitest'
import assert from 'node:assert/strict'
import { fanBanks, satelliteFans } from '../src/world/other/satelliteFans.js'

// Records triangles in the order Batch.quad and Batch.vertex emit them.
function record(bank) {
  const points = []
  satelliteFans(
    {
      vertex: (x, y, z) => points.push([x, y, z]),
      quad: (a, b, c, d) => points.push(a, b, c, a, c, d),
    },
    bank,
  )
  assert.equal(points.length % 3, 0)
  return Array.from({ length: points.length / 3 }, (_, i) => points.slice(i * 3, i * 3 + 3))
}

function normal([a, b, c]) {
  const u = b.map((v, i) => v - a[i]),
    v = c.map((n, i) => n - a[i])
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
}

const near = (a, b) => Math.abs(a - b) < 1e-6
const wells = fanBanks.flatMap(({ deck, fans }) => fans.map((fan) => ({ deck, fan })))
const one = ({ deck, fan }) => record({ deck, fans: [fan] })

test('keeps the surveyed roof banks', () => {
  assert.deepEqual(fanBanks, [
    { deck: 8.09, fans: [[272.14, -273.13, 2.73, 11.13], [279.44, -273.13, 2.76, 11.11]] },
    { deck: 7.88, fans: [[278.8, -263.17, 2.35, 9.96], [278.8, -255.89, 2.44, 9.96]] },
    { deck: 8.17, fans: [[268.78, -258.15, 2.72, 11.15]] },
  ])
})

test('draws every fan in a bank within the triangle budget', () => {
  for (const bank of fanBanks) {
    const each = bank.fans.map((fan) => one({ deck: bank.deck, fan }).length)
    for (const count of each) assert.ok(count > 0 && count < 220, `${count} triangles`)
    assert.equal(record(bank).length, each.reduce((a, b) => a + b, 0))
  }
})

test('stays between the deck and the surveyed rim, inside the surveyed radius', () => {
  for (const well of wells) {
    const [x, z, r, top] = well.fan
    const points = one(well).flat()
    for (const [u, y, v] of points) {
      assert.ok(y >= well.deck - 1e-6 && y <= top + 1e-6)
      assert.ok(Math.hypot(u - x, v - z) <= r + 1e-6)
    }
    assert.ok(points.some((p) => near(p[1], well.deck)))
    assert.ok(points.some((p) => near(p[1], top) && near(Math.hypot(p[0] - x, p[2] - z), r)))
  }
})

test('leaves the top open over a recessed rotor', () => {
  for (const well of wells) {
    const [x, z, r, top] = well.fan
    for (const [u, y, v] of one(well).flat())
      if (Math.hypot(u - x, v - z) < r - 0.13) assert.ok(y < top - 0.2)
  }
})

test('winds the outer wall outward, the inner wall inward and the rest upward', () => {
  for (const well of wells) {
    const [x, z, , top] = well.fan
    const seen = { outer: 0, inner: 0, rim: 0, rotor: 0 }
    for (const tri of one(well)) {
      const n = normal(tri)
      assert.ok(Math.hypot(...n) > 1e-6, 'degenerate triangle')
      const radial =
        n[0] * (tri[0][0] + tri[1][0] + tri[2][0] - 3 * x) +
        n[2] * (tri[0][2] + tri[1][2] + tri[2][2] - 3 * z)
      const rim = tri.filter((p) => near(p[1], top)).length
      const kind = tri.some((p) => near(p[1], well.deck))
        ? 'outer'
        : rim === 3
          ? 'rim'
          : rim
            ? 'inner'
            : 'rotor'
      seen[kind]++
      if (kind === 'outer') assert.ok(radial > 0, 'outer wall faces in')
      else if (kind === 'inner') assert.ok(radial < 0, 'inner wall faces out')
      else assert.ok(n[1] > 0, `${kind} faces down`)
    }
    assert.equal(seen.outer, 40)
    assert.equal(seen.inner, 40)
    assert.equal(seen.rim, 40)
    assert.ok(seen.rotor >= 20)
  }
})

test('the wells show a pale central boss with six blades in the eastern and single openings', () => {
  for (const well of wells) {
    const [x,z,r,top] = well.fan
    const points=one(well).flat()
    const center=points.filter(([X,Y,Z])=>Math.hypot(X-x,Z-z)<.1)
    assert.ok(center.some(([,y])=> y>top-.55))
    if (z< -269) continue
    const tips=points.filter(([X,Y,Z])=> Y > top-.7 && Math.abs(Math.hypot(X-x,Z-z)-.8*r)<.04)
    assert.equal(new Set(tips.map(([X,,Z])=>[X,Z].join(','))).size,6)
  }
})
