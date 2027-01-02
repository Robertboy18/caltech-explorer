import { expect, test } from 'vitest'
import { Batch } from '../src/engine/build'
import { labFront, labSides } from '../src/world/other/labCourt'
import { lindeFront } from '../src/world/linde/lindeFront'
import { placeBuilding } from '../src/world/kit/foundations'
import { createContacts } from '../src/gameplay/contacts'
import { landing } from '../src/wayfinding/landings'
import { isWindow, reflects } from '../src/materials/glazing'
import campus from '../public/data/campus.json'
import { grid, walk, treads } from './terrainFixture'

const o = structuredClone(campus.buildings.find((b) => b.code === '024'))
placeBuilding(o, grid.elevation)

function face(i) {
  const [x, z] = o.p[i], [X, Z] = o.p[i + 1]
  const len = Math.hypot(X - x, Z - z), a = (X - x) / len, c = (Z - z) / len
  const pos = (u, v, d) => [x + u * a - c * d, o.base + v, z + u * c + a * d]
  const boxes = [], planes = [], lettering = []
  const b = new Batch({ contacts: createContacts() })
  const quad = b.quad.bind(b)
  b.quad = (p, q, r, s, color, ...rest) => {
    if (color === '#484541')
      lettering.push({ start: b.count, y: (p[1] + r[1]) / 2 - o.base })
    quad(p, q, r, s, color, ...rest)
  }
  function box(u, v, w, h, d, t, color) {
    boxes.push({ u, v, w, h, d, t, color })
    b.box(...pos(u, v, d), w, h, t, color, Math.atan2(-c, a))
  }
  function plane(u, v, w, h, d, color) {
    planes.push({ u, v, w, h, d, color })
    b.quad(pos(u, v, d), pos(u + w, v, d), pos(u + w, v + h, d), pos(u, v + h, d), color)
  }
  if (!labFront(b, o, len, plane, box, pos))
    labSides(o, i, len, plane, box, pos, grid.elevation)
  return { b, boxes, planes, lettering, pos, len }
}
const north = face(2), east = face(1)

function reduced(b, start) {
  for (let i = 0; i < b.trim.length; i += 2)
    if (start >= b.trim[i] && start < b.trim[i+1]) return false
  return true
}

test('Linde Laboratory north doors center on the mapped landing behind two divided lights', () => {
  const [[[x, z]]] = landing(o)
  const leaves = north.boxes.filter(({ w, h }) => w > .7 && w < 1 && h > 2 && h < 2.7)
  expect(leaves).toHaveLength(2)
  for (const leaf of leaves) expect(leaf.v + o.base - 1.08).toBeCloseTo(1.53, 4)
  const [xx, , zz] = north.pos((leaves[0].u + leaves[1].u) / 2, 0, 0)
  expect(Math.abs(x - xx)).toBeLessThan(.15)
  expect(zz - z).toBeGreaterThan(1.7)
  expect(north.boxes.some(({ t }) => t > .65)).toBe(false)
  const glazed = north.planes.filter(({ w, h, color }) =>
    isWindow(reflects(color)) && w > .5 && w < .8 && h > 1 && h < 1.6)
  expect(glazed).toHaveLength(2)
})

test('east courtyard portal sits above the stair head with fluted piers', () => {
  // Only the projections past 25 cm belong to pilasters. The casement bars
  // are similarly thin but close to the wall plane.
  const flutes = east.planes.filter(({ w, h, d }) => w < .055 && h > 2.3 && d > .25)
  expect(flutes).toHaveLength(10)
  for (const { u, d } of flutes) {
    const [, , z] = east.pos(u, 0, d)
    expect(z).toBeLessThan(143.36)
    expect(z).toBeGreaterThan(137)
  }
})

test('upper glazing clears the projecting east capitals', () => {
  const caps = east.boxes.filter(({ v, w, d }) => v > 6 && v < 6.4 && w > .4 && d > .1)
  expect(caps.length).toBeGreaterThanOrEqual(2)
  for (const { u, w } of caps)
    expect(east.planes.filter(p => p.v < 6.4 && p.v > 5.7 && p.w > 1 &&
      p.u < u + w / 2 && p.u + p.w > u - w / 2)).toEqual([])
})

