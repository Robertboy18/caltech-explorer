import { expect, test } from 'vitest'
import { bechtel } from '../src/world/bechtel/bechtel'
import { ride, passableStep, bikeRadius } from '../src/gameplay/motion'
import { stepIndex, walkingSurface } from '../src/gameplay/stairs'
import { createContacts } from '../src/gameplay/contacts'
import { teammateLanding } from '../rooms/teleport'
import { acceptMove } from '../rooms/motion'
import { ground as sharedHeight, staticBlock, arrivalLevel } from '../rooms/playfield'
import { createWorld } from '../rooms/world'
import { grid, survey } from './terrainFixture'
import { placeBuilding } from '../src/world/kit/foundations'
import { obstruction } from '../src/gameplay/navigation'
import { roofAt, occupied } from '../src/gameplay/geo'
import { soil } from '../src/materials/detail'
import { entrySurfaces } from '../src/world/grounds/surfaces'
import { inside } from '../src/engine/polygons'
import campus from '../public/data/campus.json'

const residence = structuredClone(campus.buildings.find(o => o.code === '014'))
placeBuilding(residence, grid.elevation)
const steps = stepIndex()
const boxes = [], contacts = createContacts()
const b = {
  contacts, steps, box(...args) { boxes.push(args) }, quad() {}, cyl() {}, fine() {},
  tread(...args) { steps.add(...args); boxes.push(args) },
}
bechtel(b, { quad() {} }, residence, grid.elevation)
const ground = walkingSurface(survey, grid.elevation, steps)
ground.contacts = contacts
const block = (x,z,bike) => !!obstruction(
  (u,v,y) => occupied([residence],u,v,y), () => false, ground, x, z, undefined, bike,
)

test('the room lands a visitor on the exact riser of the west stair', () => {
  // At 47.82 m a room cell shares both sides of a riser. A crowded
  // entrance moves a new visitor onto the higher side of that cell.
  for (const z of [-288.74, -289.8]) {
    for (let i=0; i<420; i++) {
      const x = 47.60 + i / 100
      expect(arrivalLevel(x,z), [x,z].join()).toBeCloseTo(ground(x,z),1)
    }
  }
})

test('the two residence runs meet the surveyed switchback and second-storey landing', () => {
  // The B23 returns at the turn and top lie about 2.07 and 4.13 m above the pavement.
  const start = ground(52, -289.8)
  expect(ground(46.9, -289.8) - start).toBeCloseTo(2.07, 1)
  expect(ground(46.9, -288.42) - start).toBeCloseTo(2.07, 1)
  expect(ground(52, -288.42) - start).toBeCloseTo(4.13, 1)
  expect(ground(40, -288.6) - start).toBeLessThan(.8)
})

test.each([false, true])('clear travel both ways with protected edges (bike %s)', bike => {
  const turns = [[52.4, -289.8], [46.88, -289.8], [46.88, -288.42], [52.4, -288.42]]
  for (let j = 1; j < turns.length; j++) {
    const [x,z] = turns[j-1], [X,Z] = turns[j]
    let prev = ground(x, z)
    for (let i = 0; i <= 110; i++) {
      const u = x + (X-x)*i/110, v = z + (Z-z)*i/110, y = ground(u,v)
      expect(block(u,v,bike), [u,v].join()).toBe(false)
      expect(passableStep(prev, y) && passableStep(y, prev), [u,v,prev,y].join()).toBe(true)
      prev = y
    }
  }
  const pad = bike ? bikeRadius : .22
  for (const [x,z] of [[49,-290.48], [49,-289.1], [45.95,-289.1], [52,-289.1]]) {
    expect(block(x,z,bike), [x,z].join()).toBe(true)
    expect(steps.blocked(x,z,pad) || contacts.hits(x,z,pad,ground(x,z),ground(x,z)+1.78)).toBeTruthy()
  }
})

