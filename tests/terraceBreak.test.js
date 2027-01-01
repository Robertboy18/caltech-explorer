import { expect, test } from 'vitest'
import { storefrontShader, panelGrid, stockroomGrid } from '../src/materials/terraceReflection'
import { hameetmanShop } from '../src/world/hameetman/hameetman'

const base = 1.26
const south = { x: 0, y: 0, z: 1 }

// Run the scalar cladding code from the shader itself. The stand-in for
// grout() marks integer lines at full strength, without the pixel filter.
function compile() {
  const body = storefrontShader
    .split('#endif')
    .pop()
    .replace(
      /float (\w+)\(([^)]*)\)\s*\{/g,
      (_, name, args) => `function ${name}(${args.replace(/\b(vec3|float) /g, '')}){`,
    )
    .replace(/\b(float|bool) (?=\w+\s*=)/g, 'let ')
  const library = {
    hameetmanY: base,
    abs: Math.abs,
    max: Math.max,
    vec2: (x, y) => [x, y],
    step: (edge, x) => (x < edge ? 0 : 1),
    mix: (a, b, t) => a * (1 - t) + b * t,
    clamp: (x, low, high) => Math.min(high, Math.max(low, x)),
    grout: (cell, w) => (cell.some((c) => Math.abs(c - Math.round(c)) < w) ? 1 : 0),
  }
  return new Function(
    ...Object.keys(library),
    `${body}\nreturn {cladding, gain:typeof panelGain==='function'?panelGain:null}`,
  )(...Object.values(library))
}
const { cladding, gain } = compile()

test('Brown’s north barrel has its own filtered panel grid',()=>{
  const joint=(x,y)=>cladding({x,y:y-.513,z:420.5},{x:0,y:0,z:-1})
  for(let i=-6;i<=6;i++) {
    const x=-59.9+2.55*i
    expect(joint(x,1.29)).toBe(1)
    expect(joint(x+.22,1.29)).toBe(0)
    expect(joint(x+.22,2.76)).toBe(1)
    expect(joint(x+.22,5.52)).toBe(0)
  }
})

test('bright white panels keep their texture and shadowed panels retain their exposure', () => {
  for (const light of [0, 0.1, 0.4, 0.66]) expect(gain(light)).toBe(1)
  let previous = 0.66
  for (const light of [0.75, 0.95, 1, 1.25, 1.6, 2.38, 3.49]) {
    const exposed = light * gain(light)
    expect(exposed).toBeGreaterThan(previous)
    expect(exposed).toBeLessThan(1)
    if (light > 1) expect(exposed).toBeGreaterThan(0.83)
    previous = exposed
  }
})
const at = (x, h, z = 67.88, normal = south) => cladding({ x, y: base + h, z }, normal)

// Centre and width of every seam met along a line.
function seams(from, to, sample) {
  const found = []
  let start = null
  for (let i = 0; i <= Math.round((to - from) / 0.001); i++) {
    const u = from + i * 0.001
    if (sample(u) > 0.5) start ??= u
    else if (start !== null) {
      found.push({ center: (start + u - 0.001) / 2, width: u - start })
      start = null
    }
  }
  return found
}
function expectCenters(found, centers) {
  expect(found).toHaveLength(centers.length)
  centers.forEach((c, i) => expect(found[i].center).toBeCloseTo(c, 2))
}

test('one bed joint runs the length of the stockroom below the upper panels', () => {
  expect(stockroomGrid.bed).toBe(1.98)
  for (const x of [115.72, 118, 120.33, 122.5, 123.58]) expect(at(x, 1.98)).toBe(1)
  expectCenters(
    seams(0, 4.1, (h) => at(116, h)),
    [1.98],
  )
})

test('the uprights break at the bed joint, two below and one above', () => {
  for (const h of [0.3, 1, 1.9]) {
    expectCenters(
      seams(115.71, 123.59, (x) => at(x, h)),
      [117.05, 119.09],
    )
  }
  for (const h of [2.06, 3, 4.08]) {
    expectCenters(
      seams(115.71, 123.59, (x) => at(x, h)),
      [121.4],
    )
  }
})

