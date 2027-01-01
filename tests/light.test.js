import { test, expect } from 'vitest'
import * as T from 'three'
import { pondRing, pondGeometry, pondLevel, bank } from '../src/world/throop/garden'
import { district, ranges } from '../src/engine/distance'
import { grain } from '../src/materials/grain'
import { addedSince, campusShaders, photographicLight, uploadTerrain, viewShaders } from '../src/engine/light'
import { clipped } from '../src/engine/distance'
import data from '../public/data/campus.json'

test('prepare one of each late program without moving objects out of their groups', () => {
  const geo = new T.BoxGeometry()
  const door = new T.Group(),
    hands = new T.Group()
  const metal = new T.Mesh(geo, new T.MeshStandardMaterial())
  const glass = new T.Mesh(geo, new T.MeshStandardMaterial({ transparent: true }))
  const arm = new T.Mesh(geo, new T.MeshLambertMaterial())
  const foliage = new T.InstancedMesh(geo, arm.material, 2)
  const blink = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true }))
  door.add(metal, glass, metal.clone(), blink)
  hands.add(arm, arm.clone(), foliage)
  expect([...viewShaders([door, hands])]).toEqual([metal, glass, arm])
  foliage.setColorAt(0, new T.Color())
  expect([...viewShaders([door, hands])]).toEqual([metal, glass, arm, foliage])
  expect(hands.children).toContain(arm)
  expect(glass.parent).toBe(door)
})

test('upload four desktop canvas bands in source order with a single mip chain', async () => {
  const map = new T.CanvasTexture({ width: 4096, height: 4096 })
  const rows = []
  let allocated = 0
  const renderer = {
    capabilities: { maxTextureSize: 4096 },
    initTexture(tex) {
      expect(tex).toBe(map)
      expect(tex.source.dataReady).toBe(false)
      expect(tex.mipmapsAutoUpdate).toBe(false)
      allocated++
    },
    copyTextureToTexture(src, dst, box, at) {
      expect(src).not.toBe(dst)
      expect(dst).toBe(map)
      expect(src.image).toBe(map.image)
      expect(box.min.toArray()).toEqual(at.toArray())
      expect(box.max.x).toBe(4096)
      rows.push([box.min.y, box.max.y, dst.mipmapsAutoUpdate])
    },
  }
  const done = uploadTerrain(renderer, map)
  expect(rows).toHaveLength(1)
  await done
  expect(rows).toEqual([
    [0, 1024, false],
    [1024, 2048, false],
    [2048, 3072, false],
    [3072, 4096, true],
  ])
  expect(allocated).toBe(1)
  expect(map.source.dataReady).toBe(true)
  expect(map.mipmapsAutoUpdate).toBe(true)
})

test('small canvases and data textures use the direct upload', async () => {
  const seen = []
  const textures = [
    new T.CanvasTexture({ width: 2048, height: 2048 }),
    new T.DataTexture(null, 4096, 4096),
  ]
  for (const texture of textures)
    await uploadTerrain({ initTexture: (tex) => seen.push(tex) }, texture)
  expect(seen).toEqual(textures)
})

test('leave downscaling to Three on a small GPU and retry a refused band as a full image', async () => {
  const texture = new T.CanvasTexture({ width: 4096, height: 4096 })
  const allocations = []
  const renderer = {
    capabilities: { maxTextureSize: 2048 },
    initTexture: (tex) => allocations.push([tex.source.dataReady, tex.mipmapsAutoUpdate]),
    copyTextureToTexture() {
      throw Error('image crop refused')
    },
  }
  await uploadTerrain(renderer, texture)
  expect(allocations).toEqual([[true, true]])
  renderer.capabilities.maxTextureSize = 8192
  const version = texture.version
  await uploadTerrain(renderer, texture)
  expect(allocations.slice(1)).toEqual([
    [false, false],
    [true, true],
  ])
  expect(texture.version).toBeGreaterThan(version)
})

test('prepare tinted and plain instances separately and honor explicit shaders', () => {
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
  const { clipped } = await import('../src/engine/distance')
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

test('late models are still warmed up after planting tiles leave the scene', () => {
  const scene = new T.Scene()
  const geometry = new T.BoxGeometry(),
    leaf = new T.MeshLambertMaterial()
  for (let i = 0; i < 8; i++) scene.add(clipped(new T.InstancedMesh(geometry, leaf, 2), 100))
  const added = addedSince(scene)
  const walker = new T.Mesh(geometry, new T.MeshStandardMaterial())
  scene.add(walker)
  ranges(scene)
  const cart = new T.Mesh(geometry, new T.MeshBasicMaterial())
  scene.add(cart)
  // The tiles' programs were prepared already, so their batches are left out.
  expect(added()).toEqual([walker, cart])
})

test('contact shading skips the cleared pixels behind indoor window glass', () => {
  let quad
  const renderer = {
    capabilities: { maxSamples: 4 },
    getDrawingBufferSize: (v) => v.set(800, 600),
    setRenderTarget() {},
    render: (o) => { if (!o.isScene) quad = o },
  }
  photographicLight(renderer)(new T.Scene(), new T.PerspectiveCamera(), false)
  // The early exit reads the same in GLSL and JavaScript but for its numbers.
  const exit = quad.material.fragmentShader.match(/float occlusion\(float d, float noise\)\{\s*(?:\/\/[^\n]*\s*)*if\(([^)]*)\)return 0\.;/)[1]
  const skips = new Function('d', 'limits', 'return ' + exit.replace(/(\d)\.(?!\d)/g, '$1'))
  for (const far of [65, 82]) {
    // Glass writes no depth, so the window keeps the far plane after a clear.
    expect(skips(far, { y: far })).toBe(true)
    expect(skips(far * 0.9999, { y: far })).toBe(true)
    expect(skips(far * 0.9, { y: far })).toBe(false)
  }
  expect(skips(200, { y: 34000 })).toBe(false)
  expect(skips(311, { y: 34000 })).toBe(true)
})
