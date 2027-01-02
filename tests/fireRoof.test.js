import { describe, expect, test } from 'vitest'
import data from '../public/data/campus.json'
import { buildingIndex, inside, obscured, roofAt, settledAltitude } from '../src/gameplay/geo'
import { createContacts } from '../src/gameplay/contacts'
import { flightBlocked, obstruction } from '../src/gameplay/navigation'
import { fireStation } from '../src/world/north/chester'
import { crossesFire, fireContact, fireHeight, limits, peak, soffit } from '../src/world/north/fireRoof'
import { flightPanels } from '../scripts/flight-panels.mjs'
import { placeBuilding } from '../src/world/kit/foundations'
import { rejected, roofSamples, steps, topSurface } from './roofSamples'
import { grid } from './terrainFixture'

// LA-B23 survey levels, kept as literals so the plan cannot drift with them.
const cx = 266.08, cz = -394.09, R = 8.13
const screenTop = 13.01, housingTop = 13.77, roofTop = 10.43
const gable = (z) => 11.71 - .037 * Math.abs(z + 394.15)
// The local ground that puts the retained membrane at Y10.43.
const ground = 4.345

function record() {
  const boxes = [], quads = [], poles = []
  const known = {
    box(x, y, z, D, H, W, color, a = 0) {
      const turned = Math.abs(Math.cos(a)) < 1e-9
      const w = (turned ? W : D) / 2, d = (turned ? D : W) / 2
      boxes.push({
        left: x - w, right: x + w, north: z - d, south: z + d,
        bottom: y - H / 2, top: y + H / 2, color,
      })
    },
    quad(...args) {
      const p = args.slice(0, 4)
      const [e, f] = [p[1], p[2]].map((v) => v.map((n, i) => n - p[0][i]))
      const normal = [
        e[1] * f[2] - e[2] * f[1],
        e[2] * f[0] - e[0] * f[2],
        e[0] * f[1] - e[1] * f[0],
      ]
      const size = Math.hypot(...normal)
      quads.push({
        p,
        normal: normal.map((n) => n / size),
        centre: [0, 1, 2].map((i) => p.reduce((sum, v) => sum + v[i], 0) / 4),
      })
    },
    cyl(x, y, z, r, h) {
      if (r === .053) poles.push({ x, z, top: y + h / 2 })
    },
  }
  const builder = new Proxy(known, { get: (o, key) => o[key] ?? (() => {}) })
  fireStation(builder, () => ground)
  return { boxes, poles, quads: quads.filter(({ p }) => p.every((v) => v[1] > 10)) }
}
const drawn = record()

function hasBox(expected) {
  return drawn.boxes.some((box) =>
    Object.entries(expected).every(([key, value]) => Math.abs(box[key] - value) < .002))
}

describe('surveyed heights', () => {
  test('the screen is a thin western semicircle around a lower interior', () => {
    for (let i = 0; i <= 20; i++) {
      const a = i * Math.PI / 20
      const at = (r) => fireHeight(cx - r * Math.sin(a) - 1e-6, cz - r * Math.cos(a))
      expect(at(R)).toBe(screenTop)
      expect(at(R - .1)).toBeLessThan(11.8)
      expect(at(R + .1)).toBeLessThan(11.8)
    }
    for (let i = 1; i < 20; i++) {
      const a = i * Math.PI / 20
      expect(fireHeight(cx + R * Math.sin(a), cz - R * Math.cos(a))).not.toBe(screenTop)
    }
    expect(fireHeight(262, -394.15)).toBeCloseTo(11.71, 6)
    expect(fireHeight(259.5, cz)).toBe(roofTop)
  })

  test('the housing takes the place of the old equipment box', () => {
    expect(fireHeight(266.15, -406.95)).toBe(housingTop)
    expect(fireHeight(270.05, -401.05)).toBe(housingTop)
    expect(peak).toBe(housingTop)
    // The former box reached this point east of the surveyed housing.
    expect(fireHeight(272.5, -403)).toBeCloseTo(gable(-403), 6)
    expect(fireHeight(268, -400.9)).toBeCloseTo(gable(-400.9), 6)
  })

  test('one shallow gable stops at the retained east strip', () => {
    for (const z of [-405, -400, -394.15, -390, -383.5])
      expect(fireHeight(280, z)).toBeCloseTo(gable(z), 6)
    for (const z of [-405.35, -383.25]) expect(fireHeight(280, z)).toBe(11.76)
    for (const z of [-407, -381.5]) expect(fireHeight(280, z)).toBe(11.2)
    for (let x = 288.1; x < 292.3; x += .3)
      for (const z of [-407, -405.35, -394, -383.25, -381])
        expect(fireHeight(x, z)).toBe(roofTop)
  })

  test('the overhang is included and the open air beyond it is not', () => {
    expect(limits).toEqual([253.58, -409.15, 292.98, -379.21])
    expect(fireHeight(253.8, -394)).toBe(10.255)
    expect(fireHeight(274, -408.3)).toBe(roofTop)
    for (const [x, z] of [[253.5, -394], [293.1, -394], [274, -409.3], [274, -379.1]])
      expect(fireHeight(x, z)).toBeUndefined()
  })
})

