import { describe, expect, it } from 'vitest'
import { eastRacks, roofServices, solarBanks, westTie, westTab } from '../src/world/bechtel/bechtelRoofPlan'
import { bechtelRoof } from '../src/world/bechtel/bechtelRoof'
import { bechtel } from '../src/world/bechtel/bechtel'
import { eastLink, hallRoof, northLink, wings } from '../src/world/bechtel/pavilionPlan'

const base = 20
// Adjoining wing outlines can differ by 2 cm at a shared wall.
const slack = .021

const rectangle = (x, z, w, d) => [
  [x - w / 2, z - d / 2], [x + w / 2, z - d / 2],
  [x + w / 2, z + d / 2], [x - w / 2, z + d / 2],
]
const passage = ([x, z, X, Z, A, B, C, D]) => [[x, z], [X, Z], [C, D], [A, B]]
const residence = (outline, levels) => ({
  outline, cap: levels * 3.67 + .13,
})
const roofs = [
  ...wings.map(([x, z, w, d, levels]) => residence(rectangle(x, z, w, d), levels)),
  ...[northLink, eastLink].map(link => residence(passage(link), link[8])),
  { outline: hallRoof, cap: 5.52 },
]

function within([x, z], outline) {
  const sides = outline.map(([ax, az], i) => {
    const [bx, bz] = outline[(i + 1) % outline.length]
    return ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / Math.hypot(bx - ax, bz - az)
  })
  return sides.every(s => s > -slack) || sides.every(s => s < slack)
}

// Sample the whole footprint, since two items cross a joint between roofs.
function supported({ x, z, w, d }, candidates) {
  for (let i = 0; i <= 40; i++)
    for (let j = 0; j <= 40; j++) {
      const point = [x + (i / 40 - .5) * w, z + (j / 40 - .5) * d]
      if (!candidates.some(roof => within(point, roof.outline))) return false
    }
  return true
}

const close = (a, b) => Math.abs(a - b) < 1e-6
const isModule = ([, , , w, h, d]) => w === .97 && h === .035 && d === 1.89

function draw() {
  const boxes = []
  bechtelRoof({ box: (...args) => boxes.push(args), fine: f => f() }, base)
  return boxes
}