test('both portals keep the central name at distance, all three rows up close and two working lanterns', () => {
  for (const [{ b, lettering }, bottom] of [[north, 1.53 + 3.235 - o.base], [east, 4.871]]) {
    expect(b.lamps.filter(([, , n]) => n === 2.4)).toHaveLength(2)
    const rows = [0, .144, .332].map((offset, i) =>
      lettering.filter(({ y }) => y >= bottom + offset - .01 && y < bottom + offset + (i ? .16 : .115)))
    expect(rows.every(row => row.length > 50)).toBe(true)
    expect(lettering.filter(({ start }) => reduced(b, start))).toEqual(rows[1])
  }
})

test('both Laboratory entries follow the February 2024 Facilities sheet in the merged geometry', () => {
  const profiles=[]
  for(const [{ b, lettering, pos },bottom] of [[north,1.53+3.235-o.base],[east,4.871]]) {
    const [wallX,,wallZ]=pos(0,0,0)
    const [frontX,,frontZ]=pos(0,0,1)
    const out = []
    for(const [inches,cap,span,letters] of [[0,3,2.1,29],[6,5,1.72,15],[14,5,1.87,15]]) {
      const base=bottom+.0254*inches
      const row=lettering.filter(({y})=>y>base-.01 && y<base+cap*.0254+.01)
      expect(row.length).toBeGreaterThan(50)
      const points=row.flatMap(({start})=>Array.from({length:6},(_,i)=>{
        const [x,y,z]=b.p.subarray(3*(start+i),3*(start+i)+3)
        const d=(x-wallX)*(frontX-wallX)+(z-wallZ)*(frontZ-wallZ)
        const u=(x-wallX)*(frontZ-wallZ)-(z-wallZ)*(frontX-wallX)
        return [u,y-o.base,d]
      }))
      const u=points.map(p=>p[0]),v=points.map(p=>p[1]),d=points.map(p=>p[2])
      const rise=Math.max(...v)-Math.min(...v)
      expect(Math.min(...v)-base).toBeGreaterThan(-.011)
      expect(Math.abs(rise-cap*.0254)).toBeLessThan(.017)
      expect(Math.abs(Math.max(...u)-Math.min(...u)-span)).toBeLessThan(.05)
      expect(Math.min(...d)).toBeGreaterThan(b===north.b ? .015 : .28)
      expect(Math.max(...d)).toBeLessThan(b===north.b ? .055 : .315)
      // Each engraved stroke is a quad. Merge overlapping projections
      // along the wall and guard the open slivers between adjoining caps.
      const widths=row.map((_,i)=>u.slice(6*i,6*i+6)).map(g=>[Math.min(...g),Math.max(...g)])
      let last=-Infinity, count=0
      for (const [l,r] of widths.sort((a,b)=>a[0]-b[0])) {
        if (l>last+.008) count++
        last=Math.max(r,last)
      }
      expect(count).toBe(letters)
      out.push(row.length)
    }
    expect(out.reduce((n,k)=>n+k,0)).toBe(lettering.length)
    profiles.push(out)
  }
  expect(profiles[0]).toEqual(profiles[1])
})

test('Linde patio shields the pool and arch without obstructing either stair flight', () => {
  const { contacts } = east.b
  const hits = (x, z) => contacts.hits(x, z, .52, walk(x, z), walk(x, z) + 2.2)
  expect(hits(-140.9, 133.9)).toBe(true)
  expect(hits(-146.96, 127.5)).toBe(true)
  for (let j = 0; j <= 40; j++) {
    const p = j / 40
    expect(hits(-145.42 + 1.06 * p, 126 + 20.91 * p)).toBe(false)
  }
  const stairs = treads.filter(([x, , z]) => x > -155 && x < -140 && z > 120 && z < 150)
  expect(stairs).toHaveLength(6)
  for (const [x, , z] of stairs) expect(hits(x, z)).toBe(false)
})

