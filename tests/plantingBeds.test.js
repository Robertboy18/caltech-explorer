import { expect, test } from 'vitest'
import { Group, Vector3 } from 'three'
import data from '../public/data/campus.json'
import { inside } from '../src/engine/polygons'
import { bedMesh, cobblePatch, groundMat, grassTuft } from '../src/world/grounds/bedTypes'
import { braunBed, braunFrontage } from '../src/world/grounds/braunFrontage'
import { chenGarden, inChenBed } from '../src/world/wilson/wilsonMarkers'
import { lindeBed, lindeMat } from '../src/world/linde/lindeSigns'
import { browneGarden } from '../src/world/browne/browne'
import { grid } from './terrainFixture'

const ring = (x, z) => data.surfaces.find(([, p]) => p[0][0] === x && p[0][1] === z)[1]

test('each shared bed type is a few triangles and sits on its soil', () => {
  // The mat is a unit shape, scaled to each bed. The others are in metres.
  for (const [geometry, limit, top] of
    [[cobblePatch(), 120, .2], [grassTuft(), 60, .75], [groundMat(), 10, 1]]) {
    const p = geometry.attributes.position
    expect((geometry.index?.count ?? p.count) / 3).toBeLessThanOrEqual(limit)
    geometry.computeBoundingBox()
    expect(geometry.boundingBox.min.y).toBeLessThanOrEqual(0)
    expect(geometry.boundingBox.min.y).toBeGreaterThan(-.1)
    expect(geometry.boundingBox.max.y).toBeLessThanOrEqual(top)
  }
})

test('bed types are dropped from distant views', () => {
  const scene = new Group()
  bedMesh(scene, grassTuft(), undefined, [[10, 0, 20, 1, 1, 0]], 60, 36)
  const [mesh] = scene.children
  mesh.userData.range(new Vector3(12, 1.7, 22), false, false)
  expect(mesh.visible).toBe(true)
  mesh.userData.range(new Vector3(140, 1.7, 20), false, false)
  expect(mesh.visible).toBe(false)
  mesh.userData.range(new Vector3(60, 1.7, 20), true, false)
  expect(mesh.visible).toBe(false)
})

test('a long bed is split so that its far end drops out on a phone', () => {
  const scene = new Group()
  const row = Array.from({ length: 60 }, (_, i) => [0, 0, i, 1, 1, 0])
  bedMesh(scene, grassTuft(), undefined, row, 60, 30)
  expect(scene.children.length).toBeGreaterThan(2)
  expect(scene.children.reduce((sum, m) => sum + m.count, 0)).toBe(60)
  for (const mesh of scene.children) mesh.userData.range(new Vector3(0, 1.7, -2), true, false)
  const drawn = scene.children.filter(m => m.visible).reduce((sum, m) => sum + m.count, 0)
  expect(drawn).toBeGreaterThan(20)
  expect(drawn).toBeLessThan(50)
})

test('the Del Mar name wall rises from wood chips crowded with stalks', () => {
  const tall = new Set()
  let chips = 0, corners = []
  const ground = grid.elevation
  const point = (x, y, z) => {
    expect(inChenBed(x, z)).toBe(true)
    if (y - ground(x, z) > .3) tall.add(Math.floor(x) + ',' + Math.floor(z))
    corners.push(y - ground(x, z))
    if (corners.length === 3) {
      if (corners.every(h => Math.abs(h) < .06)) chips++
      corners = []
    }
  }
  chenGarden({
    fine: draw => draw(),
    vertex: point,
    quad(a, b, c, d) { for (const v of [a, b, c, a, c, d]) point(...v) },
  }, ground)
  let cells = 0, filled = 0
  for (let x = -237; x < -231; x++)
    for (let z = -345; z < -340; z++, cells++) filled += tall.has(x + ',' + z)
  expect(filled / cells).toBeGreaterThan(.9)
  expect(chips).toBeGreaterThan(500)
})

