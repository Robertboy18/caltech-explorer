import { afterEach, expect, test } from 'vitest'
import * as T from 'three'
import cover from '../src/gameplay/hideCover.json'
import { hideCover } from '../src/gameplay/hideCover'
import { fairCover, ranges } from '../src/engine/distance'
import { plantCover } from '../src/engine/hedgeCrowns'

const material = new T.MeshLambertMaterial({ vertexColors:true })
const ground = (x,z) => .01*x + .019*z
afterEach(() => { fairCover(false) })

function fixture() {
  const boxes = [], contacts = [], shapes = [], shrubs = []
  return {
    boxes, contacts: { box: (...args) => contacts.push(args) }, collisions: contacts,
    box: (...args) => boxes.push(args), steps: { shrubs },
    shape: (...args) => shapes.push(args), shapes,
  }
}

const visible = scene => scene.children.filter(m => m.isInstancedMesh && m.visible && m.count)
const faces = m => (m.geometry.index || m.geometry.attributes.position).count/3
const cost = meshes => meshes.reduce((n,m) => n+m.count*faces(m),0)
const count = meshes => meshes.reduce((n,m) => n+m.count,0)

test('instance only rounded planting, retain every sight barrier, leaf spray, screen and planter', () => {
  const regular = fixture(), batch = fixture(), scene = new T.Scene()
  hideCover(regular,ground)
  plantCover(scene,batch,ground,material)
  expect(batch.collisions).toEqual(regular.collisions)
  expect(batch.boxes).toEqual(regular.boxes)
  expect(batch.steps.shrubs).toEqual(regular.steps.shrubs)
  expect(batch.shapes).toHaveLength(0)
  const baseline = regular.shapes.reduce((sum,[g]) => sum+g.attributes.position.count/3,0)
  expect(baseline).toBeGreaterThan(350000)
  const draw = ranges(scene)
  const eye = new T.Vector3(100,150,30)
  draw(eye,false)
  const far = visible(scene)
  expect(far.length).toBeLessThanOrEqual(3)
  expect(count(far)).toBe(regular.shapes.length)
  expect(cost(far)).toBeLessThan(baseline*.35)
  expect(far.every(m => m.castShadow && m.receiveShadow)).toBe(true)
  for(const [low,max] of [[true,false],[false,false],[false,true]]) {
    fairCover(true)
    draw(eye,low,null,false,max)
    expect(count(visible(scene))).toBe(regular.shapes.length)
    expect(cost(visible(scene))).toBe(baseline)
  }
  fairCover(false)
  draw(eye,false)
  expect(cost(visible(scene))).toBeLessThan(baseline*.35)
})

test('the distant hull retains the crown height and stays within six percent of the original width', () => {
  const scene = new T.Scene()
  plantCover(scene,fixture(),ground,material,{ pieces: cover.pieces.slice(0,12) })
  const shapes = new Set(scene.children.map(m=>m.geometry))
  expect(shapes.size).toBeLessThanOrEqual(3)
  const mesh = scene.children.find(m=>m.name === 'Distant hedge crowns')
  const full = scene.children.find(m=>m !== mesh && m.instanceMatrix === mesh.instanceMatrix)
  for (const m of [full, mesh]) m.geometry.computeBoundingBox()
  const expected = full.geometry.boundingBox, actual = mesh.geometry.boundingBox
  for (const side of ['max','min']) {
    expect(actual[side].y).toBeCloseTo(expected[side].y,5)
    for (const axis of ['x','z']) expect(Math.abs(actual[side][axis]-expected[side][axis])).toBeLessThan(.06)
  }
})

