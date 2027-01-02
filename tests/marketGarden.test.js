import { describe, expect, it } from 'vitest'
import data from '../public/data/campus.json'
import { bounds } from '../src/gameplay/geo'
import { plantingMask } from '../src/world/grounds/planting'
import { inside } from '../src/engine/polygons'
import { edgeDistance, marketBeds, plantLook, plantMarket, reach } from '../src/world/hameetman/marketGarden'

const boxes = [
  [107.42, 52.71, 111.38, 61.17],
  [110.11, 62.32, 115.71, 65.63],
]
const level = (x, z) => 0.01 * x - 0.02 * z
const open = () => false

function canvas() {
  const fills = []
  let path = []
  return {
    fills,
    beginPath() {
      path = []
    },
    moveTo(...p) {
      path.push(p)
    },
    lineTo(...p) {
      path.push(p)
    },
    arc(x, z, r) {
      path.push([x, z, r])
    },
    fill() {
      fills.push({ style: this.fillStyle, path })
    },
  }
}

// Stand in for the seeded plants, on the 1.38 m grid used by gardenBeds.
function seeded() {
  const list = []
  for (const [l, t, r, d] of boxes)
    for (let x = l + 0.4; x < r; x += 1.38)
      for (let z = t + 0.4; z < d; z += 1.38)
        if (marketBeds(data.surfaces).some(({ ring }) => inside(ring, x, z)))
          list.push([x, level(x, z), z, 0.33 + 0.46 * Math.abs(Math.sin(x * 3 + z))])
  return list
}

const plant = (tiles, blocked = open, ctx = canvas()) =>
  plantMarket(tiles, data.surfaces, level, ctx, blocked)
const added = (tiles) =>
  Object.values(tiles)
    .flat()
    .filter((s) => s?.[4]?.turn !== undefined)