test('the rack row spans the lower landing and leaves the middle of the lawn free', () => {
  const rails = boxes.filter(([x,y,z,w,h,d]) => x>39 && x<58 && z< -290.5 && z> -295.5 &&
    w<.09 && h<.09 && d>.75 && d<1.7)
  expect(rails).toHaveLength(10)
  expect(rails.filter(([x]) => x>51.3).length).toBeGreaterThan(1)
  expect(rails.every(([x]) => x>=45.7)).toBe(true)
  for (const x of [45,47,49,51,53]) for (const z of [-298,-301,-304,-306])
    expect(block(x,z,false), [x,z].join()).toBe(false)
})

test.each([false, true])('a bicycle can follow the full stair and turn on the landing (down %s)', down => {
  const bike = { x:53.36, z:down ? -288.42 : -289.8, yaw:-Math.PI / 2 }
  const hits = (x,z,wheel) => !!obstruction((u,v,y) => occupied([residence],u,v,y),
    () => false, ground, x, z, undefined, true, wheel)
  // A full 90 degree pivot right against the guard won't fit the tyres.
  // Take an arc instead, integrating the steering in small inputs.
  expect(ride(bike, 0, 5.77, ground, hits)).toBe(true)
  const pivot = { ...bike }
  ride(pivot, (down ? 1 : -1) * Math.PI / 2, 0, ground, hits)
  expect(Math.abs(Math.sin(pivot.yaw))).toBeGreaterThan(.1)
  const a = Math.PI / 96
  for (let i = 0; i < 96; i++) {
    expect(ride(bike, down ? a : -a, .69*a, ground, hits), 'turn ' + i).toBe(true)
    expect(block(bike.x,bike.z,true)).toBe(false)
  }
  expect(Math.sin(bike.yaw)).toBeCloseTo(1)
  expect(bike.z).toBeCloseTo(down ? -289.8 : -288.42)
  expect(ride(bike, 0, 5.77, ground, hits)).toBe(true)
  expect(bike.x).toBeCloseTo(53.36,1)
  expect(ground(bike.x,bike.z)-ground(53.36,-289.8)).toBeCloseTo(down ? 0 : 4.13,1)
})

test.each([true,false])('the mapped courtyard lawn ends before the paved rack row (atlas %s)', atlas => {
  let ring
  const lawns = [], paving = []
  entrySurfaces(new Proxy({
    beginPath() { ring=[] },
    moveTo(x,z) { ring.push([x,z]) }, lineTo(x,z) { ring.push([x,z]) },
    fill() { if (ring?.length) lawns.push(ring) },
    fillRect(x,z,w,d) { if (x>35 && x<55 && z< -292) paving.push([x,z,w,d]) },
  }, { get(s,k) { return s[k] ?? (()=>{}) } }), atlas)
  expect(lawns.some(r=>inside(r,49,-301))).toBe(true)
  for (const [u,v] of [[47.14,-293.37],[55.51,-293.37],[52.9,-289.8],[46.7,-288.42]]) {
    expect(lawns.some(r=>inside(r,u,v))).toBe(false)
    expect(paving.some(([x,z,w,d])=> u>=x && u<=x+w && v>=z && v<=z+d)).toBe(true)
  }
})

function stairPlayer(id, x, z, mode = 0) {
  return { id, pose: { x, z, y: ground(x,z), yaw: Math.PI/2, pitch: 0, mode, room: '', sitting: false } }
}

test('shared arrivals near the upper guard are on the same floor as the visitor', () => {
  for (const x of [52.1,54.6,56.5]) {
    const visitor = stairPlayer(1,x,-288.54), other = stairPlayer(2,53.36,-289.8)
    const room = { players: [visitor, other], world: createWorld(Date.UTC(2026,11,20,22)), carts: [] }
    const at = teammateLanding(room, other, visitor, 1000)
    expect(at, 'no landing near '+x).toBeDefined()
    expect(at.y).toBeCloseTo(ground(at.x,at.z),1)
    expect(at.y).toBeCloseTo(visitor.pose.y,1)
    expect(block(at.x,at.z,false)).toBe(false)
    expect(sharedHeight(x,-288.54)).toBeCloseTo(visitor.pose.y,1)
  }
})

