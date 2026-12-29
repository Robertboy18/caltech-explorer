import { expect, test } from 'vitest'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/foundations'
import { facadeBay } from '../src/facades'

const o = structuredClone(campus.buildings.find(b => b.code === '099'))
placeBuilding(o,grid.elevation)

// Facilities door points on the placed outline, with the outward normal.
const doors = [
  { edge:50, x:198.42, z:-314.86, len:5.63, normal:[1,0], leaves:2, sashes:1 },
  { edge:20, x:153.07, z:-326.23, len:16.67, normal:[0,1], leaves:2, sashes:1 },
  { edge:30, x:180.36, z:-287.86, len:1.69, normal:[0,-1], leaves:1, sashes:0 },
]

function wall(edge) {
  const [x,z] = o.p[edge], [X,Z] = o.p[(edge+1)%o.p.length]
  const len = Math.hypot(X-x,Z-z), a = (X-x)/len, c = (Z-z)/len
  const pos = (u,h,d) => [x+u*a-c*d,o.base+h,z+u*c+a*d]
  return { x, z, a, c, len, pos }
}

// An unmapped index draws the same wall with its generic windows only.
function draw(edge,index=edge) {
  const { len, pos } = wall(edge), planes = [], boxes = []
  let tints = 0
  expect(facadeBay({},o,len,(...v)=>planes.push(v),(...v)=>boxes.push(v),pos,
    () => (++tints*.37)%1,grid.elevation,index)).toBe(true)
  return { planes, boxes, tints }
}

const without = (list,other) => {
  const known = new Set(other.map(v=>JSON.stringify(v)))
  return list.filter(v=>!known.has(JSON.stringify(v)))
}
const rects = ({planes,boxes}) => [
  ...planes.map(([u,v,w,h])=>[u,v,u+w,v+h]),
  ...boxes.map(([u,v,w,h])=>[u-w/2,v-h/2,u+w/2,v+h/2]),
]

function compare(edge) {
  const generic = draw(edge,-1), drawn = draw(edge)
  const pick = (a,b) => ({ planes:without(a.planes,b.planes), boxes:without(a.boxes,b.boxes) })
  const removed = pick(generic,drawn)
  return { generic, drawn, removed, door:pick(drawn,generic), kept:pick(generic,removed) }
}

for (const { edge, x, z, len, normal, leaves, sashes } of doors) {
  const face = wall(edge)
  const at = (x-face.x)*face.a + (z-face.z)*face.c

  test(`the mapped point on wall ${edge} falls inside its doorway`, () => {
    expect(face.len).toBeCloseTo(len,1)
    expect(-face.c).toBeCloseTo(normal[0],1)
    expect(face.a).toBeCloseTo(normal[1],1)
    expect(Math.abs((z-face.z)*face.a-(x-face.x)*face.c)).toBeLessThan(.3)
    const spans = rects(compare(edge).door)
    expect(Math.min(...spans.map(r=>r[0]))).toBeLessThan(at-.2)
    expect(Math.max(...spans.map(r=>r[2]))).toBeGreaterThan(at+.2)
  })

  test(`wall ${edge} only gives up the lower sash behind the door`, () => {
    const { generic, drawn, removed, door, kept } = compare(edge)
    expect(drawn.tints).toBe(generic.tints)
    expect(removed.planes.filter(v=>v[5]==='#292e31')).toHaveLength(sashes)
    for (const [,v] of rects(removed)) expect(v).toBeLessThan(o.h/2)
    // Keep a visible pier between Avery's north court entrance
    // and the next sill without moving outside the mapped doorway.
    if (edge === 20) {
      const end = Math.max(...rects(door).map(r=>r[2]))
      const start = Math.min(...rects(door).map(r=>r[0]))
      expect(Math.abs(at-(start+end)/2)).toBeLessThan(.25)
      const next = Math.min(...rects(kept).filter(([l,b])=>l>end && b<1).map(r=>r[0]))
      expect(Number.isFinite(next)).toBe(true)
      expect(next-end).toBeGreaterThan(.2)
    }
    // The door and its trim stay on the wall and clear of every other sash.
    for (const [l,b,r,t] of rects(door)) {
      expect(l).toBeGreaterThan(.1)
      expect(r).toBeLessThan(face.len-.1)
      for (const [L,B,R,T] of rects(kept)) expect(l<R && r>L && b<T && t>B).toBe(false)
    }
  })

  test(`the leaves on wall ${edge} stand on the local grade`, () => {
    const { door } = compare(edge)
    const glass = door.planes.filter(([,,w,h])=>w>.5 && w<.7 && h>1.6)
    const pulls = door.boxes.filter(v=>v[6]==='#a39175')
    expect(glass).toHaveLength(leaves)
    expect(pulls).toHaveLength(leaves)
    // The threshold is the lowest of the fitted pieces.
    const [u,v,w,h] = door.boxes.reduce((a,b)=>a[1]<b[1]?a:b)
    for (const s of [-.4,0,.4]) {
      const [X,,Z] = face.pos(u+s*w,0,.3), grade = grid.elevation(X,Z)-o.base
      expect(v+h/2).toBeGreaterThan(grade-.05)
      expect(v+h/2).toBeLessThan(grade+.2)
      expect(v-h/2).toBeLessThan(grade)
      for (const pane of glass) expect(pane[1]).toBeGreaterThan(grade)
      for (const pull of pulls) {
        const stile = door.planes.find(v=>v[3]>2.25 && v[0]<pull[0] && v[0]+v[2]>pull[0])
      expect(pull[4]-pull[5]/2).toBeLessThanOrEqual(stile[4])
      expect(pull[1]-grade).toBeGreaterThan(.85)
        expect(pull[1]-grade).toBeLessThan(1.25)
      }
    }
  })
}
