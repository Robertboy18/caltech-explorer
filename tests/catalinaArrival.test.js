import { expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { placeBuilding } from '../src/world/kit/foundations'
import { accessPlan } from '../src/world/catalina/catalinaAccess'
import { galleryWidth, levelHeight } from '../src/world/catalina/catalinaPlan'
import { drawAccess } from '../src/world/catalina/catalinaSteps'
import { grid } from './terrainFixture'

const buildings = structuredClone(data.buildings)
for (const building of buildings) placeBuilding(building, grid.elevation)
const wings = buildings.filter(o => o.catalina)
const plan = accessPlan(wings, grid.elevation)

test('both gallery levels carry the vertical boards outside the slab without blocking a landing', () => {
  expect(wings).toHaveLength(22)
  expect(plan.galleries).toHaveLength(19)
  expect(wings.filter(o => !o.catalina.bays).map(o => o.cat).sort()).toEqual([106, 111, 116])
  expect(wings.filter(o => o.catalina.bays).every(o => plan.galleries.some(d => d.host === o))).toBe(true)

  for (const d of plan.galleries) {
    const slats = [], rails = [], contacts = []
    const across = (x, z) => (z - d.z) * d.c - (x - d.x) * d.s
    const batch = {
      box(x, y, z, w, h) {
        if (across(x, z) > 0.7) rails.push(h)
      },
      contacts: { box(...args) { contacts.push(args) } },
      quad([x, y, z], [X, , Z], [, top]) {
        const v = across(x, z)
        if (Math.abs(v - across(X, Z)) > 1e-6) return // perpendicular end return
        const u = ((x + X) / 2 - d.x) * d.c + ((z + Z) / 2 - d.z) * d.s
        slats.push({ u, v, y, top })
      },
    }
    drawAccess({ galleries: [d], links: [], towers: [] }, () => batch)
    expect(rails.length).toBeGreaterThan(0)
    expect(Math.min(...rails)).toBeGreaterThan(0.14)
    const half = galleryWidth / 2
    expect(slats.length).toBeGreaterThan(0)
    // The 90 mm contact is centred 37 mm inside the lip. Both the board
    // and its end below the deck must clear the slab without widening it.
    expect(slats.every(s => s.v > half && s.v < half + 0.008)).toBe(true)
    for (const level of [1, 2]) {
      const floor = d.base + level * levelHeight
      expect(slats.some(s => s.y < floor && s.top > floor + 0.94)).toBe(true)
    }
    for (const opening of d.openings.filter(o => o.side === 1)) {
      expect(slats.some(s => Math.abs(s.u - opening.u) < opening.width / 2)).toBe(false)
    }
    expect(contacts.every(c => c[3] === 0.09)).toBe(true)
    expect(rails.length).toBe(2 * contacts.filter(([x, z]) => across(x, z) > 0.7).length)
  }
})

test('bridge boards face out from both edges, including sloped connections', () => {
  const edges = new Set()
  for (const d of plan.links) {
    const across = (x, z) => (z - d.z) * d.c - (x - d.x) * d.s
    const batch = {
      box() {},
      quad([x, y, z], [X, , Z], [, top]) {
        const v = across(x, z)
        if (top - y < 1 || Math.abs(v - across(X, Z)) > 1e-6) return
        edges.add(Math.round(v * 1000))
      },
    }
    drawAccess({ galleries: [], links: [d], towers: [] }, () => batch)
  }
  const face = galleryWidth * 500 + 6
  expect(edges).toEqual(new Set([-face, face]))
})
