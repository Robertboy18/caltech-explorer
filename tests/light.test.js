import { test, expect } from 'vitest'
import * as T from 'three'
import { pondRing, pondGeometry, pondLevel, bank } from '../src/garden'
import { district, ranges } from '../src/distance'
import { grain } from '../src/grain'
import { campusShaders } from '../src/light'
import data from '../public/data/campus.json'

test('preparing car paint also prepares its uncolored trim, and honors explicit shaders', () => {
  const g = new T.BoxGeometry()
  const m = new T.MeshLambertMaterial({ vertexColors: true })
  const part = () => new T.InstancedMesh(g, m, 1)
  const body = part(), trim = part(), extra = part(), pane = new T.Mesh(g, m)
  body.setColorAt(0, new T.Color(0x88aa66))
  expect([...campusShaders([body, trim, extra])]).toEqual([body, trim])
  body.userData.prepareShader = trim.userData.prepareShader = pane.userData.prepareShader = true
  const meshes = [body, trim, extra, pane, new T.Mesh(g, m)]
  expect([...campusShaders(meshes)]).toEqual([body, trim, pane])
  extra.userData.prepareShader = true
  expect([...campusShaders(meshes)]).toEqual([body, trim, extra, pane])
})

test('Turtle Pond uses the mapped shore and two level basins', () => {
  const r = pondRing(data)
  expect(r.length).toBeGreaterThan(50)
  expect(pondLevel(6)).toEqual(pondLevel(11))
  expect(pondLevel(22)).toEqual(pondLevel(25))
  expect(pondLevel(6)).toBeGreaterThan(pondLevel(22))
  const g = pondGeometry(r)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    expect(p.getZ(i) - 0.52).toBeCloseTo(pondLevel(p.getX(i) + 9), 4)
  }
  expect(bank(r, 8, 98, 4)).toBeLessThan(pondLevel(8))
  expect(bank(r, 9, 110, 4)).toBe(4)
})

test('distance simplification keeps large faces and restores trim on return', () => {
  const raw = new T.BufferGeometry()
  raw.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0, 5, 0, 0, 0, 3, 0, 0, 0, 0, 0.05, 0, 0, 0, 0.1, 0,
        0, 3, 0, 5, 0, 0, 5, 0.04, 0],
      3,
    ),
  )
  raw.userData.trim = [3, 6]
  const s = new T.Scene()
  const m = district(
    new T.Mesh(raw, new T.MeshLambertMaterial()),
    new T.MeshBasicMaterial(),
  )
  s.add(m)
  const set = ranges(s)
  set(new T.Vector3(0, 0, 250), false)
  expect([...m.geometry.index.array]).toEqual([0, 1, 2, 6, 7, 8])
  const far = m.geometry
  const r = raw.boundingBox.max.z - raw.boundingSphere.center.z
  const approach = (distance) => set(raw.boundingSphere.center.clone().add(new T.Vector3(0, 0, r + distance)), false)
  approach(82)
  expect(m.geometry).toBe(far)
  approach(76)
  expect(m.geometry).toBe(raw)
  approach(86)
  expect(m.geometry).toBe(raw)
  set(new T.Vector3(), false)
  expect(m.geometry).toBe(raw)
  s.userData.graphics = 'balanced'
  approach(86)
  expect(m.geometry).toBe(far)
  s.userData.graphics = 'maximum'
  set(new T.Vector3(0, 0, 86), false, undefined, false, true)
  expect(m.geometry).toBe(raw)
  set(new T.Vector3(0, 0, 800), false)
  expect(m.visible).toEqual(false)
  set(new T.Vector3(), true)
  expect(m.visible).toEqual(true)
})

test('grass, aggregate and wear share a repeatable mipmapped texture', () => {
  const t = grain()
  expect(t).toBe(grain())
  expect(t.generateMipmaps).toBe(true)
  expect(t.wrapS).toBe(T.RepeatWrapping)
  for (let i = 0; i < 4; i++) {
    const v = t.image.data.filter((_, j) => j % 4 === i).slice(0, 100)
    expect(Math.max(...v) - Math.min(...v)).toBeGreaterThan(30)
  }
})

test('turning restores shared foliage, colors, offscreen shadows and reflections', async () => {
  const { clipped } = await import('../src/distance')
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(60, 1, .1, 100)
  const trunk = new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3)
  const leaves = new T.InstancedMesh(new T.BoxGeometry(),trunk.material,3)
  for(const [i,z] of [10,-10,-10].entries()){
    trunk.setMatrixAt(i,new T.Matrix4().makeTranslation(0,i===2?10:0,z))
    trunk.setColorAt(i,new T.Color(i===1?'blue':'red'))
  }
  leaves.instanceMatrix=trunk.instanceMatrix
  leaves.instanceColor=trunk.instanceColor
  trunk.castShadow=true
  const pool=new T.Mesh(new T.PlaneGeometry(3,3))
  pool.isReflector=true
  pool.position.set(0,5,-10)
  scene.add(clipped(trunk,50),clipped(leaves,50),pool)
  const update=ranges(scene)
  update(cam.position,false,cam)
  expect(trunk.count).toBe(2)
  expect(leaves.count).toBe(2)
  const color=new T.Color()
  leaves.getColorAt(0,color)
  expect(color.getHexString()).toBe('0000ff')
  cam.rotation.y=Math.PI
  update(cam.position,false,cam)
  expect(trunk.count).toBe(1)
  trunk.getColorAt(0,color)
  expect(color.getHexString()).toBe('ff0000')
  update(cam.position,false,cam,true)
  expect(leaves.count).toBe(3)
  cam.rotation.y=0
  update(cam.position,false,cam)
  expect(trunk.count).toBe(2)
})
