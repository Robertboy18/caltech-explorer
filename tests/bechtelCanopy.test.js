import { test, expect } from 'vitest'
import { reflects } from '../src/materials/glazing'
import { isBulb } from '../src/engine/lighting'
import { bechtel } from '../src/world/bechtel/bechtel'

// Positions are relative to the centre and face of the four south leaves.
function entrance() {
  const boxes = [], leaves = [], washes = []
  const b = {
    count: 0,
    box(x, y, z, w, h, d, color) {
      boxes.push({ x, y, z, w, h, d, color })
      b.count = boxes.length
    },
    quad(p, q, r, s, color, m, room) {
      if (reflects(color) === 17 && Math.abs(p[2] + 279.921) < .015)
        leaves.push({ left: p[0], right: q[0], z: p[2], room })
    },
    cyl() {}, fine() {},
    uplight(start, level) { washes.push({ start, end: b.count, level }) },
  }
  bechtel(b, { quad() {} }, { base: 0 }, () => 0)
  const x = (Math.min(...leaves.map(o => o.left)) + Math.max(...leaves.map(o => o.right))) / 2
  const local = boxes.map(o => ({ ...o, x: o.x - x, z: o.z - leaves[0].z }))
  const near = local.filter(o => Math.abs(o.x) < 3.2 && o.z > -.1 && o.z < 2.6)
  return { local, near, leaves, washes }
}

const overlap = (a, b, axis, size) => Math.abs(a[axis] - b[axis]) < (a[size] + b[size]) / 2

test('four small downlights sit evenly between dark members of the soffit', () => {
  const { near } = entrance()
  const lights = near.filter(o => isBulb(o.color) && o.y > 3.7 && o.y < 3.85).sort((a, b) => a.x - b.x)
  expect(lights).toHaveLength(4)
  for (const o of lights) {
    expect(Math.max(o.w, o.d)).toBeLessThan(.12)
    expect(o.y).toBe(lights[0].y)
    expect(o.z).toBe(lights[0].z)
  }
  const gaps = lights.slice(1).map((o, i) => o.x - lights[i].x)
  expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(.02)

  const members = near.filter(o => o.w > 6 && o.h < .06 && o.d < .05 && o.y > 3.7 && o.y < 3.85)
  expect(members).toHaveLength(11)
  for (const o of members) {
    expect(o.color).toBe('#24292f')
    // Recessed: the lamp stays above the lower edge and clear of each member.
    expect(lights[0].y - lights[0].h / 2).toBeGreaterThan(o.y - o.h / 2)
    expect(overlap(o, lights[0], 'z', 'd')).toBe(false)
  }
})

test('a graded wash covers only the timber faces around the south doors', () => {
  const { local, washes } = entrance()
  const wash = washes.map(o => ({ ...o, parts: local.slice(o.start, o.end) }))
    .find(({ parts }) => parts.length && parts.every(o => Math.abs(o.x) < 3.2 && o.z > 0 && o.z < .2))
  expect(wash).toBeDefined()
  expect(wash.parts).toHaveLength(3)
  for (const o of wash.parts) {
    expect(o.color).toBe('#995735')
    expect(o.d).toBeLessThan(.02)
  }
  expect(wash.level(0, 3.8)).not.toBe(wash.level(0, .2))
})

test('inner framing shows on each leaf without crossing the notices or pulls', () => {
  const { near, leaves } = entrance()
  expect(leaves).toHaveLength(4)
  expect(new Set(leaves.map(o => o.room)).size).toBe(1)
  expect(leaves[0].room).toBeGreaterThan(.135)

  const framing = near.filter(o => o.color === '#4d4640' && Math.abs(o.z) < .01)
  expect(framing).toHaveLength(8)
  const notices = near.filter(o => o.color === '#e1dfd4' && o.h < .3 && o.d < .04 && o.z < .1)
  const pulls = near.filter(o => o.color === '#959b95')
  expect(notices).toHaveLength(2)
  expect(pulls).toHaveLength(2)
  for (const o of framing) {
    expect(o.z + o.d / 2).toBeGreaterThan(0)
    for (const p of [...notices, ...pulls])
      expect(overlap(o, p, 'x', 'w') && overlap(o, p, 'y', 'h')).toBe(false)
  }
})

test('the lights also reach the two paper notices and pulls without turning them into lamps', () => {
  const { local, washes }=entrance()
  for(const [color,height] of [['#e1dfd4',1.59],['#e1dfd4',1.37],['#959b95',.984]]){
    const detail=local.map((piece,i)=>({ ...piece,i })).filter(p=>p.color===color && p.y===height && Math.abs(p.x)<1 && Math.abs(p.z)<.13)
    expect(detail).toHaveLength(color==='#959b95'?2:1)
    for(const {i,x,y} of detail) {
      const patch=washes.find(({start,end})=>i>=start&&i<end)
      expect(patch).toBeDefined()
      expect(patch.level(x,y)).toBeLessThan(-1)
      expect(patch.level(x,y)).toBeGreaterThan(-1.5)
    }
  }
})
