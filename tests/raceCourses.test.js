// Every race course has to be open to whoever races it.
import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import campus from '../public/data/campus.json'
import { expand, network } from '../src/wayfinding/grid'
import { driveRoute, roadGraph } from '../src/gameplay/navigation/drive'
import { courses, radius } from '../src/gameplay/activities/courses'

const links = expand(readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url)))
const roads = roadGraph(campus.paths)
const flat = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const points = (c) => [c.start, ...c.gates]

test('each course has a short plain key and gates further apart than they are wide', () => {
  for (const [key, c] of Object.entries(courses)) {
    expect(key).toMatch(/^[a-z]{1,16}$/)
    expect(radius[c.mode]).toBeDefined()
    points(c).slice(1).forEach((at, i) =>
      expect(flat(at, points(c)[i]), key).toBeGreaterThan(radius[c.mode].start + radius[c.mode].gate))
  }
})

test('foot and bike courses lie on ways the route finder knows', () => {
  for (const c of Object.values(courses).filter((c) => c.mode !== 'cart'))
    for (const at of points(c))
      expect(network(links, at, c.mode === 'bike', 3.5).length, `${c.name} ${at}`).toBeGreaterThan(0)
})

test('a cart can get from each gate to the next without a long way round', async () => {
  for (const c of Object.values(courses).filter((c) => c.mode === 'cart')) {
    const all = points(c)
    for (let i = 1; i < all.length; i++) {
      const leg = await driveRoute(roads, all[i - 1], [{ position: all[i] }], () => true)
      expect(leg, `${c.name} gate ${i}`).not.toBeNull()
      expect(leg.metres + leg.walk).toBeLessThan(flat(all[i - 1], all[i]) * 1.6 + 8)
    }
  }
})