test('crowns within a lamp beam stay in the illuminated batch, including the blur at the edge', () => {
  const piece = cover.pieces.find(p=>p.kind==='hedge')
  const {x,z} = piece
  const model = fixture()
  hideCover(model,ground,[piece])
  const expected = model.shapes.length
  function staticCount(u,y,beam,compact=false) {
    const batch=fixture()
    batch.fixtures = [[u,y,z,beam]]
    plantCover(new T.Scene(),batch,ground,material,{ pieces: [piece], compact })
    return batch.shapes.length
  }
  const h=ground(x,z)+3.4
  expect(staticCount(x,h,9)).toBe(expected)
  expect(staticCount(x,h)).toBe(expected)
  expect(staticCount(x,h-10)).toBe(0)
  expect(staticCount(x+25,h,3)).toBe(0)
  const edge = Math.max(...model.shapes.map(([,u])=>u))
  expect(staticCount(edge+4.7,h,3)).toBeGreaterThan(0)
  expect(staticCount(edge+5.1,h,3)).toBe(0)
  expect(staticCount(edge+5.1,h,3,true)).toBeGreaterThan(0)
})

test('panning and switching cover preserve exactly one crown per visible position', () => {
  const scene=new T.Scene()
  const sample=cover.pieces.find(p=>p.kind==='hedge')
  const pieces=[[-85,-2],[-16,-42],[16,-42],[75,-3],[5,-200],[280,10]].map(([x,z])=>({...sample,x,z}))
  plantCover(scene,fixture(),ground,material,{ pieces })
  const camera = new T.PerspectiveCamera(62,1.5,.1,900)
  camera.position.set(0,0,0)
  const draw = ranges(scene)
  const coords = new Map()
  for (const yaw of [0,-1.57,1.57,0]) {
    camera.rotation.y=yaw
    for(const fair of [false,true,false]){
      fairCover(fair)
      draw(camera.position,false,camera)
      const points=[]
      for(const m of visible(scene)){
        for(let i=0;i<m.count;i++)
          points.push(m.instanceMatrix.array.slice(i*16+12,i*16+15).join())
      }
      expect(points.length).toBeGreaterThan(0)
      expect(new Set(points).size).toBe(points.length)
      expect(points.sort()).toEqual(coords.get(yaw)??points)
      coords.set(yaw,points)
    }
  }
  expect(coords.get(-1.57)).not.toEqual(coords.get(1.57))
})

test('near cover keeps the original tilt, dimensions, position and swatch at all levels', () => {
  const pieces = ['hedge','shrubs','planter'].map(kind=>cover.pieces.find(p=>p.kind===kind))
  for(const piece of pieces){
    const regular = fixture(), scene = new T.Scene()
    hideCover(regular,ground,[piece])
    plantCover(scene,fixture(),ground,material,{ pieces: [piece] })
    const draw = ranges(scene), centre = new T.Vector3(piece.x,ground(piece.x,piece.z),piece.z)
    for(const [low,max] of [[true,false],[false,false],[false,true]]) {
      draw(centre,low,null,false,max)
      const wanted = regular.shapes.map(([g,x,y,z,w,h,d,color,ry=0,rz=0,rx=0])=>{
        const obj=new T.Object3D()
        obj.position.set(x,y,z)
        obj.rotation.set(rx,ry,rz,'YXZ')
        obj.scale.set(w,h,d)
        obj.updateMatrix()
        return [g.attributes.position.count/3, ...obj.matrix.elements, ...new T.Color(color).toArray()].map(Math.fround).join()
      })
      const actual = []
      for(const mesh of visible(scene)){
        const m=new T.Matrix4(), c=new T.Color()
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,m)
          mesh.getColorAt(i,c)
          actual.push([faces(mesh),...m.elements,...c.toArray()].join())
        }
      }
      expect(actual.sort()).toEqual(wanted.sort())
    }
    const far = centre.clone().add(new T.Vector3(0,140,0))
    draw(far,false)
    expect(visible(scene).every(m=>faces(m)===20)).toBe(true)
    draw(far,false,null,false,true)
    expect(visible(scene).some(m=>faces(m)===80)).toBe(true)
  }
})
