import { test, expect } from 'vitest'
import { reflects } from '../src/materials/glazing'
import { isBulb } from '../src/engine/lighting'
import { bechtel } from '../src/world/bechtel/bechtel'
import campus from '../public/data/campus.json'
import { inside } from '../src/engine/polygons'
import { pavilionTables, gardenFurniture, fromCampus } from '../src/world/bechtel/pavilionPlan'

function approach() {
  const boxes = [], contacts = [], quads = [], materials = [], lighting = []
  const b = {
    box(x, y, z, w, h, d, color) { boxes.push({ x, y, z, w, h, d, color }) },
    quad(...args) { quads.push(args.slice(0, 4)); materials.push(args[4]); lighting.push(args[6]) },
    cyl() {}, fine(fn) { fn() },
    contacts: { box(...args) { contacts.push(args) } },
  }
  bechtel(b, { quad() {} }, { base: 0 }, () => 0)
  return { boxes, contacts, quads, materials, lighting }
}

test('both storeys beside Moore Walk have a broad screened bay', () => {
  const bay = approach().boxes.filter(({ x, z, w }) => x > 52.4 && x < 53.1 &&
    z > -278.14 && z < -277.52 && w > 3.8 && w < 6.8)
  expect(bay.some(p => p.y > .8 && p.y < 2.9 && p.h > 2)).toBe(true)
  expect(bay.some(p => p.y > 4 && p.h > 2)).toBe(true)
  expect(bay.filter(p => p.h < .09).length).toBeGreaterThan(10)
  const frames = approach().boxes.filter(p => p.x > 50 && p.x < 55.4 &&
      p.z > -278.14 && p.z < -277.52 && p.w < .1 && p.h > 3.3)
  for (const upper of [false,true]) {
    const xs = frames.filter(p => (p.y > 4) === upper).map(p => p.x).sort((a,b)=>a-b)
    expect(xs).toHaveLength(5)
    xs.forEach((x,i)=>expect(x).toBeCloseTo(52.74 + (i-2)*5.24/6, 2))
  }
})

test('the entrance screen has day reflections, evening light and closer blades at the head', () => {
  const { boxes, quads, materials, lighting } = approach()
  for (const upper of [false,true]) {
    const blades = boxes.filter(p => Math.abs(p.x - 52.74) < .02 && p.w > 5.2 &&
      p.z > -278.14 && p.z < -277.52 && p.h < .09 && (p.y > 3.67) === upper)
      .sort((a,b)=>a.y-b.y)
    expect(blades.length).toBeGreaterThanOrEqual(18)
    const last = blades.length-1
    expect(blades[last].y - blades[last-1].y).toBeLessThan(blades[8].y - blades[7].y)
    const rooms = [], daylight = new Set()
    let area = 0
    quads.forEach(([a,,c],i)=>{
      if (Math.abs(a[0]-52.74)>2.63 || Math.abs(a[2]+277.966)>.02 || (a[1]>3.67)!==upper) return
      expect(reflects(materials[i])).toBe(17)
      rooms.push(lighting[i])
      daylight.add(materials[i])
      area += Math.abs((c[0]-a[0])*(c[1]-a[1]))
    })
    expect(area).toBeCloseTo(5.24*3.12)
    expect(daylight.size).toBeGreaterThan(1)
    expect(Math.min(...rooms)).toBeGreaterThan(.01)
    expect(Math.max(...rooms)-Math.min(...rooms)).toBeGreaterThan(.22)
  }
})

test('the courtyard bicycle racks leave the stair clear and each has a contact', () => {
  const { boxes, contacts } = approach()
  const racks = boxes.filter(p => p.x > 46.8 && p.x < 55.75 && p.z < -292 && p.z > -295 &&
    p.w < .08 && Math.abs(p.d-1.22) < .01 && p.h < .1)
  expect(racks).toHaveLength(10)
  for (const rack of racks) {
    expect(rack.z + rack.d / 2).toBeLessThan(-292.65)
    expect(rack.z - rack.d / 2).toBeGreaterThan(-294.1)
    expect(rack.x + rack.w / 2).toBeLessThan(55.65)
    expect(rack.x).toBeGreaterThan(47)
    expect(contacts.some(([x,z,w,d,angle,bottom,top]) => Math.abs(x-rack.x) < .05 &&
      Math.abs(z-rack.z) < .05 && w < .19 && d >= rack.d && angle === 0 &&
      bottom <= 0 && top >= rack.y)).toBe(true)
  }
})

