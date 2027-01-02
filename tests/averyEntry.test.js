import { expect, test } from 'vitest'
import campus from '../public/data/campus.json'
import { grid } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { facadeBay } from '../src/world/houses/facades'
import { averyWallEdge } from '../src/world/avery/avery'

const o = structuredClone(campus.buildings.find(b => b.code === '099'))
placeBuilding(o,grid.elevation)

// Facilities door points on the placed outline, with the outward normal.
const doors = [
  { edge:50, x:198.42, z:-314.86, len:5.63, normal:[1,0], leaves:2, sashes:1 },
  { edge:20, x:153.07, z:-326.23, len:16.67, normal:[0,1], leaves:2, sashes:1 },
  { edge:30, x:180.36, z:-287.86, len:1.69, normal:[0,-1], leaves:1, sashes:0 },
]

function wall(edge,ring=o.p) {
  const [x,z] = ring[edge], [X,Z] = ring[(edge+1)%ring.length]
  const len = Math.hypot(X-x,Z-z), a = (X-x)/len, c = (Z-z)/len
  const pos = (u,h,d) => [x+u*a-c*d,o.base+h,z+u*c+a*d]
  return { x, z, a, c, len, pos }
}

// An unmapped index draws the same wall with its generic windows only.
function draw(face,index) {
  const { len, pos } = face, planes = [], boxes = []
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

function compare(edge,face=wall(edge)) {
  const generic = draw(face,-1), drawn = draw(face,edge)
  const pick = (a,b) => ({ planes:without(a.planes,b.planes), boxes:without(a.boxes,b.boxes) })
  const removed = pick(generic,drawn)
  return { generic, drawn, removed, door:pick(drawn,generic), kept:pick(generic,removed) }
}

// Exercise the original Facilities template separately from the recessed
// facade. Keep the bay and tint checks valid for both outlines.
test('the library pair replaces the middle sash in the original east eave template',()=>{
  const edge=44, face=wall(edge)
  expect(face.x).toBeCloseTo(168.51)
  const {generic,drawn,removed,door}=compare(edge)
  expect(drawn.tints).toBe(generic.tints)
  const entrance=face.len/2
  expect(face.z+entrance).toBeCloseTo(-289.46,2)
  expect(removed.planes.some(([u,v,w])=>u<entrance && u+w>entrance && v<3)).toBe(true)
  const spans=rects(door)
  expect(Math.min(...spans.map(r=>r[1]))+o.base).toBeLessThanOrEqual(grid.elevation(167,-289.46)+.01)
  expect(Math.max(...spans.map(r=>r[3]))+o.base).toBeGreaterThan(5.85)
  expect(door.planes.filter(([u,v,w,h])=>w>.55 && w<1 && h>1.5)).toHaveLength(2)
  expect(door.boxes.filter(([u,v,w,h,r])=>w<.08 && h>.25 && h<.55 && r>.1)).toHaveLength(2)
})

test('the rendered pair and both sill windows stand on the recessed upper landing',()=>{
  const index=42, edge=averyWallEdge(index,()=>{})
  expect(edge).toBe(44)
  const [[x,z],[X,Z]]=o.averyWalls.slice(index,index+2)
  expect(x).toBeCloseTo(172.19)
  expect(X).toBe(x)
  expect((z+Z)/2).toBeCloseTo(-289.46)
  const door=compare(edge,wall(index,o.averyWalls)).door
  const panes=door.planes.filter(([,,,h])=>h>2 && h<2.31)
  expect(panes).toHaveLength(4)
  for(const [u,v,w] of panes) {
    const y=grid.elevation(x-.3,z+u+w/2)
    expect(y).toBeCloseTo(4.15)
    expect(o.base+v-y).toBeCloseTo(w>1 ? .556 : .1)
  }
})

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