describe('Bechtel roof plan', () => {
  it('keeps the 18 fitted centres and estimated module counts', () => {
    expect(solarBanks.map(({ name, x, z, cols, rows }) => [name, x, z, cols, rows])).toEqual([
      ['NW1', 25.05, -330.70, 11, 2],
      ['NW2', 35.35, -331.77, 9, 2],
      ['NW3', 59.05, -330.40, 20, 2],
      ['NW4', 59.95, -324.28, 18, 3],
      ['NE1', 88.20, -335.55, 19, 2],
      ['NE2', 86.65, -329.44, 15, 3],
      ['NE3', 96.32, -328.40, 4, 2],
      ['W1', 23.60, -309.74, 5, 3],
      ['W2', 31.87, -309.74, 5, 3],
      ['W3', 27.64, -302.70, 13, 3],
      ['W4', 27.64, -295.48, 13, 3],
      ['E2', 110.44, -319.23, 6, 2],
      ['E3', 110.44, -311.31, 6, 3],
      ['E4', 110.44, -304.12, 6, 3],
      ['P1', 75.60, -293.22, 15, 2],
      ['P4', 86.75, -292.20, 7, 1],
      ['P2', 81.00, -288.14, 25, 3],
      ['P3', 77.45, -281.89, 22, 2],
    ])
  })

  it('keeps all seven pale volumes and three tilted racks at their fitted size', () => {
    const services = [...roofServices, ...eastRacks]
    expect(services.map(({ name, x, z, w, d }) => [name, x, z, w, d])).toEqual([
      ['NW-A', 35.6, -326.10, 6.4, 2.5],
      ['NW-B', 43.35, -325.33, 3.2, 3.3],
      ['NW-C', 31.58, -322.60, 3.3, 2.7],
      ['NE-A', 107.18, -336.35, 11.80, 3.80],
      ['NE-B', 111.70, -329.15, 4.10, 1.60],
      ['G-A', 39.00, -282.95, 8.50, 2.40],
      ['E-A', 106.45, -288.40, 1.90, 3.60],
      ['E-B', 104.00, -281.05, 5.65, 2.00],
      ['E-C', 111.70, -281.05, 5.65, 2.00],
      ['E-D', 111.70, -286.60, 5.65, 2.00],
    ])
    const rises = [1.8, 1.7, 1.3, 1.7, 1.7, 1.9, 1.6, 2.4, 2.5, 2.5]
    services.forEach(({ bottom, top, slope=0, d }, i) => expect(top + slope*d/2 - bottom).toBeCloseTo(rises[i], 6))
  })

  it.each([...solarBanks, westTie, westTab])('rests $name on a modelled roof', bank => {
    expect(supported(bank, roofs.filter(roof => close(roof.cap, bank.bottom)))).toBe(true)
  })

  it.each([...roofServices, ...eastRacks])('rests $name on a modelled roof', service => {
    expect(supported(service, roofs.filter(roof => close(roof.cap, service.bottom)))).toBe(true)
  })

  it('carries E3 across the joint between the east link and wing', () => {
    const bank = solarBanks.find(({ name }) => name === 'E3')
    const link = passage(eastLink), wing = rectangle(...wings[4].slice(0, 4))
    const north = [bank.x, bank.z - bank.d / 2], south = [bank.x, bank.z + bank.d / 2]
    expect(within(north, link)).toBe(true)
    expect(within(north, wing)).toBe(false)
    expect(within(south, wing)).toBe(true)
    expect(within(south, link)).toBe(false)
  })

  it('separates every bank and service volume', () => {
    const items = [...solarBanks, westTie, westTab, ...roofServices, ...eastRacks]
    const overlaps = items.flatMap((a, i) => items.slice(i + 1)
      .filter(b => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.z - b.z) < (a.d + b.d) / 2)
      .map(b => `${a.name}/${b.name}`))
    expect(overlaps).toEqual([])
  })
})

describe('Bechtel roof model', () => {
  it('draws every module inside its bank on the fitted plane', () => {
    const modules = draw().filter(isModule)
    expect(modules).toHaveLength(537+3+2) // Eighteen main fields, west bridge and northwest tab.
    for (const { name, x, z, w, d, cols, rows, top, slope } of [...solarBanks,westTie,westTab]) {
      const own = modules.filter(([X, Y, Z, W, , D]) =>
        Math.abs(X - x) + W / 2 <= w / 2 && Math.abs(Z - z) + D / 2 <= d / 2 &&
        close(Y, base + top - (Z-z)*slope - .0175*Math.hypot(1,slope)))
      expect(own, name).toHaveLength(cols * rows)
    }
  })

  it('draws each service volume as a body and a cap curb', () => {
    const boxes = draw()
    for (const { name, x, z, w, d, bottom, top } of roofServices) {
      const own = boxes.filter(([X, , Z]) => X === x && Z === z)
      expect(own, name).toHaveLength(2)
      expect(Math.max(...own.map(box => box[3]))).toBe(w)
      expect(Math.max(...own.map(box => box[5]))).toBe(d)
      expect(Math.max(...own.map(box => box[1] + box[4] / 2))).toBeCloseTo(base + top, 6)
      expect(Math.min(...own.map(box => box[1] - box[4] / 2))).toBeLessThan(base + bottom)
    }
  })

  it('replaces the centred banks on the full residence', () => {
    const boxes = []
    const target = {
      box: (...args) => boxes.push(args), fine: f => f(), count: 0,
      steps: undefined, contacts: undefined, uplight: undefined,
    }
    const batch = new Proxy(target, { get: (t, key) => key in t ? t[key] : () => {} })
    bechtel(batch, batch, { base }, () => base)
    expect(boxes.filter(isModule)).toEqual(draw().filter(isModule))
  })
})
