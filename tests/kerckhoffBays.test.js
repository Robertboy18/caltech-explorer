import { describe, expect, it } from 'vitest'
import { labSides } from '../src/world/other/labCourt'
import { streetFace } from '../src/world/wilson/wilsonLabs'

const shadow = '#918370',
  cream = '#fff2da'
const sashGlass = '#526070',
  groundGlass = '#40505a',
  streetGlass = '#243440'
const ground = () => 0

// Record wall pieces with the same local axes as structure() in build.js.
function face([x, z], [X, Z]) {
  const len = Math.hypot(X - x, Z - z),
    a = (X - x) / len,
    c = (Z - z) / len
  const pos = (u, v, s) => [x + u * a - c * s, v, z + u * c + a * s]
  const boxes = [],
    planes = []
  return {
    len,
    pos,
    boxes,
    planes,
    box: (u, y, w, h, s, d, color) =>
      boxes.push({ u, y, w, h, color, front: s + d / 2, at: pos(u, y, 0) }),
    plane: (u, y, w, h, s, color) =>
      planes.push({ u: u + w / 2, y: y + h / 2, w, h, color, front: s, at: pos(u + w / 2, y, 0) }),
  }
}

const colored = (parts, color) => parts.filter((part) => part.color === color)
const overlaps = (a, b) =>
  Math.abs(a.u - b.u) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2

function expectClose(actual, expected) {
  expect(actual).toHaveLength(expected.length)
  actual.forEach((value, i) => expect(value).toBeCloseTo(expected[i], 2))
}

function expectPaleRelief(boxes, motif) {
  const lobes = colored(boxes, cream).filter(
    (part) =>
      Math.abs(part.u - motif.u) + part.w / 2 <= motif.w / 2 + 1e-6 &&
      Math.abs(part.y - motif.y) + part.h / 2 <= motif.h / 2 + 1e-6,
  )
  expect(lobes).toHaveLength(9)
  for (const lobe of lobes) expect(lobe.front).toBeGreaterThan(motif.front)
}

function street(code, i, from, to) {
  const f = face(from, to)
  const drawn = streetFace(
    { box() {} },
    { code, h: 14.6, base: 0 },
    i,
    f.len,
    f.plane,
    f.box,
    f.pos,
    ground,
  )
  expect(drawn).toBe(true)
  return f
}

function side(i, from, to) {
  const f = face(from, to)
  expect(labSides({ code: '027', h: 14.6, base: 0 }, i, f.len, f.plane, f.box, f.pos, ground)).toBe(
    true,
  )
  return f
}

describe('Kerckhoff west front', () => {
  const west = () => street('027', 0, [-212.18, 56.3], [-212.15, 77.856])

  it('opens the west reveal to a recessed pair of leaves between the patinated lanterns',()=>{
    const {planes,boxes}=west()
    const door=parts=>parts.filter(p=>Math.abs(p.at[2]-64.56)<p.w/2+.02 && Math.abs(p.y-2.35)<p.h/2)
    expect(door(planes).some(p=>p.front>-.9)).toBe(false)
    expect(door(boxes).some(p=>p.front>-.9)).toBe(false)
    expect(door(boxes).some(p=>p.front< -1)).toBe(true)
    for(const s of [-1,1]){
      const frame=boxes.filter(p=>Math.abs(p.at[2]-64.56-s*2.03)<.34 &&
        p.front>.3 && p.y>1.55 && p.y<3.42 && p.color==='#325c52')
      expect(frame.length).toBeGreaterThanOrEqual(6)
    }
  })

  it('places a column of three motifs midway between the upper triplets', () => {
    const { boxes } = west()
    const motifs = colored(boxes, shadow)
    expect(motifs).toHaveLength(6)
    for (const z of [62.2, 66.92]) {
      const column = motifs.filter((motif) => Math.abs(motif.at[2] - z) < 0.01)
      expect(column).toHaveLength(3)
      expect(new Set(column.map((motif) => motif.y)).size).toBe(3)
    }
    for (const motif of motifs) expectPaleRelief(boxes, motif)
  })

  it('keeps the motifs off the glass and off each other', () => {
    const { boxes } = west()
    const motifs = colored(boxes, shadow),
      glass = colored(boxes, streetGlass)
    expect(glass).toHaveLength(12)
    motifs.forEach((motif, i) => {
      expect(glass.some((pane) => overlaps(motif, pane))).toBe(false)
      expect(motifs.slice(i + 1).some((other) => overlaps(motif, other))).toBe(false)
    })
  })

  it('leaves the North Mudd front without the new motifs', () => {
    const { boxes } = street('023', 10, [-212.04, 110.4], [-212.04, 136])
    expect(colored(boxes, shadow)).toHaveLength(0)
    expect(colored(boxes, streetGlass)).toHaveLength(12)
  })
})

