import { afterEach, expect, test, vi } from 'vitest'
import { Object3D, Vector3 } from 'three'
import { Batch } from '../src/engine/build'
import { createContacts } from '../src/gameplay/contacts'
import {
  leafGeometry, leaningTrunk, mallStems, oliveTips, oliveTrunks, oliveVariant, spray,
  stemGeometry, tree, treeBatches,
} from '../src/world/grounds/grove'
import { olivePaths } from '../src/world/grounds/oliveShape'
import { oliveRow } from '../src/world/grounds/oliveWalk'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

function grow(forked, variant = 0) {
  stubRoomCanvas()
  const make = document.createElement
  document.createElement = () => {
    const canvas = make()
    canvas.getContext('2d').quadraticCurveTo = () => {}
    return canvas
  }
  const batch = new Batch()
  let seed = 837
  const canopy = tree(batch, 3, () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    false, forked, variant)
  canopy.material.map.dispose()
  canopy.material.dispose()
  return { batch, leaves: canopy.geometry }
}

const key = p => p.map(v => v.toFixed(5)).join()
const cards = geometry => {
  const p = geometry.attributes.position.array
  return Array.from({ length: p.length / 18 }, (_, i) =>
    [0, 1, 2, 5].map(k => new Vector3().fromArray(p, i * 18 + k * 3)))
}
const centre = card => card.reduce((sum, v) => sum.add(v), new Vector3()).divideScalar(4)

test('olive trunks have a short fat bole under three unequal crooked limbs', () => {
  expect(oliveTrunks.length).toBeGreaterThanOrEqual(2)
  expect(oliveTrunks.length).toBeLessThanOrEqual(3)
  for (const [i, segments] of oliveTrunks.entries()) {
    const [foot, , base] = segments[0]
    expect(foot[1]).toBeLessThan(0)
    expect(base).toBeGreaterThanOrEqual(.044)
    const limbs = olivePaths[i].slice(1)
    const heavy = limbs.filter(path => path[0][1] <= .25)
    expect(heavy.length).toBeGreaterThanOrEqual(2)
    expect(limbs.length).toBeGreaterThanOrEqual(5)
    expect(new Set(heavy.map(path => path[0][3])).size).toBe(heavy.length)
    for (const path of limbs) {
      const a = new Vector3(...path[0]), z = new Vector3(...path.at(-1))
      const chord = z.clone().sub(a).normalize()
      const bend = Math.max(...path.slice(1, -1).map(p =>
        new Vector3(...p).sub(a).cross(chord).length()))
      expect(bend).toBeGreaterThan(.018)
    }
    // Every variant carries the same crown.
    for (const tip of oliveTips)
      expect(segments.some(([, end]) => key(end) === key(tip))).toBe(true)
  }
  expect(new Set(oliveTrunks.map(s => JSON.stringify(s))).size).toBe(oliveTrunks.length)
})

test('small grey sprays bridge the limb ends and droop beneath them', () => {
  stubRoomCanvas()
  let seed = 5
  const leaves = leafGeometry(3, () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    false, 'olive')
  const all = cards(leaves)
  expect(all.length).toBeGreaterThanOrEqual(84)
  for (const [a, b, , d] of all) {
    expect(a.distanceTo(b)).toBeLessThan(.25)
    expect(a.distanceTo(d)).toBeLessThan(.28)
  }
  const centres = all.map(centre)
  for (const tip of oliveTips)
    expect(centres.filter(c => c.distanceTo(new Vector3(...tip)) < .14).length).toBeGreaterThanOrEqual(6)
  // No gap opens between neighbouring limb ends.
  const ring = oliveTips.slice(0, 6).map(t => new Vector3(...t))
    .sort((a, b) => Math.atan2(a.x, a.z) - Math.atan2(b.x, b.z))
  ring.forEach((a, i) => {
    const middle = a.clone().lerp(ring[(i + 1) % ring.length], .5)
    expect(Math.min(...centres.map(c => c.distanceTo(middle)))).toBeLessThan(.11)
  })
  const lowest = Math.min(...oliveTips.map(t => t[1]))
  expect(centres.filter(c => c.y < lowest - .04).length).toBeGreaterThanOrEqual(8)
  expect(Math.max(...all.flat().map(v => Math.hypot(v.x, v.z)))).toBeLessThan(.58)
  expect(Math.max(...all.flat().map(v => v.y))).toBeLessThan(1.04)
  expect(Math.min(...all.flat().map(v => v.y))).toBeGreaterThan(.3)
})

test('an olive costs fewer triangles than the five-pole tree it replaces', () => {
  // The previous olive drew 1070 stem and 136 leaf triangles.
  oliveTrunks.forEach((_, variant) => {
    const { batch, leaves } = grow('olive', variant)
    expect(batch.count / 3 + leaves.attributes.position.count / 3).toBeLessThan(900)
    expect(batch.twigStart).toBeGreaterThan(0)
    expect(batch.twigStart).toBeLessThan(batch.count)
  })
})