describe('drawn geometry', () => {
  test('the retained eaves match the shared contact levels', () => {
    expect(hasBox({
      left: 253.58, right: 292.98, north: -409.15, south: -379.21, bottom: soffit, top: 10.255,
    })).toBe(true)
    expect(hasBox({
      left: 254.25, right: 292.31, north: -408.435, south: -379.925, top: roofTop,
    })).toBe(true)
  })

  test('only the housing box rises above the trim', () => {
    const tall = drawn.boxes.filter((box) => box.top > 11.77)
    expect(tall).toHaveLength(1)
    expect(hasBox({ left: 266.1, right: 270.1, north: -407, south: -401, top: housingTop })).toBe(true)
  })

  test('every raised box and upward face meets the analytic roof', () => {
    const raised = drawn.boxes.filter((box) => box.top > 10.6)
    expect(raised).toHaveLength(5)
    for (const { top, bottom, right, south, north } of raised) {
      expect(fireHeight(right - .05, (north + south) / 2)).toBeCloseTo(top, 6)
      expect(bottom).toBeLessThan(roofTop)
    }
    const up = drawn.quads.filter(({ normal }) => normal[1] > .9)
    expect(up.length).toBeGreaterThan(20)
    for (const { centre: [x, y, z] } of up) expect(fireHeight(x, z)).toBeCloseTo(y, 3)
  })

  test('the screen is opaque from both sides and closed at its ends', () => {
    const faces = drawn.quads.filter(({ p, normal }) =>
      Math.abs(normal[1]) < .01 && p.some((v) => v[1] === screenTop))
    const count = { outer: 0, inner: 0, end: 0 }
    for (const { p, normal, centre } of faces) {
      const dx = centre[0] - cx, dz = centre[2] - cz
      expect(Math.min(...p.map((v) => v[1]))).toBeLessThan(roofTop)
      if (Math.abs(dx) < 1e-6) {
        expect(normal[0]).toBeCloseTo(1, 6)
        count.end++
        continue
      }
      const outer = Math.hypot(dx, dz) > R
      expect(Math.sign(normal[0] * dx + normal[2] * dz)).toBe(outer ? 1 : -1)
      count[outer ? 'outer' : 'inner']++
    }
    expect(count.end).toBe(2)
    expect(count.outer).toBeGreaterThan(20)
    expect(count.inner).toBe(count.outer)
  })

  test('raised parts stand on the walls, clear of the flagpoles and doors', () => {
    // The west wing and main block carry everything above the membrane.
    const points = [
      ...drawn.boxes.filter((box) => box.top > 10.6)
        .flatMap((o) => [[o.left, o.north], [o.right, o.south]]),
      ...drawn.quads.flatMap(({ p }) => p.map(([x, , z]) => [x, z])),
    ]
    for (const [x, z] of points) {
      expect(x).toBeGreaterThan(254.94)
      expect(x).toBeLessThan(289.1)
      expect(z).toBeGreaterThan(-407.8)
      expect(z).toBeLessThan(-380.52)
    }
    expect(drawn.poles).toHaveLength(2)
    for (const { x, z, top } of drawn.poles) {
      expect(Math.abs(x - 278.83)).toBeCloseTo(2.38, 6)
      expect(top).toBeCloseTo(ground + 11, 6)
      expect(fireHeight(x, z)).toBe(10.255)
    }
    expect(drawn.boxes.filter(({ color }) => color === '#a5aaa9')).toHaveLength(24)
  })
})

