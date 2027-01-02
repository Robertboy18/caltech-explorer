import { expect, test } from 'vitest'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { avatars } from '../src/gameplay/avatar'
import { crownView, chaseLeaves, setLeafView } from '../src/engine/crownView'

const reach = Math.hypot(5,1.15)
const clear = () => false
function chase(crownReach, aspect = 1.75) {
  const camera = new PerspectiveCamera(54,aspect)
  const draw = avatars(camera,new Scene())
  const ground = Object.assign(()=>1.36,{crownReach})
  const p = { x:-32.5, z:54.89, yaw:3.13, pitch:-.354, alt:3.48, frameTime:1/60 }
  const origin = new Vector3(p.x,1.36+p.alt,p.z)
  const tick = (blocked=clear,photo=false)=>{
    camera.position.copy(origin)
    camera.rotation.set(p.pitch,-p.yaw,0,'YXZ')
    draw(1,0,0,aspect,p,ground,0,blocked,photo)
    expect([p.x,p.z,p.alt]).toEqual([-32.5,54.89,3.48])
    expect(camera.position.distanceTo(origin)).toBeCloseTo(blocked && !photo ? p.flightArm : 0)
    return p.flightArm
  }
  return { tick, draw }
}

test('only a local chase camera shortens for leaves, before easing back to full reach', () => {
  let limit = 1.8, probes=0
  const { tick, draw } = chase((origin,direction,cap)=>{
    probes++
    expect(direction.length()).toBeCloseTo(1)
    expect(origin.y).toBeCloseTo(4.84)
    return Math.min(limit,cap)
  })
  expect(tick()).toBe(1.8)
  expect(draw.models[0].visible).toBe(true)
  limit=reach
  expect(tick()).toBeGreaterThan(1.8)
  expect(tick()).toBeLessThan(reach)
  expect(tick(()=>true)).toBe(0)
  expect(draw.models[0].visible).toBe(false)
  const before=probes
  tick(clear,true)
  tick(null)
  expect(probes).toBe(before)
  expect(tick()).toBeCloseTo(reach)
})

test.each([.48,1.75])('Hale flight stays in front of the visible crown at aspect %f', (aspect)=>{
  const trees = crownView()
  // Rendered matrix at the arcade on Beckman Mall.
  trees.include(new Float32Array([.876,0,-13.576,0, 0,11.973,0,0, 14.638,0,.944,0, -36.219,1.007,52,1]))
  const { tick, draw } = chase(trees.limit,aspect)
  expect(tick()).toBeGreaterThan(.65)
  expect(tick()).toBeLessThan(3.25)
  expect(draw.models[0].visible).toBe(true)
})

const tree = (x,z,h=8)=>[h,0,0,0, 0,h,0,0, 0,0,h,0, x,0,z,1]
const east = new Vector3(1,0,0)
test('the whole chase arm is checked across negative tile edges, preserving any nearer wall', ()=>{
  const { include,limit }=crownView()
  include(new Float32Array([...tree(-25,-1,0),...tree(-20,-1)]))
  const eye = new Vector3(-25,5.4,-1)
  expect(limit(eye,east,reach)).toBeGreaterThan(1)
  expect(limit(eye,east,reach)).toBeLessThan(2.5)
  expect(limit(eye,east,.77)).toBe(.77)
  const treeOnly=limit(eye,east,reach)
  for (let cap=0;cap<=reach;cap+=.05)
    expect(limit(eye,east,cap)).toBeCloseTo(Math.min(cap,treeOnly))
  expect(limit(eye,east.clone().negate(),reach)).toBe(reach)
  expect(limit(new Vector3(-25,1,-1),east,reach)).toBe(reach)
  expect(limit(new Vector3(-25,20,-1),east,reach)).toBe(reach)
  expect(limit(new Vector3(-25,11,-1),new Vector3(.8,-.6,0),reach)).toBeLessThan(reach)
})

test('a grazing pan blends smoothly through the outer sprays in either tree order', ()=>{
  const gap = (a,b)=>{
    const { include,limit }=crownView()
    include([...tree(-1,a),...tree(-1,b)])
    return Array.from({length:200},(_,i)=>limit(new Vector3(-6,5.4,i*.025),east,reach))
  }
  const pan=gap(0,-1)
  expect(pan).toEqual(gap(-1,0))
  expect(pan[0]).toBeLessThan(2.5)
  expect(pan.at(-1)).toBe(reach)
  for (let i=1;i<pan.length;i++) {
    expect(pan[i]).toBeGreaterThanOrEqual(pan[i-1])
    expect(pan[i]-pan[i-1]).toBeLessThan(.21)
  }
})

test('moving through dense leaves never collapses the whole camera onto the pilot', ()=>{
  const { include,limit }=crownView()
  include(tree(0,0))
  const p=new Vector3(0,5.4,0)
  expect(limit(p,east,reach)).toBeGreaterThan(1.9)
  expect(limit(p,east,.2)).toBe(.2)
})

test('the leaned, forked canopy beside the footbridge includes its projecting branch tips', ()=>{
  const { include,limit }=crownView()
  include(new Float32Array([5.155,2.39,16.25,0,-1.905,15.164,-1.626,0,-17.447,-1.574,5.767,0,10.26,-.396,91.53,1]))
  const p = new Vector3(14.74,7.9,92.31)
  const towards = new Vector3(-.893,.449,0).normalize()
  expect(limit(p,towards,reach)).toBeGreaterThan(1.9)
  expect(limit(p,towards,reach)).toBeLessThan(2.65)
  expect(limit(p.clone().setY(2),towards,reach)).toBe(reach)
})

test('only the local chase eye opens the leaf shader, leaving shadow and mirror views alone', ()=>{
  const shader = { uniforms:{},fragmentShader:'#include <alphatest_fragment>' }
  chaseLeaves(shader)
  const eye = new Vector3(-4.2,11,0)
  const lens = shader.uniforms.leafLens.value
  setLeafView(eye,4.2)
  expect(lens.toArray().slice(0,3)).toEqual(eye.toArray())
  expect(lens.w).toBeCloseTo(4.2*5/reach)
  expect(shader.fragmentShader).toContain('#include <alphatest_fragment>')
  expect(shader.fragmentShader).toContain('cameraPosition')
  expect(shader.fragmentShader).toContain('vViewPosition')
  setLeafView(eye,0)
  expect(lens.w).toBe(0)
  setLeafView(eye,.49)
  expect(lens.w).toBe(0)
  setLeafView(eye,undefined)
  expect(lens.w).toBe(0)
})