describe('Kerckhoff north return', () => {
  const north = () => side(13, [-183.13, 56.3], [-212.18, 56.3])
  const level = (f, low, high) =>
    colored(f.planes, sashGlass)
      .filter((pane) => pane.y > low && pane.y < high)
      .sort((a, b) => b.at[0] - a.at[0])

  it('sets four broad windows and two triplets on the top floor', () => {
    const top = level(north(), 8.5, 12)
    expectClose(
      top.map((pane) => pane.at[0]),
      [-185.1, -189.9, -194.6, -199.2, -202.7, -203.9, -205.1, -207, -208.2, -209.4],
    )
    const narrowest = Math.min(...top.slice(0, 4).map((pane) => pane.w))
    for (const pane of top.slice(4)) expect(pane.w).toBeLessThan(narrowest / 2)
  })

  it('centers a broad casement below each triplet', () => {
    const middle = level(north(), 4.5, 8)
    expectClose(
      middle.map((pane) => pane.at[0]),
      [-185.1, -189.9, -194.6, -199.2, -203.9, -208.2],
    )
    for (const pane of middle) expect(pane.w).toBeGreaterThan(1.2)
  })

  it('decorates the spacer between the triplets clear of the glass', () => {
    const f = north(),
      motifs = colored(f.boxes, shadow)
    expectClose(
      motifs.map((motif) => motif.at[0]),
      [-206.05, -206.05, -206.05],
    )
    for (const motif of motifs) {
      expectPaleRelief(f.boxes, motif)
      expect(colored(f.planes, sashGlass).some((pane) => overlaps(motif, pane))).toBe(false)
    }
  })

  it('keeps the door and the six ground-floor windows', () => {
    const f = north()
    expectClose(
      colored(f.boxes, '#503527').map((door) => door.at[0]),
      [-197.655],
    )
    expectClose(
      colored(f.planes, groundGlass).map((pane) => pane.at[0]),
      [-185.205, -189.355, -193.505, -201.805, -205.955, -210.105],
    )
  })

  it('stays between the Alles corner and Wilson', () => {
    const f = north()
    for (const part of [...f.boxes, ...f.planes]) {
      expect(part.u - part.w / 2).toBeGreaterThanOrEqual(-1e-6)
      expect(part.u + part.w / 2).toBeLessThanOrEqual(f.len + 1e-6)
    }
  })

  it('leaves regular bays on a wall with other endpoints', () => {
    const f = side(13, [-150, 60], [-179.05, 60])
    expectClose(
      level(f, 8.5, 12).map((pane) => pane.at[0]),
      Array.from({ length: 7 }, (_, j) => -150 - (j + 0.5) * 4.15),
    )
    expect(colored(f.boxes, shadow)).toHaveLength(0)
  })
})

it('draws the return on the western end of the real north wall without moving the existing door', async () => {
  const data = (await import('../public/data/campus.json')).default
  const wall = data.buildings.find((b) => b.code === '027').p
  const north = side(wall.length - 1, wall.at(-1), wall[0])
  const high = colored(north.planes, sashGlass).filter((p) => p.y > 8.5)
  expectClose(
    high.filter((p) => p.at[0] < -183.13).map((p) => p.at[0]),
    [-185.1, -189.9, -194.6, -199.2, -202.7, -203.9, -205.1, -207, -208.2, -209.4],
  )
  expect(high.filter((p) => p.at[0] > -183.13)).toHaveLength(10)
  expect(colored(north.boxes, shadow)).toHaveLength(3)
  expectClose(
    colored(north.boxes, '#503527').map((p) => p.at[0]),
    [-141.96 - (70.22 * 9.5) / 18],
  )
  // The existing door sits in the gap between the 9th and 10th sashes.
  expectClose(
    colored(north.planes, groundGlass).map((p) => p.at[0]),
    Array.from({ length: 17 }, (_, i) => -141.96 - ((i + 0.5) * 70.22) / 17),
  )
})
