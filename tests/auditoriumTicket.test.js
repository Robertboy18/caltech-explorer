import assert from 'node:assert/strict'
import { test } from 'vitest'
import { westWindow } from '../src/world/beckman/auditoriumTicket.js'

const glass = '#b9cbd3',
  mullion = '#34424a',
  shadow = '#30363a',
  eps = 1e-9

function parts() {
  const list = []
  westWindow((u, y, r, w, h, d, tint) =>
    list.push({
      u: [u - w / 2, u + w / 2],
      y: [y - h / 2, y + h / 2],
      r: [r - d / 2, r + d / 2],
      tint,
    }),
  )
  return list
}
const tinted = (tint) =>
  parts()
    .filter((p) => p.tint === tint)
    .sort((a, b) => a.u[0] - b.u[0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`)

test('box office stays within its envelope and part budget', () => {
  const all = parts()
  assert.ok(all.length > 0 && all.length <= 28)
  near(Math.min(...all.map((p) => p.u[0])), -1.4)
  near(Math.max(...all.map((p) => p.u[1])), 1.4)
  near(Math.min(...all.map((p) => p.y[0])), 0)
  near(Math.max(...all.map((p) => p.y[1])), 2.23)
  near(Math.min(...all.map((p) => p.r[0])), 17.89)
  for (const p of all) {
    const u = Math.max(...p.u.map(Math.abs))
    assert.ok(Math.hypot(u, p.r[1]) <= 18.56)
    // Every front face clears the proudest wall diamond.
    assert.ok(p.r[1] > 18.08)
  }
})

test('no two parts overlap, so no faces can fight', () => {
  const all = parts()
  all.forEach((a, i) => {
    for (const b of all.slice(i + 1)) {
      const overlap = ['u', 'y', 'r'].every(
        (k) => Math.min(a[k][1], b[k][1]) - Math.max(a[k][0], b[k][0]) > eps,
      )
      assert.ok(!overlap, JSON.stringify([a, b]))
    }
  })
})

test('three recessed lights sit symmetrically on the axis', () => {
  const lights = tinted(glass)
  assert.equal(lights.length, 3)
  near(lights[1].u[0], -lights[1].u[1])
  near(lights[0].u[0], -lights[2].u[1])
  const front = Math.max(...parts().map((p) => p.r[1]))
  for (const l of lights) {
    near(l.y[0], 0.99)
    assert.ok(front - l.r[1] >= 0.15)
  }
})

test('each light has a dark mullion across its top third', () => {
  const lights = tinted(glass),
    bars = tinted(mullion)
  assert.equal(bars.length, 3)
  bars.forEach((bar, i) => {
    const l = lights[i],
      third = l.y[1] - (l.y[1] - l.y[0]) / 3
    near(bar.u[0], l.u[0])
    near(bar.u[1], l.u[1])
    assert.ok(bar.y[0] >= third && bar.y[1] < l.y[1])
    near(bar.r[0], l.r[1])
  })
})

test('a dark line shades the pedestal under the projecting sill', () => {
  const [line] = tinted(shadow)
  const sill = parts().find((p) => Math.abs(p.y[1] - 0.99) < 1e-6 && p.u[1] > 1.39)
  near(line.y[1], sill.y[0])
  assert.ok(sill.r[1] - line.r[1] >= 0.1)
})

test('the three ticket panes use the reflective glazing shader',async()=>{
  const { reflects, isWindow } = await import('../src/materials/glazing')
  assert.equal(tinted(glass).length,3)
  assert.ok(isWindow(reflects(glass)))
})
