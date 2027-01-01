import { expect,test } from 'vitest'
import { Box3, Mesh, Object3D, PerspectiveCamera } from 'three'
import { dabneyGarden, gardenBarrier, gardenScreen } from '../src/world/grounds/gardenWalls'
import { obstruction } from '../src/gameplay/navigation'
import { chaseCamera } from '../src/gameplay/bike'
import { benchInReach } from '../src/gameplay/benchReach'
import { createContacts } from '../src/gameplay/contacts'
import { stepIndex } from '../src/gameplay/stairs'
import { courtSteps } from '../src/world/beckman/beckmanCourt'

test('the hedge above the wall shades the lens but leaves flight and both gateways open',()=>{
  const g=(x,z)=>.02*z-1
  for(const z of [6,18,30,36]){
    const y=g(25.3,z)
    expect(gardenScreen(24.69,z,y+2.35,g)).toBe(true)
    expect(gardenScreen(25.3,z,y+2.69,g)).toBe(false)
    expect(gardenScreen(23,z,y+2.31,g)).toBe(false)
    expect(gardenBarrier(25.3,z,2.35,.22)).toBe(false)
  }
  for(const z of [3.475,38.45]) expect(gardenScreen(25.3,z,g(25.3,z)+2.3,g)).toBe(false)
})

test('Alumni Garden gates leave both approaches clear for bikes',()=>{
  for(const z of [3.475,38.45]){
    for(let x=22;x<29;x+=.1)expect(gardenBarrier(x,z,0,.55)).toBe(false)
    expect(gardenBarrier(25.3,z+2,0,.22)).toBe(true)
  }
  expect(gardenBarrier(12,.3,0,.22)).toBe(true)
  expect(gardenBarrier(-93,-2.7,0,.22)).toBe(true)
})

test('both ends of both Beckman stairs have capped concrete returns',()=>{
  for(const dir of [-1,1]){
    const boxes=[]
    const steps = stepIndex()
    courtSteps({steps,tread:steps.add,box(...args){boxes.push(args)}},0,()=>0,0,0,dir)
    for(const s of [-1,1]){
      const ends=boxes.filter(([x])=>x===s*7.87)
      expect(ends.map(a=>a.slice(3,7))).toEqual([[.16,.92,2.32,'#eee8db'],[.23,.1,2.32,'#d6cbbb']])
    }
  }
})

test('Dabney north screens frame an unobstructed stair and landing',()=>{
  for(const x of [-16,-6])expect(gardenBarrier(x,9.07,0,.22)).toBe(true)
  for(const x of [-18.22,-3.48])expect(gardenBarrier(x,13,0,.22)).toBe(true)
  for(let z=7;z<17;z+=.2)expect(gardenBarrier(-10.125,z,0,.55)).toBe(false)
})

// The garden as built: its contacts, its sidewalk benches and the box
// round the leaves of the hedge on the east wall.
function garden() {
  const contacts = createContacts(), benches = [], leaves = new Box3(), at = new Object3D()
  const skip = () => {}
  dabneyGarden({
    box: skip, cyl: skip, tread: skip, steps: { add: skip }, contacts,
    bench: (x,z,y,w,d,yaw) => benches.push({ x,z,y,yaw }),
    shape(g,x,y,z,w,h,d,c,ry=0,rz=0) {
      if (x<24 || x>27 || z<5 || z>37 || y<1.2 || !/^#(384e25|465f2f|3b5424)$/.test(c)) return
      at.position.set(x,y,z)
      at.scale.set(w,h,d)
      at.rotation.set(0,ry,rz,'YXZ')
      at.updateMatrix()
      const leaf = new Mesh(g)
      leaf.applyMatrix4(at.matrix)
      leaf.updateMatrixWorld()
      leaves.expandByObject(leaf, true)
    },
  }, () => 0)
  const ground = Object.assign(() => 0, { contacts }), none = () => false
  const blocked = (x,z,y) => obstruction(none, none, ground, x, z, y)
  const lens = (x,z,y) => gardenScreen(x,z,y,ground) || blocked(x,z,y)
  return { ground, benches, leaves, blocked, lens }
}

test('nobody on foot or on a bike can bring the lens into the Dabney east hedge', () => {
  const { leaves,blocked } = garden()
  // A corner of the near plane reaches this far from the eye.
  const lens = .33
  for (let z = leaves.min.z-lens; z <= leaves.max.z+lens; z += .25)
    for (let x = leaves.min.x-lens; x <= leaves.max.x+lens; x += .05)
      expect(blocked(x,z), [x.toFixed(2),z.toFixed(2)].join()).toBeTruthy()
})

test.each([
  ['garden', -1], ['sidewalk', 1],
])('the follow camera stays behind a walker beside the hedge on the %s side', (_,side) => {
  const { ground,blocked,lens } = garden()
  let x = 25.3
  while (blocked(x,20)) x += side*.01
  const old = globalThis.innerHeight
  try {
    globalThis.innerHeight = 720
    for (const yaw of [0, Math.PI]) {
      const p = { x, z:20, yaw, pitch:0, orbit:0, frameTime:1/60 }
      const cam = new PerspectiveCamera(58, 16/9, .2, 100)
      chaseCamera(p, cam, ground, lens, 0)
      expect(Math.abs(cam.position.z-p.z)).toBeGreaterThan(4)
    }
  } finally {
    globalThis.innerHeight = old
  }
  // It gives up no more of the lawn or the sidewalk than that takes.
  expect(Math.abs(x-25.3)).toBeLessThan(1.05)
})

test('the sidewalk bench in the hedge wall is still offered from the walk in front', () => {
  const { benches,blocked } = garden()
  const bench = benches.find(s => s.z === 32)
  const at = { x:26.4, z:32 }
  expect(blocked(at.x,at.z)).toBeFalsy()
  expect(benchInReach(benches, at, 0, 1.65, blocked)).toBe(bench)
  // Along the sidewalk past the bench, on foot and riding.
  for (let z = 4; z < 38; z += .1)
    expect(obstruction(() => false, () => false, () => 0, 27.9, z, undefined, true), z).toBeFalsy()
})

test('both garden gates beside the hedge still let a walker and a bike through', () => {
  const { ground,blocked } = garden()
  for (const z of [3.475, 38.45])
    for (let x = 22; x < 29; x += .1) {
      expect(blocked(x,z), [x.toFixed(1),z].join()).toBeFalsy()
      expect(obstruction(() => false, () => false, ground, x, z, undefined, true)).toBeFalsy()
    }
})
