import { expect, test } from 'vitest'
import { auditoriumBarrier } from '../src/world/beckman/beckman'
import { facade, landmark } from '../src/world/kit/campus'

const centre = { x: -22, z: -165.6 }
const base = 10
const ring = 21.55
const bay = (2 * Math.PI) / 32
const bays = Array.from({ length: 32 }, (_, k) => k)

// The point r metres from the drum at angle a, measured from z+.
const around = (a, r = ring) => {
  const [u, , v] = facade(null, centre.x, 0, centre.z, a).pt(0, 0, r)
  return [u, v]
}
const radial = (u, v) => Math.hypot(u - centre.x, v - centre.z)
// Position round the drum in bay widths, from 0 up to 32.
const turn = (u, v) =>
  (Math.atan2(u - centre.x, v - centre.z) / bay + 32) % 32

// Run the real Beckman drawing code and keep the cylinders and shapes.
function drawAuditorium() {
  const cylinders = []
  const shapes = []
  const b = {
    count: 0,
    box: () => {},
    quad: () => {},
    fine: (draw) => draw(),
    cyl: (x, y, z, r, h) => cylinders.push({ x, y, z, r, h }),
    shape: (geometry, x, y, z) => {
      if (geometry.type==='CylinderGeometry' && geometry.parameters.radialSegments===4) {
        const {radiusBottom,height} = geometry.parameters
        cylinders.push({x,y,z,r:radiusBottom/Math.SQRT2,h:height})
      }
      shapes.push({ type: geometry.type, x, y, z })
    },
  }
  expect(landmark(b, { code: '091', base })).toBe(true)
  return { cylinders, shapes }
}

const drawnColumns = () =>
  drawAuditorium()
    .cylinders.filter(
      (c) => c.h > 7.5 && Math.abs(radial(c.x, c.z) - ring) < 0.6,
    )
    .sort((a, b) => turn(a.x, a.z) - turn(b.x, b.z))

test('Beckman draws 32 columns half a bay either side of z+', () => {
  const columns = drawnColumns()
  expect(columns).toHaveLength(32)
  columns.forEach((column, k) => {
    expect(turn(column.x, column.z), `column ${k}`).toBeCloseTo(k + 0.5, 4)
  })
})

test('every drawn Beckman column is solid across its visible width', () => {
  const columns = drawnColumns()
  expect(columns).toHaveLength(32)
  for (const { x, z, r } of columns) {
    const a = Math.atan2(x - centre.x, z - centre.z)
    const distance = radial(x, z)
    expect(auditoriumBarrier(x, z, 1.5, 0)).toBe(true)
    for (const side of [-1, 1]) {
      const inside = around(a, distance + side * r * 0.9)
      const outside = around(a, distance + side * (r + 0.05))
      expect(auditoriumBarrier(...inside, 1.5, 0)).toBe(true)
      expect(auditoriumBarrier(...outside, 1.5, 0)).toBe(false)
    }
  }
})

test('all 32 Beckman bays are clear, including the four cardinal axes', () => {
  for (const k of bays)
    expect(auditoriumBarrier(...around(k * bay), 1.5, 0.3), `bay ${k}`).toBe(
      false,
    )
})

test('the abandoned 24-column positions no longer block walkers', () => {
  const columns = drawnColumns()
  const abandoned = Array.from({ length: 24 }, (_, i) =>
    around(((i + 0.5) * Math.PI) / 12),
  ).filter(([u, v]) =>
    columns.every((c) => Math.hypot(u - c.x, v - c.z) > c.r + 0.05),
  )
  expect(abandoned.length).toBeGreaterThan(0)
  for (const [u, v] of abandoned)
    expect(auditoriumBarrier(u, v, 1.5, 0), `${u}, ${v}`).toBe(false)
})

test('16 six-globe pendants hang in the odd Beckman bays', () => {
  const globes = drawAuditorium().shapes.filter(
    (s) => s.type === 'SphereGeometry' && radial(s.x,s.z)>17,
  )
  expect(globes).toHaveLength(16 * 6)
  const clusters = bays.map((k) =>
    globes.filter((s) => Math.round(turn(s.x, s.z)) % 32 === k),
  )
  clusters.forEach((cluster, k) => {
    expect(cluster, `bay ${k}`).toHaveLength(k % 2 ? 6 : 0)
    if (!cluster.length) return
    const height = cluster.reduce((sum, s) => sum + s.y - base, 0) / 6
    expect(Math.abs(height - 4), `bay ${k} height`).toBeLessThan(0.3)
  })
})

test('every dark six-globe pendant lights one patch of paving after dusk',()=>{
  const fixtures = [], door=[]
  landmark({
    count:0,fixtures,box(){},cyl(){},shape(){},fine(){},
    quad(a,b,c,d,tint,shade,light){
      if(tint==='#282d30')door.push({a,b,c,d,light})
    }
  },{code:'091',base})
  expect(fixtures).toHaveLength(16)
  for (const [x,y,z] of fixtures){
    expect(radial(x,z)).toBeCloseTo(19.72)
    expect(y-base).toBeCloseTo(4.15)
  }
  const leaves=door.filter(({a})=>a[1]<base+.2)
  expect(leaves).toHaveLength(4)
  expect(leaves.every(q=>q.light>0 && q.light===leaves[0].light)).toBe(true)
  expect(door.filter(({a})=>a[1]>base+2)).toHaveLength(2)
})