test('the Perception pool and shade support are solid with a gap between the sails', () => {
  expect(east.b.contacts.hits(-140.9, 133.9, .05, 2.4, 2.7)).toBe(true)
  expect(east.b.contacts.hits(-140.9, 133.9, .05, 4.98, 5.13)).toBe(false)
  expect(east.b.contacts.hits(-140.9, 133.9, .05, 5.28, 6)).toBe(false)
  expect(east.b.contacts.hits(-140.9, 130.9, .05, 5.28, 6)).toBe(true)
  expect(east.b.contacts.hits(-138.8, 138.2, .1, 2.4, 2.7)).toBe(true)
})

test('a camera fits above or below the sloping fabric but cannot fly through it', () => {
  const floor = o.base + 1.66
  for (const [x, z, h] of [[-140.697, 136.94, 4.11], [-140.77, 129.73, 3.98]]) {
    const at = (low, high) => east.b.contacts.hits(x, z, .22, floor + low, floor + high)
    expect(at(h - 1.86, h - .49)).toBe(false)
    expect(at(h + .29, h + 1.66)).toBe(false)
    expect(at(h - .06, h + .06)).toBe(true)
  }
})

test('the outer frame of Perception survives the distance cut', () => {
  const { b } = east
  let edges = 0
  for (let i = 0; i < b.count; i += 3) {
    const j = 3 * i
    if (b.p[j] > -142.6 && b.p[j] < -139.2 && b.p[j + 2] > 132 && b.p[j + 2] < 135.75 &&
        b.p[j + 1] > 1.7 && b.p[j + 1] < 4.5 && b.c[j] > .25 && b.c[j + 1] < .025 && reduced(b, i))
      edges++
  }
  expect(edges).toBeGreaterThanOrEqual(24)
})

test('the three changed façades and court fit below their previous triangle counts', () => {
  const south = new Batch()
  lindeFront(south, o)
  const counts = b => [b.count / 3, (b.count - b.trim.reduce((n,x,i) => i%2 ? n+x : n-x, 0)) / 3]
  const full = counts(north.b)[0] + counts(east.b)[0] + counts(south)[0]
  const far = counts(north.b)[1] + counts(east.b)[1] + counts(south)[1]
  expect(full).toBeLessThan(48904)
  expect(far).toBeLessThan(41268)
})

test('east opening has real reveal depth behind the fluted stonework', () => {
  const u = o.p[1][1] - 140.65
  const surfaces = east.planes.filter(p => p.u < u && p.u + p.w > u && p.v < 3 && p.v + p.h > 3)
  expect(surfaces.length).toBeGreaterThan(0)
  expect(Math.max(...surfaces.map(p => p.d))).toBeLessThan(-.3)
  expect(east.boxes.some(p => Math.abs(p.u - u) < p.w / 2 && Math.abs(p.v - 3) < p.h / 2)).toBe(false)
})

test('threshold slab and east pier feet extend into the falling grade', () => {
  const feet = east.boxes.filter(p => p.v < 2.2 && p.t > .34 && p.w > .55)
  expect(feet).toHaveLength(3)
  for (const { u, v, w, h, d, t } of feet) {
    for (const side of [-1, 1]) for (const edge of [-1, 1]) {
      const [x, y, z] = east.pos(u + side * w / 2, v - h / 2, d + edge * t / 2)
      expect(y).toBeLessThan(grid.elevation(x, z))
    }
  }
})

test('the large sun disc retains its original 16 by 10 silhouette', () => {
  const south = new Batch(), shapes = []
  const draw = south.shape.bind(south)
  south.shape = (g, x, y, z, radius, ...rest) => {
    if (g.type === 'SphereGeometry' && radius > .35 && radius < .5)
      shapes.push([g.parameters.widthSegments, g.parameters.heightSegments])
    draw(g, x, y, z, radius, ...rest)
  }
  lindeFront(south, o)
  expect(shapes).toEqual([[16, 10]])
})