test.each([0,2])('mode %i can traverse the turn in the shared world in both directions', mode => {
  const points = [[53.36,-289.8],[46.87,-289.8],[46.87,-288.42],[55.27,-288.42]]
  const player = stairPlayer(1,...points[0],mode)
  const room = { players: [player], world: createWorld(Date.UTC(2026,11,20,22)), carts: [] }
  const send = (x,z,yaw,t) => {
    const pose = { ...player.pose, x, z, y: ground(x,z), yaw }
    const next = acceptMove(room,player,pose,t)
    expect(next.pose, [x,z].join()).toEqual(pose)
    expect(Math.abs(next.pose.y - sharedHeight(x,z)), [x,z].join()).toBeLessThan(.19)
    player.pose = next.pose
  }
  let t = 0
  for (const [toX,toZ] of [...points.slice(1),...points.slice(0,-1).reverse()]) {
    const { x,z } = player.pose, yaw = Math.atan2(toX-x,z-toZ)
    const count = Math.ceil(Math.hypot(toX-x,toZ-z)/.22)
    for (let i=1;i<=count;i++)
      send(x+(toX-x)*i/count,z+(toZ-z)*i/count,yaw,t+=100)
  }
  const start = stairPlayer(3,49.4,-289.8,mode)
  expect(acceptMove(room,start,{...start.pose,z:-288.42,y:ground(49.4,-288.42),yaw:Math.PI},t+200).pose).toBeNull()
})

test.each([false, true])('the south approach and the turn past the two beds stay clear (bike %s)', bike => {
  for (let z = -264; z >= -278.6; z -= .15)
    for (const x of [60,61.24,62.5]) expect(block(x,z,bike), x+','+z).toBe(false)
  for (let x = 61.24; x < 82; x += .17) expect(block(x,-276.36,bike), String(x)).toBe(false)
  for (const [x,z] of [[64,-273],[64.4,-269.35],[68,-271.8],[57.96,-271.9],[61.24,-279.96]])
    expect(block(x,z,bike), x+','+z).toBe(true)
})

test('the pavilion roof is parallel to the walk at the south and angled above the north patio', () => {
  const at = (x,z,h) => occupied([residence], x, z, residence.base+h)
  for (const x of [57.5, 61, 67, 81, 92]) {
    expect(at(x,-277.63,4.7)).toBe(residence)
    expect(at(x,-277.2,4.7)).toBeUndefined()
    expect(at(x,-278,6.12)).toBeUndefined()
  }
  for (const [x,z] of [[62,-299.6],[86,-296.35]]) {
    expect(at(x,z,4.7)).toBe(residence)
    expect(at(x,z-1.1,4.7)).toBeUndefined()
  }
})

test('flight clears both sides of the west wing and stops at the whole timber reveal', () => {
  const at = (x,z,h) => occupied([residence], x, z, residence.base+h)
  for (const [x,z] of [[35.65,-300],[18.44,-310],[35.59,-300],[53.28,-278.5]]) {
    expect(at(x,z,7.28)).toBe(residence)
    expect(at(x,z,8.3)).toBeUndefined()
    expect(roofAt(residence,x,z)).toBeCloseTo(residence.base+7.47)
  }
  for (const [x,z] of [[58.55,-279.93],[63.78,-279.90],[58.41,-279.86],[64.31,-279.94]]) {
    expect(at(x,z,1.93)).toBe(residence)
    expect(at(x,-279.79,1.93)).toBeUndefined()
  }
  for(const x of [59.02,60.22,62.07,63.43])
    expect(at(x,-279.79,1.93)).toBeUndefined()
})