describe('camera contacts', () => {
  test('the screen blocks both sides for its finite height', () => {
    const at = (r, bottom = 12, top = 12.5) => fireContact(cx - r, cz, bottom, top)
    for (const r of [R - .17, R, R + .17]) expect(at(r)).toBe(screenTop)
    for (const r of [R - .21, R + .21]) expect(at(r)).toBeUndefined()
    expect(at(R, 13.4, 13.9)).toBe(screenTop)
    expect(at(R, 13.47, 13.9)).toBeUndefined()
    expect(fireContact(cx + .1, cz + R, 12.3, 12.8)).toBe(screenTop)
    expect(fireContact(cx + .14, cz + R, 12.3, 12.8)).toBeUndefined()
  })

  test('the housing and the gable keep the same roof clearance', () => {
    expect(fireContact(270.2, -404, 12.5, 13)).toBe(housingTop)
    expect(fireContact(270.24, -404, 12.5, 13)).toBeUndefined()
    expect(fireContact(268, -404, 14.3, 15)).toBeUndefined()
    expect(fireContact(280, -394.15, 12.1, 12.6)).toBeCloseTo(11.71, 6)
    expect(fireContact(280, -394.15, 12.2, 12.6)).toBeUndefined()
  })

  test('a camera under the eaves stays clear until it meets the soffit', () => {
    expect(fireContact(274, -408.8, 7, 9.9)).toBeUndefined()
    expect(fireContact(274, -408.8, 9.8, 10.1)).toBe(10.255)
    expect(fireContact(274, -409.3, 9.8, 10.1)).toBeUndefined()
  })
})

describe('sightlines', () => {
  const crosses = ([x, y, z], [X, Y, Z], start, end) =>
    crossesFire({ x, y, z }, X - x, Y - y, Z - z, start, end)

  test('the thin screen hides its interior from the west only', () => {
    expect(crosses([250, 12, cz], [262, 12, cz])).toBe(true)
    expect(crosses([250, 14, cz], [262, 11.9, cz])).toBe(true)
    expect(crosses([250, 13.1, cz], [262, 13.1, cz])).toBe(false)
    expect(crosses([286, 12.2, cz], [262, 12.2, cz])).toBe(false)
    expect(crosses([286, 12.2, cz], [255, 12.2, cz])).toBe(true)
    expect(crosses([250, 12, cz], [262, 12, cz], 0, .6)).toBe(false)
  })

  test('vertical views and views below the eaves use the exact faces', () => {
    expect(crosses([268, 20, -404], [268, 15, -404])).toBe(false)
    expect(crosses([268, 20, -404], [268, 13, -404])).toBe(true)
    expect(crosses([274, 6, -412], [274, 8, -408.5])).toBe(false)
    expect(crosses([274, 6, -408.8], [274, 12, -408.8])).toBe(true)
  })

  test('no densely sampled hit is missed', () => {
    let hits = 0, misses = 0
    for (let i = 0; i < 240; i++) {
      const a = i * 2.39996, b = a + 2 + (i % 7) * .4
      const from = [273 + 26 * Math.cos(a), 10.5 + (i % 9) * .6, -394 + 22 * Math.sin(a)]
      const to = [273 + 24 * Math.cos(b), 10.7 + (i % 5) * .8, -394 + 20 * Math.sin(b)]
      let sampled = false
      for (let k = 0; k <= 2000 && !sampled; k++) {
        const [x, y, z] = from.map((v, axis) => v + (to[axis] - v) * k / 2000)
        sampled = y > soffit + 1e-6 && y < fireHeight(x, z) - 1e-6
      }
      const crossed = crosses(from, to)
      if (sampled) expect(crossed).toBe(true)
      if (crossed) hits++
      else misses++
    }
    expect(hits).toBeGreaterThan(20)
    expect(misses).toBeGreaterThan(20)
  })
})

const built = roofSamples('290')
built.top = topSurface(built)
const o = built.o
const index = buildingIndex([o])
const contacts = createContacts()
fireStation(new Proxy({ contacts }, { get: (t, k) => t[k] ?? (() => {}) }), grid.elevation)
const walk = Object.assign((x, z) => grid.elevation(x, z), { contacts })
const dry = () => false
const flying = (x, z, eye) => flightBlocked(index, dry, walk, x, z, eye)
const settled = (x, z, eye) => {
  const y = walk(x, z)
  return y + settledAltitude(index, walk, { x, z, alt: eye - y })
}

