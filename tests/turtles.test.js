import {test,expect} from 'vitest'
import * as T from 'three'
import { basking, pondLevel } from '../src/world/throop/garden'
import { swims, turtles } from '../src/world/throop/turtles'

function frame() {
  const scene=new T.Scene()
  const update=turtles(scene)
  const visible=()=>scene.children.filter(m=>m.visible)
  const budget=()=>visible().reduce((sum,m)=>sum+m.count*m.geometry.index.count/3,0)
  return {scene,update,visible,budget}
}

test('a pass high over the garden drops sub-pixel detail and changing altitude clears the pond',()=>{
  const {update,budget}=frame()
  expect(update(0,{x:8,y:2,z:99})).toBe(true)
  const close=budget()
  expect(close).toBeGreaterThan(30000)
  expect(close).toBeLessThan(100000)
  expect(update(50,{x:8,y:35,z:99})).toBe(true)
  expect(budget()).toBeGreaterThan(0)
  expect(budget()).toBeLessThan(14000)
  expect(update(100,{x:8,y:95,z:99})).toBe(false)
  expect(budget()).toBe(0)
  expect(update(150,{x:8,y:2,z:99})).toBe(true)
  expect(budget()).toBe(close)
})

test('a stationary close view animates shells without uploading the same paint each frame',()=>{
  const {update,visible}=frame()
  const eye={x:8,y:1.6,z:101}
  update(5000,eye)
  const bodies=visible().filter(m=>m.material.isMeshStandardMaterial)
  expect(bodies.length).toBeGreaterThan(0)
  for(const m of bodies) {
    const colors=m.instanceColor.version
    const matrix=m.instanceMatrix.version
    update(5016,eye)
    expect(m.instanceMatrix.version).toBeGreaterThan(matrix)
    expect(m.instanceColor.version).toBe(colors)
    expect(m.instanceMatrix.updateRanges).toEqual([{start:0,count:m.count*16}])
  }
})

test('a stationary photo zoom and Maximum retain detail beyond walking range', () => {
  const {scene, update, budget} = frame()
  const camera = new T.PerspectiveCamera(76,16/9,.1,500)
  camera.position.set(8,1,104.56)
  const take = () => {
    camera.updateProjectionMatrix()
    update(0,camera.position,camera)
    return budget()
  }
  const wide = take()
  camera.fov = 28
  const zoom = take()
  expect(zoom).toBeGreaterThan(wide*2)
  camera.fov = 76
  expect(take()).toBe(wide)
  scene.userData.graphics = 'maximum'
  expect(take()).toBeGreaterThan(wide)
})

test('each basin can be culled per camera and its bounds contain swimming loops and wakes',()=>{
  const {scene,update}=frame()
  const camera=new T.PerspectiveCamera(65,16/9,.1,500)
  const view=new T.Frustum()
  camera.position.set(8,1,107)
  const box=new T.Box3(), matrix=new T.Matrix4()
  const visible=to=>{
    camera.lookAt(...to)
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    return scene.children.filter(m=>m.visible && (!m.frustumCulled || view.intersectsObject(m)))
  }
  for (let now=100;now<42000;now+=970) {
    update(now,camera.position)
    expect(visible([8,1,150])).toHaveLength(0)
    expect(visible([8,0,97]).length).toBeGreaterThan(0)
    for (const m of scene.children) {
      if(!m.visible) continue
      if (!m.geometry.boundingBox)m.geometry.computeBoundingBox()
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix)
        box.copy(m.geometry.boundingBox).applyMatrix4(matrix)
        if (!m.boundingSphere.containsPoint(box.min)||!m.boundingSphere.containsPoint(box.max))
          throw Error('an animated part fell outside the visible bound')
      }
    }
  }
})

test('turtles behind the camera keep swimming without asking for a repaint', () => {
  const {scene,update,budget}=frame()
  const camera=new T.PerspectiveCamera(65,16/9,.1,500)
  camera.position.set(8,1,107)
  camera.lookAt(8,0,97)
  expect(update(0,camera.position,camera,camera)).toBe(true)
  camera.lookAt(8,1,150)
  const bodies=scene.children.find(m=>m.material.isMeshStandardMaterial)
  const matrix=bodies.instanceMatrix.version
  expect(update(50,camera.position,camera,camera)).toBe(false)
  // A turn, mirror or window can still draw them before the next tick.
  expect(budget()).toBeGreaterThan(0)
  expect(bodies.instanceMatrix.version).toBeGreaterThan(matrix)
  // Indoors the camera is not where the window looks from.
  expect(update(100,camera.position,camera,null)).toBe(true)
})

test('red-eared sliders have individual adult-scale shells and rest on the stones or in water',()=>{
  const {scene,update}=frame()
  update(2500,{x:14,y:1,z:89})
  const shells=[]
  for(const mesh of scene.children) {
    if(!mesh.material.isMeshStandardMaterial)continue
    const matrix=new T.Matrix4(),scale=new T.Vector3()
    for(let i=0;i<mesh.count;i++) {
      mesh.getMatrixAt(i,matrix)
      scale.setFromMatrixScale(matrix)
      if (Math.abs(scale.x/scale.z-.224/.287)>.001 || Math.abs(scale.y/scale.z-.13/.287)>.001)continue
      const {x,y,z}=new T.Vector3().setFromMatrixPosition(matrix)
      const support=basking.find(([u,v])=>Math.hypot(u-x,v-z)<.01)
      const gap=y-pondLevel(x)
      expect(scale.z*2).toBeGreaterThan(.15)
      expect(scale.z*2).toBeLessThan(.29)
      if (support) expect(Math.abs(gap-scale.y-.208)).toBeLessThan(.013)
      else {
        expect(gap+scale.y).toBeGreaterThan(.018)
        expect(gap-scale.y).toBeLessThan(-.015)
      }
      shells.push(scale.z)
    }
  }
  expect(shells).toHaveLength(swims.length+basking.length)
  expect(Math.max(...shells)-Math.min(...shells)).toBeGreaterThan(.027)
})