test('the north court has two pairs of casements on each side of both wide lounge windows', () => {
  for (const [l, r, z] of [[44.78, 71.83, -318.76], [74.44, 100.5, -324.625]]) {
    const at = boxes.filter(([x, , v]) => x >= l && x <= r && v > z && v < z + .35)
    const backs = at.filter(([, , , w, h]) => w > 2 && w < 5 && h > 10.6)
      .sort((a,b) => a[0]-b[0])
    expect(backs).toHaveLength(5)
    expect(backs.map(b => b[3] > 3)).toEqual([false,false,true,false,false])
    for (const [x, , , width] of backs) {
      const bay = at.filter(([u]) => Math.abs(u-x) < .01)
      expect(bay.filter(([, , , w, h]) => h > 2 && h < 2.65 && w > width-.25)).toHaveLength(3)
      expect(bay.filter(([, , , w, h, depth]) => h < .05 && depth > .23 && w > width-.1)).toHaveLength(12)
      expect(x - width/2).toBeGreaterThan(l)
      expect(x + width/2).toBeLessThan(r)
    }
    // No leftover study fins or generic sills across the new bays.
    expect(at.some(([, , , , , d, tint]) => d === .46 || tint === '#ab683c')).toBe(false)
  }
})

test('three closed doors end the north stair without timber fins across the landings', () => {
  const end = boxes.filter(([x, , z]) => x > 71.84 && x < 74.43 && z > -325.2 && z < -324.68)
  expect(end.filter(([, , , , h, , tint]) => h >= 10 && tint === '#ab683c')).toHaveLength(0)
  for (const y of [.1, 4.15, 7.65]) {
    const face = end.find(([, cy, , w, h]) => Math.abs(cy - residence.base - y - h / 2) < .09 &&
      w > .89 && w < 1.28 && h > 2.1 && h < 2.5)
    expect(face, String(y)).toBeDefined()
    const pull = end.find(([, cy, z, w, h]) => Math.abs(cy - residence.base - y - 1.1) < .15 &&
      z > face[2] && w < .08 && h > .38 && h < .81)
    expect(pull).toBeDefined()
    expect(pull[2]+pull[5]/2).toBeLessThanOrEqual(-324.68)
  }
})

test('the study behind the west end of the window row keeps its glazed return', () => {
  // The much wider corner common area has a shaded two-storey front.
  const panels = boxes.filter(([x,,z,w,h]) => x > 35.65 && x < 44.78 &&
    z > -318.76 && z < -318.48 && w > 1 && h > 2.72)
  for (const [left,right] of [[36,38],[42,44]]) {
    const rows = panels.filter(([x]) => x >= left && x <= right)
    expect(rows.some(([,y]) => y - residence.base < 2.5)).toBe(true)
    expect(rows.some(([,y]) => y - residence.base > 4)).toBe(true)
  }
  for (const [x,,,w] of panels) expect(x+w/2).toBeLessThan(44.78)
})

test('five north path lamps stand in beds without fencing off the paved walk', () => {
  for (const [x,z] of [[50.05,-315.9],[60,-312.1],[69.35,-313.6],[81,-316.4],[92.1,-319.82]]) {
    expect([332,333].some(i=>inside(campus.surfaces[i][1], x,z))).toBe(true)
    for (const bike of [false,true]) {
      expect(block(x,z,bike), [x,z].join()).toBe(true)
      expect(block(x,z+1.6,bike), [x,z].join()).toBe(false)
    }
    expect(staticBlock(x,z), [x,z].join()).toBe(true)
    expect(contacts.hits(x,z,.07,ground(x,z)+3.7,ground(x,z)+4.1)).toBeTruthy()
  }
})

test.each([true,false])('north mulch follows Facilities strips without crossing the path (atlas %s)', atlas => {
  let ring
  const areas = [], colours = []
  entrySurfaces(new Proxy({
    beginPath() { ring=[] },
    moveTo(x,z) { ring.push([x,z]) }, lineTo(x,z) { ring.push([x,z]) },
    fill() { if (ring?.length) { areas.push(ring); colours.push(this.fillStyle) } },
  }, {get(s,k) { return s[k] ?? (()=>{}) }}), atlas)
  for (const id of [332,333]) {
    const polygon = campus.surfaces[id][1]
    expect(areas).toContainEqual(polygon)
    // The terrain builds its signed garden edges from G-R. Painting the
    // brown material first would erase the boundary and all its seedlings.
    if (!atlas) {
      const index = areas.findIndex(p => p[0][0] === polygon[0][0] && p[0][1] === polygon[0][1])
      const rgb = parseInt(colours[index].slice(1),16)
      expect(((rgb >> 8) & 255) - (rgb >> 16)).toBeGreaterThanOrEqual(24)
    }
  }
  expect(areas.some(r=>inside(r,76.4,-313.73))).toBe(false)
})