test('one flowering mat covers the Linde sign bed and stays off the walk', () => {
  const pads = lindeMat(grid.elevation)
  expect(pads.length).toBeLessThan(320)
  for (let u = -156.3; u < -145.4; u += .17)
    for (let v = 183.1; v < 186.15; v += .17) {
      if (Math.abs(u + 153) < 1.6 && Math.abs(v - 185.39) < .45) continue
      expect(pads.some(([x, , z, r]) => Math.hypot(u - x, v - z) < r), [u, v].join()).toBe(true)
    }
  for (const [x, , z, r, h] of pads) {
    expect(z + r * .6).toBeLessThan(186.75)
    expect(lindeBed(x, z)).toBe(true)
    // The grey foot and the lettering stand clear of the leaves.
    expect(h).toBeLessThan(.43)
    const dx = Math.max(0, Math.abs(x + 153) - 1.305), dz = Math.max(0, Math.abs(z - 185.39) - .175)
    expect(Math.hypot(dx, dz)).toBeGreaterThan(r * .45)
  }
})

test('the Braun frontage on Wilson is river cobbles, soil and grass rather than lawn', () => {
  const beds = [ring(-227.69, 391.44), ring(-227.69, 408.55)]
  const { cobbles, tufts, mats } = braunFrontage(grid.elevation)
  for (const [x, , z] of [...cobbles, ...tufts, ...mats]) {
    expect(beds.some(b => inside(b, x, z)), [x, z].join()).toBe(true)
    expect(braunBed(x, z)).toBe(true)
  }
  expect(cobbles.length).toBeGreaterThan(70)
  expect(cobbles.length).toBeLessThan(220)
  expect(tufts.length).toBeGreaterThan(70)
  const mean = list => list.reduce((sum, [x]) => sum + x, 0) / list.length
  // Stones lie toward the wall and the grasses toward the pavement.
  expect(mean(cobbles) - mean(tufts)).toBeGreaterThan(1.5)
  expect(braunBed(-232, 407.3)).toBe(false)
  expect(braunBed(-233, 374)).toBe(false)
  expect(braunBed(-240, 400)).toBe(false)
})

test('a continuous hedge with tall shrubs fronts the Browne porch and windows', () => {
  const shrubs = []
  browneGarden({ shape() {}, steps: { shrubs } }, () => 0)
  const bed = ring(184.13, -6.11)
  // The hedge's sprays start at the soil; the taller shrubs stand on stems.
  const front = shrubs.filter(([x, y, z]) => y < .2 && z < -9.5 && x > 167.5)
    .sort((a, b) => a[0] - b[0])
  expect(front[0][0]).toBeLessThan(168.4)
  expect(front.at(-1)[0]).toBeGreaterThan(182.8)
  front.slice(1).forEach((s, i) => expect(s[0] - front[i][0]).toBeLessThan(.75))
  for (const [x, y, z, h] of front) {
    expect(inside(bed, x, z), [x, z].join()).toBe(true)
    expect(y + h).toBeLessThan(1.1)
  }
  const tall = shrubs.filter(([x, y, z, h]) => x > 168.4 && z > -10.4 && y + h > 1.75)
  expect(tall.length).toBeGreaterThanOrEqual(5)
  for (const [x, , z] of shrubs)
    expect(x > 161.35 && x < 163.65 && z > -13 && z < -7.3).toBe(false)
})

test('the shrubs below the Browne sign close up into one mass', () => {
  const shrubs = []
  browneGarden({ shape() {}, steps: { shrubs } }, () => 0)
  const under = shrubs.filter(([x, , z]) => x > 164 && x < 169.6 && z > -9.16)
    .sort((a, b) => a[0] - b[0])
  under.slice(1).forEach((s, i) =>
    expect(s[0] - under[i][0], String(s[0])).toBeLessThan((s[4] + under[i][4]) * .42))
})