describe('the built station', () => {
  test('the walls stay under the eaves', () => {
    for (const [x, z] of o.p) {
      expect(x).toBeGreaterThan(limits[0])
      expect(x).toBeLessThan(limits[2])
      expect(z).toBeGreaterThan(limits[1])
      expect(z).toBeLessThan(limits[3])
    }
    expect(o.top).toBe(peak)
  })

  test('the roof query matches the drawn triangles across the eaves', () => {
    let checked = 0
    for (let x = limits[0] + .07; x < limits[2]; x += .41)
      for (let z = limits[1] + .09; z < limits[3]; z += .43) {
        const y = built.top(x, z), query = fireHeight(x, z)
        expect(Math.abs(y - query), `${x},${z}: drawn ${y}, query ${query}`).toBeLessThan(.05)
        expect(roofAt(o, x, z)).toBe(query)
        checked++
      }
    expect(checked).toBeGreaterThan(6000)
  }, 60000)

  test.each([
    ['housing', 268, -405, 14.1, 15.77],
    ['screen', 257.96, -394.09, 13.9, 15.01],
    ['projecting eave', 292.75, -388, 9.7, 12.255],
  ])('a flight touching the %s recovers above it', (_, x, z, eye, rest) => {
    expect(flying(x, z, eye)).toBeTruthy()
    expect(settled(x, z, eye)).toBeCloseTo(rest, 1)
    expect(flying(x, z, rest + .02)).toBeFalsy()
  })

  test('a flight passes under the eaves and shelters there', () => {
    expect(flying(292.75, -388, 9.4)).toBeFalsy()
    expect(index.shelter(292.75, -388, walk(292.75, -388))).toBeCloseTo(10.255, 3)
  })

  const ray = (a, b) => obscured(index, { x: a[0], y: a[1], z: a[2] }, { x: b[0], y: b[1], z: b[2] })

  test('the roof hides only what lies behind it', () => {
    expect(ray([247, 12.95, -394.09], [302, 12.95, -394.09])).toBe(true)
    expect(ray([247, 13.6, -394.09], [302, 13.6, -394.09])).toBe(false)
    expect(ray([247, 10.12, -408.8], [302, 10.12, -408.8])).toBe(true)
    expect(ray([247, 7, -408.8], [302, 7, -408.8])).toBe(false)
    // Over the eastern strip, above the drawn roof but near it.
    expect(ray([285, 11.95, -412], [285, 11.95, -376])).toBe(false)
    expect(ray([285, 11.6, -412], [285, 11.6, -376])).toBe(true)
    expect(ray([285, 8.6, -412], [285, 8.6, -376])).toBe(true)
  })

  const piers = Array.from({ length: 8 }, (_, i) => [252.48, -394.08 - (i - 3.5) * 3])
  const poles = [[276.45, -409.13], [281.21, -409.13]]

  test('the canopy piers and flagpoles stop walkers, riders and low flight', () => {
    for (const [x, z] of [...piers, ...poles]) {
      for (const bike of [false, true])
        expect(obstruction(index, dry, walk, x, z, undefined, bike), `${x},${z}`).toBeTruthy()
      expect(flying(x, z, 6), `${x},${z}`).toBeTruthy()
    }
    // The timber slats stop a flight, with room left between them and the eaves.
    expect(flying(253.75, -394.08, 7.49)).toBeTruthy()
    expect(flying(253.75, -394.08, 9.2)).toBeFalsy()
  })

  test('the gaps between the piers and the apron stay open', () => {
    for (let z = -403.08; z < -385; z += 3)
      for (let x = 251; x <= 254.1; x += .31)
        for (const bike of [false, true])
          expect(obstruction(index, dry, walk, x, z, undefined, bike), `${x},${z}`).toBeFalsy()
    for (const x of [274.06, 278.83, 283.6])
      expect(obstruction(index, dry, walk, x, -409.13, undefined, false)).toBeFalsy()
    expect(obstruction(index, dry, walk, 274.8595, -417.765, undefined, false)).toBeFalsy()
  })

  test('the room server keeps the overhang and the piers solid', () => {
    // The panel bake also reads the two buildings it always expects.
    const buildings = ['014', '057', '290'].map((code) => {
      const b = structuredClone(data.buildings.find((item) => item.code === code))
      placeBuilding(b, grid.elevation)
      return b
    })
    const ground = Object.assign((x, z) => grid.elevation(x, z), { terrain: grid.elevation })
    const panels = flightPanels(buildings, ground)
    const at = (x, z, y) =>
      panels.some(([l, r, t, d, lo, hi]) => x >= l && x <= r && z >= t && z <= d && y - 1 < hi && y + .25 > lo)
    expect(at(292.75, -388, 10.5)).toBe(true)
    expect(at(292.75, -388, 9.4)).toBe(false)
    expect(at(292.75, -388, 11.9)).toBe(false)
    expect(at(274, -408.8, 11.7)).toBe(true)
    for (const [x, z] of [...piers, ...poles]) expect(at(x, z, 6), `${x},${z}`).toBe(true)
    // Nor may it refuse a pose which the browser allows beside the eaves.
    const sides = [...steps(253.2, 254.4, .03), ...steps(292.6, 293.4, .03)]
    expect(rejected(panels, flying, sides, [-394], [9.3, 12.2])).toEqual([])
    const ends = [...steps(-409.5, -408.2, .03), ...steps(-380.1, -378.9, .03)]
    expect(rejected(panels, flying, [274], ends, [9.3, 12.2])).toEqual([])
  })
})