test('the planters and court lamps have contacts with the same bases as the model', () => {
  const { contacts } = approach()
  for (const [x,z] of [[43.4,-293.42],[58,-303.73],[58.75,-307.05],[55.44,-309.63],[56.61,-304.27],[56.26,-299.52]]) {
    expect(contacts.some(([u,v,w,d,,lo,hi]) => Math.hypot(x-u,z-v) < .02 &&
      w >= .08 && d >= .08 && lo <= 0 && hi >= .47)).toBe(true)
  }
})

test('dining furniture is visible behind the glazing, within the floor and clear of the aisle', () => {
  const { quads } = approach()
  const c = Math.cos(-.138), s = Math.sin(-.138)
  const tops = quads.filter(q => q.every(([x,y,z]) => x>58 && x<95 && z< -277 && z> -299 && y>.75 && y<.86))
  expect(tops).toHaveLength(120)
  expect(pavilionTables).toHaveLength(20)
  const centres = new Map()
  for (const [[x,,z]] of tops) {
    const key = [x,z].join(',')
    centres.set(key, (centres.get(key) ?? 0) + 1)
  }
  expect(centres.size).toBe(20)
  for (const [x, z] of pavilionTables) {
    const u = z - 6.15, v = -x
    const key = [76.74 + c*u + s*v, -288.66 - s*u + c*v].join(',')
    expect(centres.get(key)).toBe(6)
  }
  for (const q of tops) for (const [x,,z] of q) {
    const u = (x-76.74)*c - (z+288.66)*s
    const v = (x-76.74)*s + (z+288.66)*c
    expect(Math.abs(u)).toBeLessThan(16.1)
    expect(Math.abs(v)).toBeLessThan(7)
    expect(Math.abs(v)).toBeGreaterThan(.65)
  }
})

test('all five pairs of pavilion doors clear the columns and align with the inside glazing', () => {
  const c = Math.cos(-.138), s = Math.sin(-.138)
  const boxes = approach().boxes.map(p => ({
    ...p, u:(p.x-76.74)*c-(p.z+288.66)*s + 6.15, v:(p.x-76.74)*s+(p.z+288.66)*c,
  }))
  const handles = boxes.filter(p => p.w < .05 && p.h > .4 && p.h < .7 && p.y > 1.1 && p.y < 1.4)
  for (const v of [-7.2, 7.2]) {
    for (const u of [-6.175, 6.175]) {
      const pair = handles.filter(p => Math.abs(p.u-u) < .16 && Math.abs(p.v-v) < .17)
      expect(pair).toHaveLength(2)
      expect(boxes.some(p => p.h > 3 && p.w > .15 && p.w < .4 &&
        Math.abs(p.v-v) < .45 && Math.abs(p.u-u) < 1.07)).toBe(false)
    }
    for (const u of [-9.85,-5,0,5,9.85]) expect(boxes.some(p =>
      p.h > 3 && p.w > .15 && p.w < .4 && Math.abs(p.v-v) < .45 && Math.abs(p.u-u)<.02)).toBe(true)
  }
  expect(handles.filter(p => p.u < -10 && p.u > -10.18 && Math.abs(p.v)<.17)).toHaveLength(2)
})

test('the full terrace set sits on pavement short of the planting edge', () => {
  const [bed, paving] = [331, 1322].map(i => campus.surfaces[i][1].map(p => fromCampus(...p)))
  let count = 0
  gardenFurniture(() => {}, (x,z,w,d) => {
    count++
    for (const dx of [-w/2, 0, w/2]) for (const dz of [-d/2, 0, d/2]) {
      expect(inside(paving, x+dx, z+dz)).toBe(true)
      expect(inside(bed, x+dx, z+dz)).toBe(false)
    }
  })
  expect(count).toBe(9)
})

test('the courtyard seating clears the glass line and has matching ground contacts', () => {
  const { boxes, contacts } = approach()
  // The sofas sit past the eave by the garden, facing a single low table.
  const seats = boxes.filter(({x,z,w,h,d}) => z < -296 && z > -302 && x > 70 && x < 82 &&
    Math.abs(w - 1.79) < .01 && h < .1 && Math.abs(d - .75) < .01)
  expect(seats).toHaveLength(2)
  for (const seat of seats) {
    const dx = seat.x - 76.74, dz = seat.z + 288.66
    expect(-Math.sin(-.138) * dx - Math.cos(-.138) * dz - seat.w / 2).toBeGreaterThan(10)
    expect(contacts.some(([x,z,w,d,,bottom,top]) =>
      Math.hypot(x-seat.x, z-seat.z) < .02 && w >= 1.75 && d >= .72 &&
      bottom < .01 && top >= .68)).toBe(true)
  }
})

