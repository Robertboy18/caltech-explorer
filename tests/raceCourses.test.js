// Every race course has to be open to whoever races it. The room's own
// half-metre obstacle mask says what stands where.
import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import campus from '../public/data/campus.json'
import { staticBlock } from '../rooms/playfield'
import { expand, network } from '../src/wayfinding/grid'
import { driveRoute, roadGraph, cartFits } from '../src/gameplay/navigation/drive'
import { courses, radius } from '../src/gameplay/activities/courses'

const links = expand(readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url)))
const roads = roadGraph(campus.paths)
const flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
// The shoot-out has no ground to cover.
const trails = Object.values(courses).filter((c) => c.gates)
const points = (c) => [c.start, ...c.gates]
const legs = (c) => points(c).slice(1).map((to, i) => [points(c)[i], to])
// Where the straight from `a` to `b` is stopped, `aside` metres to one side.
function blockedAt([a, b], aside) {
  const length = flat(a, b)
  const [ux, uz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  for (let d = 0; d <= length; d += 0.25) {
    const x = a[0] + ux * d - uz * aside
    const z = a[1] + uz * d + ux * aside
    if (staticBlock(x, z)) return [Math.round(x), Math.round(z)]
  }
}

test('each course has a short plain key and gates further apart than they are wide', () => {
  for (const [key, c] of Object.entries(courses)) {
    expect(key).toMatch(/^[a-z]{1,16}$/)
    if (!c.gates) continue
    expect(radius[c.mode]).toBeDefined()
    for (const [a, b] of legs(c))
      expect(flat(a, b), key).toBeGreaterThan(radius[c.mode].start + radius[c.mode].gate)
  }
})

test('foot and bike courses lie on ways the route finder knows, clear of anything', () => {
  for (const c of trails.filter((c) => c.mode !== 'cart'))
    for (const at of points(c)) {
      expect(network(links, at, c.mode === 'bike', 3.5).length, `${c.name} ${at}`).toBeGreaterThan(0)
      expect(staticBlock(...at), `${c.name} ${at}`).toBe(false)
    }
})

test('the foot race runs dead straight, with room for two lanes', () => {
  for (const c of trails.filter((c) => c.mode === 'walk'))
    for (const leg of legs(c))
      for (const aside of [-1.5, -0.75, 0, 0.75, 1.5])
        expect(blockedAt(leg, aside), `${c.name} ${aside} m aside`).toBeUndefined()
})

test('a cart can drive from each gate to the next without a long way round', async () => {
  const fits = cartFits(staticBlock)
  for (const c of trails.filter((c) => c.mode === 'cart'))
    for (const [a, b] of legs(c)) {
      const leg = await driveRoute(roads, a, [{ position: b }], fits)
      expect(leg, `${c.name} to ${b}`).not.toBeNull()
      expect(leg.metres + leg.walk, `${c.name} to ${b}`).toBeLessThan(flat(a, b) * 1.6 + 8)
      expect(leg.walk, `${c.name} to ${b}`).toBeLessThan(radius.cart.gate)
    }
})