test('olives share out the trunk variants without reordering their tile', () => {
  const rows = oliveRow.map(r => [...r])
  const batches = treeBatches(rows, () => true)
  expect(new Set(batches.map(b => b.variant)).size).toBe(oliveTrunks.length)
  for (const { variant, list } of batches)
    for (const [x, z] of list) expect(oliveVariant(x, z)).toBe(variant)
  const tiles = Map.groupBy(rows, ([x, z]) => Math.floor(x / 160) + ',' + Math.floor(z / 160))
  expect(batches.flatMap(b => b.list.map(r => r[0])))
    .toEqual([...tiles.values()].flat().map(r => r[0]))
  const others = treeBatches([[0, 0, 3, 8], [1, 0, 3, 8, 0, 0, true]], () => true)
  expect(others.map(b => b.variant)).toEqual([0, 0])
})

test('every olive variant blocks the walker along its bole and limbs', () => {
  for (const segments of oliveTrunks) {
    const contacts = createContacts()
    const stem = new Object3D()
    stem.scale.set(9, 9, 9)
    stem.rotation.y = 1.3
    stem.updateMatrix()
    leaningTrunk(contacts, stem, segments)
    for (const [a, z] of segments)
      for (let i = 0; i <= 8; i++) {
        const p = new Vector3(...a).lerp(new Vector3(...z), i / 8).applyMatrix4(stem.matrix)
        expect(contacts.hits(p.x, p.z, .01, p.y - .03, p.y + .03)).toBe(true)
      }
    // Keep the bole narrow enough to pass beside at chest height.
    for (const [x, z] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]])
      expect(contacts.hits(x, z, .01, 1.2, 1.25)).toBe(false)
  }
})

test.each([true, 'olive'])('a forked root flare (%s) swells in soft lobes, not blades', forked => {
  const { batch } = grow(forked)
  const p = batch.p
  const ring = new Map()
  for (let i = 0; i < batch.count; i++) {
    const [x, y, z] = [p[3 * i], p[3 * i + 1], p[3 * i + 2]]
    if (y > -.02) continue
    ring.set(key([x, z]), [Math.atan2(x, z), Math.hypot(x, z)])
  }
  const radii = [...ring.values()].sort((a, b) => a[0] - b[0]).map(v => v[1])
  expect(radii.length).toBeGreaterThanOrEqual(16)
  const base = (forked === 'olive' ? oliveTrunks[0] : mallStems)[0][2]
  expect(Math.max(...radii)).toBeLessThan(base + .034)
  radii.forEach((r, i) => {
    const next = radii[(i + 1) % radii.length]
    expect(Math.max(r, next) / Math.min(r, next)).toBeLessThan(1.25)
  })
})

test.each([true, 'olive'])('forked limbs (%s) are shaded round rather than as prisms', forked => {
  const { position, normal } = stemGeometry(grow(forked).batch).attributes
  const at = new Map()
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    if (y < .2 || y > .45) continue
    const k = key([position.getX(i), y, position.getZ(i)])
    if (!at.has(k)) at.set(k, new Set())
    at.get(k).add([normal.getX(i), normal.getY(i), normal.getZ(i)].map(v => v.toFixed(2)).join())
  }
  const welded = [...at.values()].filter(set => set.size === 1).length
  expect(welded / at.size).toBeGreaterThan(.8)
})

test('olive leaves run the length of open shoots instead of capping a fan', () => {
  stubRoomCanvas()
  const leaves = []
  const make = document.createElement
  document.createElement = () => {
    const canvas = make(), context = canvas.getContext('2d')
    context.ellipse = (x, y, long, short) => leaves.push([x, y, long, short])
    return canvas
  }
  let seed = 11
  spray(3, () => (seed = (seed * 16807) % 2147483647) / 2147483647, true)
  // Narrow leaves fill the card from near its stem to near its far edge.
  for (const [x, y, long, short] of leaves) {
    expect(long / short).toBeGreaterThan(2)
    expect(Math.min(x, 512 - x, y, 512 - y)).toBeGreaterThan(long)
  }
  expect(Math.min(...leaves.map(l => l[1]))).toBeLessThan(90)
  const band = top => leaves.filter(l => l[1] >= top && l[1] < top + 128).length / leaves.length
  for (const top of [128, 256]) expect(band(top)).toBeGreaterThan(.15)
  // Sky shows between them: well under one full layer over the card.
  const area = leaves.reduce((sum, [, , a, b]) => sum + Math.PI * a * b, 0)
  expect(area / (512 * 512)).toBeGreaterThan(.3)
  expect(area / (512 * 512)).toBeLessThan(.75)
})