test('the projected light above the west pair is a night fixture', () => {
  const { boxes } = approach()
  const strip = boxes.find(({ x,y,z,w,d,h }) =>
    x > 58 && x < 61 && z > -292 && z < -290 && w > 7 && w < 9 && d < .42 && y > 3.5 && h < .1)
  expect(strip).toBeDefined()
  expect(isBulb(strip.color)).toBe(true)
})

test('the stair backing is solid and the full landing has a visible south edge', () => {
  const { boxes } = approach()
  const facing = boxes.filter(o=>o.x>46.1 && o.x<52.7 && o.z>=-287.97 && o.z<=-287.59 && o.w>1 && o.h<.1 && o.d>=.2)
  expect(facing).toHaveLength(0)
  const closed = boxes.some(o=>o.x-o.w/2<=53 && o.x+o.w/2>=55.9 &&
    o.z-o.d/2 < -287.35 && o.z+o.d/2>=-287.49 && o.y+o.h/2>=5.15)
  expect(closed).toBe(true)
  const returnRail = boxes.find(o => o.x > 56 && o.z > -287.9 && o.z < -287.62 &&
    o.w > 1.5 && o.y>5 && o.y<5.3 && o.h<.08)
  expect(returnRail).toBeDefined()
})

test('the east side of the lawn stays clear of the raised terrace', () => {
  const { boxes } = approach()
  for (const z of [-297,-302,-306,-309]) {
    const x = 54.81 + (-296.12-z) * (56.59-54.81) / 13.02 - .1
    expect(boxes.some(o=>o.w>1 && o.h<.3 && Math.abs(o.y)<.15 && Math.abs(o.x-x)<o.w/2 &&
      Math.abs(o.z-z)<o.d/2)).toBe(false)
  }
})

test('both gate notices clear the handles and the rails end at the jambs', () => {
  const gate = approach().boxes.filter(o=> o.z >= -279.98 && o.z < -279.8)
  const notices = gate.filter(o=>o.color==='#e1dfd4' && o.h<.3 && o.d<.04)
  expect(notices).toHaveLength(2)
  for (const o of notices) expect(o.y-o.h/2>1.16 || o.x+o.w/2<61.03).toBe(true)
  expect(gate.filter(o=>o.w>=4.68 && o.w<4.78 && o.h<.08)).toHaveLength(4)
  for(const o of gate.filter(o=>o.w>=4.68 && o.w<4.78 && o.h<.08))
    expect(gate.some(p=>p.x>o.x && Math.abs(p.x-o.x-o.w/2)<.06 && p.h>2.6 &&
      p.w<.06 && p.z+p.d/2 >= o.z+o.d/2-.004)).toBe(true)
})

test('the deeply shaded entrance uses a dark overhang and recessed glass', () => {
  const { boxes, quads, materials } = approach()
  const leaves = quads.map((q,i)=>({q,color:materials[i]})).filter(({q:[a,,c]})=>
    Math.abs(a[2] + 279.921)<.01 && c[0]-a[0]>1 && c[1]-a[1]>2 && a[1]<1.5)
  expect(leaves).toHaveLength(4)
  for (const o of leaves) expect(reflects(o.color)).toBe(17)
  const seams = boxes.filter(o=> Math.abs(o.z + 277.504)<.02 && o.h>1.5 && o.w<.04)
  expect(seams.length).toBeGreaterThan(95)
  for (const o of seams) expect(reflects(o.color)).not.toBe(3)
})

test('no cut through the soil below the trees between the two returns', () => {
  const { contacts } = approach()
  for(const [x,z] of [[64.12,-273.2],[65.81,-272.47],[65.4,-269.89],[69.13,-270.86]])
    expect(contacts.some(([u,v,w,d,,lo,hi])=>Math.abs(x-u)<w/2 && Math.abs(z-v)<d/2 && lo<=0 && hi>.18)).toBe(true)
})

test('the pair of doors and sidelights have one vestibule light at night', () => {
  const panes = []
  const b = {
    box() {}, cyl() {}, fine() {},
    quad(a,b,c,d,color,m,room) {
      if (reflects(color)===17 && Math.abs(a[2]+279.921)<.015) panes.push({a,c,room})
    },
  }
  bechtel(b,{quad(){}},{base:0},()=>0)
  expect(panes).toHaveLength(4)
  expect(new Set(panes.map(p=>p.room)).size).toBe(1)
  for (const {a,c,room} of panes) {
    expect(c[0]-a[0]).toBeGreaterThan(1)
    expect(c[1]-a[1]).toBeGreaterThan(2.14)
    expect(room).toBeGreaterThan(0)
    expect(room).toBeLessThan(.24)
  }
})