describe('Market garden beds west of Hameetman', () => {
  it('selects only the two surveyed contours', () => {
    const beds = marketBeds(data.surfaces)
    expect(beds).toHaveLength(2)
    beds.forEach(({ ring }, i) =>
      bounds(ring).forEach((v, j) => expect(v).toBeCloseTo(boxes[i][j], 2)),
    )
    const moved = beds.map(({ ring }) => ['Planting beds', ring.map(([x, z]) => [x + 0.05, z])])
    const lawn = beds.map(({ ring }) => ['Lawn areas', ring])
    expect(marketBeds([...moved, ...lawn])).toEqual([])
  })

  it('leaves other surfaces, plants and tiles untouched', () => {
    const near = [106.2, 0, 57, 0.5],
      crossing = [110.6, 0, 61.6, 0.4],
      far = [-20, 0, 40, 0.6]
    const tiles = { '-1,0': [far, null], '1,0': [near, null, crossing] }
    const before = structuredClone(tiles)
    const result = plant(tiles)
    expect(tiles).toEqual(before)
    expect(Object.keys(result)).toEqual(['-1,0', '1,0'])
    expect(result['-1,0']).toEqual([far, null])
    expect(result['1,0'][0]).toBe(near)
    expect(result['1,0'][1]).toBeNull()
    expect(result['1,0'][2]).toBe(crossing)

    const ctx = canvas()
    expect(plantMarket(tiles, [], level, ctx, open)).toBe(tiles)
    expect(ctx.fills).toEqual([])
  })

  it('restyles the seeded plants in place as dark mounds and a bright fringe', () => {
    const list = seeded()
    const result = plant({ '1,0': list })['1,0'].slice(0, list.length)
    const styles = { mound: [], blade: [] }
    result.forEach((s, i) => {
      if (!s) return
      expect(s.slice(0, 3)).toEqual(list[i].slice(0, 3))
      expect(s[4].turn).toBeUndefined()
      const [r, g] = s[4].tint
      styles[g < 0.8 ? 'mound' : 'blade'].push(s)
      expect(r).toBeLessThan(1.6)
    })
    expect(styles.mound.length).toBeGreaterThan(3)
    expect(styles.blade.length).toBeGreaterThan(0)
    for (const [, , , h, { rise }] of styles.mound) expect(h * rise).toBeLessThan(0.6)
  })

  it('adds a nearly continuous west fringe of varied blades', () => {
    const extra = added(plant({}))
    expect(extra.length).toBeGreaterThanOrEqual(18)
    expect(extra.length).toBeLessThanOrEqual(35)
    const [{ ring }] = marketBeds(data.surfaces)
    expect(extra.every(([x, , z]) => inside(ring, x, z))).toBe(true)
    const zs = [...new Set(extra.map((s) => s[2]))].sort((a, b) => a - b)
    expect(zs[0]).toBeLessThan(54)
    expect(zs.at(-1)).toBeGreaterThan(59.5)
    zs.slice(1).forEach((z, i) => expect(z - zs[i]).toBeLessThan(0.75))
    const heights = extra.map(([, , , h]) => h)
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.08)
    expect(new Set(extra.map((s) => s[4].tint.join())).size).toBeGreaterThan(10)
    for (const [
      x,
      y,
      z,
      ,
      {
        tint: [r, g, b],
      },
    ] of extra) {
      expect(y).toBe(level(x, z))
      expect(Math.min(r, g)).toBeGreaterThan(1.5 * b)
    }
  })

  it('keeps foliage off the crosswalk, paving and blocked approaches', () => {
    const paved = plantingMask(data)
    const list = seeded()
    const beds = marketBeds(data.surfaces)
    const result = plant({ '1,0': list }, (x, z) => paved(x, z, 0.18))
    for (const [x, , z, h] of result['1,0'].filter(Boolean)) {
      const r = h * reach
      expect(z < 61.5 ? z + r <= 61.001 : z - r >= 61.999).toBe(true)
      const { ring } = beds.find((bed) => inside(bed.ring, x, z))
      expect(r).toBeLessThanOrEqual(edgeDistance(ring, x, z) + 0.201)
    }
    expect(added(result).every(([x, , z]) => !paved(x, z, 0.18))).toBe(true)
    // The hydrant bed only restyles the plants it already had.
    expect(added(result).every((s) => s[2] < 61)).toBe(true)
    expect(added(plant({ '1,0': list }, () => true))).toEqual([])
  })

  it('paints mulch inside the two contours, below the contact shade', () => {
    const ctx = canvas()
    const result = plant({ '1,0': seeded() }, open, ctx)
    const beds = marketBeds(data.surfaces)
    beds.forEach(({ ring, holes }, i) => expect(ctx.fills[i].path).toEqual([ring, ...holes].flat()))
    const shades = ctx.fills.slice(beds.length)
    expect(shades).toHaveLength(result['1,0'].filter(Boolean).length)
    expect(shades.every(({ path }) => path.length === 1 && path[0][2] < 0.5)).toBe(true)
  })

  it('preserves the random sequence of every other plant', () => {
    let calls = 0
    const rand = () => (++calls, 0.5)
    const plain = plantLook([0, 0, 0, 0.4], rand)
    expect(calls).toBe(4)
    expect(plain.turn).toBeCloseTo(3.14)
    ;[1.01, 0.975, 1.055].forEach((v, i) => expect(plain.tint[i]).toBeCloseTo(v))
    expect(plain.rise).toBe(1.22)
    plantLook(null, rand)
    expect(calls).toBe(8)

    const list = seeded()
    const result = plant({ '1,0': list })['1,0']
    calls = 0
    for (const s of result) plantLook(s, rand)
    expect(calls).toBe(4 * list.length)
    const own = result.at(-1)
    expect(plantLook(own, rand)).toBe(own[4])
  })
})

it('keeps a darker core north of the crossing even where the seeded grid skipped the strip', () => {
  const [{ ring }] = marketBeds(data.surfaces)
  const core = added(plant({})).filter((s) => s[4].tint[1] < 0.8)
  expect(core.length).toBeGreaterThanOrEqual(5)
  expect(core.every(([x, , z]) => edgeDistance(ring, x, z) > 0.72)).toBe(true)
  expect(Math.max(...core.map((s) => s[2]))).toBeGreaterThan(59)
})

it('contrasts the green strappy planting with the dark mounds on the northbound approach', () => {
  const edges = added(plant({})).filter(s => s[4].rise > 1)
  expect(edges.length).toBeGreaterThan(8)
  for (const [,,,,{tint:[r,g,b]}] of edges) {
    expect(g).toBeGreaterThan(r)
    expect(g).toBeGreaterThan(2*b)
  }
})