test('north soil excludes paving joints on both sides of the stair, stopping before the lawn', () => {
  const shader = { uniforms:{}, vertexShader:'#include <begin_vertex>', fragmentShader:'#include <map_fragment>' }
  soil(null,null,null,{},{}).onBeforeCompile(shader)
  const rule = shader.fragmentShader.match(/bool northBeds=([^;]+);/)
  expect(rule).toBeTruthy()
  const tinted = new Function('x','z','return '+rule[1])
  for (const [x,z] of [[43,-318.42],[62,-315.23],[80.44,-318.21],[90.2,-320.64],[97,-324]]) {
    expect(tinted(x,z)).toBe(true)
  }
  for (const [x,z] of [[44,-313],[80,-311],[61,-310],[102,-323],[30,-309]])
    expect(tinted(x,z)).toBe(false)
})

test.each([[49.4,-315.9,0],[49.27,-316.1,.39]])('a second arrival at %s, %s by the lamp has room to move', (x,z,yaw) => {
  const visitor = stairPlayer(1,x,z), other = { id: 2 }
  visitor.pose.yaw = yaw
  const s = { players: [visitor, other], world: createWorld(Date.UTC(2026,11,20)), carts: [] }
  const {pose,correct} = acceptMove(s,other,{...visitor.pose},2000,true)
  expect(correct).toBe(true)
  expect(block(pose.x,pose.z,false)).toBe(false)
})

test.each([
  [52.10,-288.54,1.57,2], [51.61,-288.71,0,0], [46.75,-289.24,.21,2],
  [47.50,-288.9,.26,0], [72.81,-322.74,3.14,2], [74.01,-323.22,.17,0],
  [46.8,-289.5,.79,2], [72.41,-323.61,2.88,2], [72.31,-322.31,5.76,0],
  [74.11,-322.91,0,0], [72.61,-321.41,0,2], [74.01,-322.41,0,2],
  [74.11,-322.71,.26,2], [72.68,-321.47,.36,2],
])(
  'a second arrival at a narrow stair return still has a place at %s, %s', (x,z,yaw,mode) => {
    const visitor = stairPlayer(1,x,z,mode), other = { id:2 }
    visitor.pose.yaw = yaw
    const s={players:[visitor,other],world:createWorld(Date.UTC(2026,11,20)),carts:[]}
    const result=acceptMove(s,other,{...visitor.pose},2000,true)
    expect(result.pose).not.toBeNull()
    const at=result.pose
    expect(result.correct).toBe(true)
    expect(at.mode).toBe(mode)
    expect(Math.hypot(at.x-x, at.z-z)).toBeGreaterThanOrEqual(.58)
    expect(Math.abs(ground(at.x,at.z)-at.y)).toBeLessThan(.22)
    expect(Math.abs(ground(at.x,at.z)-visitor.pose.y)).toBeLessThan(.51)
    expect(block(at.x,at.z,mode===2)).toBe(false)
    if (mode===2) {
      const blocked=(x,z,wheel)=>!!obstruction(
        (u,v,y)=>occupied([residence],u,v,y),()=>false,ground,x,z,undefined,true,wheel)
      expect([.12,-.12].some(d=>ride({...at},0,d,ground,blocked))).toBe(true)
    }
  })

test('a bicycle on the short upper end of the first flight can follow three risers to a free slot', () => {
  const visitor=stairPlayer(1,74.11,-322.41,2), other={id:2}
  visitor.pose.yaw=0
  const room={players:[visitor,other],world:createWorld(Date.UTC(2026,11,20)),carts:[]}
  const {pose}=acceptMove(room,other,{...visitor.pose},2000,true)
  expect(pose).not.toBeNull()
  expect(Math.abs(ground(pose.x,pose.z)-visitor.pose.y)).toBeLessThanOrEqual(.53)
  expect(pose.y).toBeCloseTo(ground(pose.x,pose.z),1)
  expect(block(pose.x,pose.z,true)).toBe(false)
})