test('the lower seams match the upper grid in width and strength', () => {
  const upright = seams(118, 120, (x) => at(x, 5))[0]
  const bed = seams(5, 6, (h) => at(116, h))[0]
  expect(seams(116, 118, (x) => at(x, 1))[0].width).toBeCloseTo(upright.width, 2)
  expect(seams(1, 3, (h) => at(116, h))[0].width).toBeCloseTo(bed.width, 2)
  expect(at(117.05, 1)).toBe(at(118.98, 5))
})

test('the upper south courses keep their spacing', () => {
  expect(panelGrid).toEqual({ start: 4.12, step: 1.23, width: 3.28 })
  expectCenters(
    seams(115.72, 123.59, (x) => at(x, 5)),
    [118.98, 122.26],
  )
  expectCenters(
    seams(4.2, 7, (h) => at(116, h)),
    [5.35, 6.58],
  )
})

test('the west return keeps its own full-height courses', () => {
  const west = { x: -1, y: 0, z: 0 }
  expectCenters(
    seams(0.1, 4.1, (h) => at(115.69, h, 67, west)),
    [0.43, 1.66, 2.89],
  )
})

test('other walls stay plain below the upper panels', () => {
  const walls = [
    [123.7, 67.88, south], // Beside the shop glass.
    [140, 67.88, south],
    [118.81, 28.71, south], // Stair enclosure.
    [118, 70, south], // The same finish on a wall farther south.
    [114, 67.88, south],
    [127.77, 25.55, { x: 0, y: 0, z: -1 }],
    [133.57, 39.3, { x: 1, y: 0, z: 0 }],
    [118, 67.88, { x: 0, y: 1, z: 0 }],
  ]
  for (const [x, z, normal] of walls) {
    expect(seams(0, 4.1, (h) => at(x, h, z, normal))).toHaveLength(0)
  }
})

test('the seams lie on the flat stockroom solid without raised strips', () => {
  const boxes = []
  hameetmanShop(
    {
      box: (...args) => boxes.push(args),
      quad() {},
    },
    base,
    null,
  )
  const solid = boxes.filter((b) => b[6] === '#f8f7f2')
  expect(solid).toHaveLength(1)
  const [x, , z, w, , d] = solid[0]
  expect(x - w / 2).toBeCloseTo(stockroomGrid.west)
  expect(x + w / 2).toBeCloseTo(stockroomGrid.east)
  expect(z + d / 2).toBeCloseTo(stockroomGrid.face)
  const strips = boxes.filter(
    ([u, v, r]) => u < stockroomGrid.east - 0.05 && r > 67.8 && v > base + 0.7 && v < base + 4,
  )
  expect(strips).toHaveLength(0)
})

test('the two round service fittings and higher bracket project from the solid wall', () => {
  const rounds = [],
    boxes = []
  hameetmanShop(
    {
      box: (...args) => boxes.push(args),
      rail: (...args) => rounds.push(args),
      quad() {},
    },
    base,
    null,
  )
  expect(rounds).toHaveLength(2)
  for (const [u, v, z, r, d, , yaw, roll] of rounds) {
    expect(u).toBeGreaterThan(116.25)
    expect(u).toBeLessThan(116.85)
    expect(v - base).toBeCloseTo(0.48, 1)
    expect(z - d / 2).toBeLessThanOrEqual(67.88)
    expect(z + d / 2).toBeGreaterThan(67.94)
    expect(r).toBeGreaterThan(0.04)
    expect(Math.abs(Math.sin(yaw) * Math.sin(roll))).toBeCloseTo(1)
  }
  expect(rounds[1][3]).toBeGreaterThan(rounds[0][3])
  expect(
    boxes.some(
      ([x, y, z, w, h, d]) =>
        Math.abs(x - 116.46) < 0.05 &&
        Math.abs(y - base - 5.39) < 0.06 &&
        w < 0.24 &&
        h < 0.21 &&
        z + d / 2 > 68.05,
    ),
  ).toBe(true)
})
