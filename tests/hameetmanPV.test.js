import { describe, expect, it } from 'vitest'
import { hameetman } from '../src/hameetman'

const BASE = 10
const TILT = -0.061
// Ground metres, estimated from 7 May 2024 NAIP and LA B23 views.
const SOUTH = [{ x0: 126.5, x1: 146.8, z0: 54.8, z1: 66.5 }]
const NORTH = [
  { x0: 117.6, x1: 131.8, z0: 27, z1: 35 },
  { x0: 122, x1: 132, z0: 35, z1: 50 },
]

function build() {
  const boxes = []
  const builder = {
    box: (x, y, z, w, h, d, color, ry, rz, rx) =>
      boxes.push({ x, y, z, w, h, d, color, ry, rz, rx }),
    fixtures: [],
    contacts: undefined,
    steps: undefined,
  }
  // Every other drawing call is irrelevant to the roof.
  const b = new Proxy(builder, { get: (t, key) => (key in t ? t[key] : () => {}) })
  hameetman(b, { base: BASE })
  return boxes
}

const boxes = build()
const modules = boxes.filter((m) => m.color === '#364955' && m.w === 1.147)
const southModules = modules.filter((m) => m.y > BASE + 10)
const northModules = modules.filter((m) => m.y < BASE + 10)

const footprint = (m) => {
  const halfZ = (m.d * Math.cos(m.rx) + m.h * Math.abs(Math.sin(m.rx))) / 2
  return { x0: m.x - m.w / 2, x1: m.x + m.w / 2, z0: m.z - halfZ, z1: m.z + halfZ }
}
const within = (a, r) =>
  a.x0 >= r.x0 - 1e-6 && a.x1 <= r.x1 + 1e-6 && a.z0 >= r.z0 - 0.02 && a.z1 <= r.z1 + 0.02

describe('Hameetman roof solar fields', () => {
  it.each([
    ['south', southModules, SOUTH],
    ['north', northModules, NORTH],
  ])('keeps every %s module inside the observed field', (_, roof, fields) => {
    expect(roof.length).toBeGreaterThan(0)
    for (const m of roof)
      expect(fields.some((field) => within(footprint(m), field))).toBe(true)
  })

  it.each([...SOUTH.map((f) => [f, southModules]), ...NORTH.map((f) => [f, northModules])])(
    'covers the field %o to within a metre of each edge',
    (field, roof) => {
      const inside = roof.map(footprint).filter((a) => within(a, field))
      expect(inside.length).toBeGreaterThan(0)
      expect(Math.min(...inside.map((a) => a.x0)) - field.x0).toBeLessThan(1)
      expect(field.x1 - Math.max(...inside.map((a) => a.x1))).toBeLessThan(1)
      expect(Math.min(...inside.map((a) => a.z0)) - field.z0).toBeLessThan(1)
      expect(field.z1 - Math.max(...inside.map((a) => a.z1))).toBeLessThan(1)
    },
  )

  it('separates neighbouring modules', () => {
    const areas = modules.map(footprint)
    const overlaps = areas.filter((a, i) =>
      areas.slice(i + 1).some((c) => a.x0 < c.x1 && c.x0 < a.x1 && a.z0 < c.z1 && c.z0 < a.z1),
    )
    expect(overlaps).toEqual([])
  })

  it('keeps the module shape, tilt and height above each roof', () => {
    for (const [roof, top] of [[northModules, 9.04], [southModules, 10.69]])
      for (const m of roof) {
        expect([m.h, m.d, m.ry, m.rz, m.rx]).toEqual([0.11, 1.94, 0, 0, TILT])
        expect(m.y).toBeCloseTo(BASE + top + 0.23)
      }
  })

  it.each([
    [124.63, 39.275, 17.87, 27.45, 9.04],
    [132.4, 60.44, 33.4, 14.88, 10.69],
  ])('preserves the roof volume and cap at x=%f', (x, z, w, d, top) => {
    const at = boxes.filter((m) => m.x === x && m.z === z)
    const volume = at.find((m) => m.w === w && m.d === d)
    expect(volume.y).toBeCloseTo(BASE + (top + 4.05) / 2)
    expect(volume.h).toBeCloseTo(top - 4.05)
    const cap = at.find((m) => m.color === '#adaca5')
    expect(cap.y).toBeCloseTo(BASE + top + 0.03)
    expect([cap.w, cap.h, cap.d]).toEqual([w - 0.38, 0.08, d - 0.38])
  })
})

it('two low rails under each row connect the panel bottoms to the lid',()=>{
  const rails=boxes.filter(m=>m.w>1.5 && m.h<.22 && m.d<.22)
  for(const m of modules) {
    const supports=rails.filter(a=>{
      const dz=a.z-m.z
      const bottom=m.y-dz*Math.tan(m.rx)-m.h*.5/Math.cos(m.rx)
      return Math.abs(a.x-m.x)<a.w/2 && Math.abs(dz)<.9 &&
        a.y+a.h/2>=bottom-.005 && a.y+a.h/2<bottom+.055 &&
        a.y-a.h/2<=m.y-.23+.07
    })
    expect(supports.some(a=>a.z<m.z-.4)).toBe(true)
    expect(supports.some(a=>a.z>m.z+.4)).toBe(true)
  }
})
