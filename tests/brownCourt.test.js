import { Matrix4, Raycaster, Vector3 } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { campusRoom } from '../src/interiors/campusRooms'
import { warmRoom } from '../src/interiors/roomKit'
import { move } from '../src/gameplay/geo'

let court
afterEach(() => {
  court?.dispose()
  vi.unstubAllGlobals()
})

function setup() {
  const fills = [], arcs = []
  const ctx = new Proxy({
    fillRect(...args) { fills.push(args) },
    arc(x, z, r) { if (r >= 5 && r < 7) arcs.push([x, z]) },
  }, { get: (o, k) => o[k] || (() => ({ addColorStop() {} })) })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  court = campusRoom('001')
  return { fills, arcs }
}

test('Brown keeps the original entry, clears the removed bleachers and protects the folded divider and mats', () => {
  setup()
  expect(court.spawn).toMatchObject({ x: -2.9, z: 11.52 })
  const p = { ...court.spawn }
  for (const [x, z] of [[0, 11.52], [0, 0], [5.6, 0], [-10.6, 0], [-10.6, -7],
    [0, -7], [0, 0], [0, court.exit + .1]]) {
    move(p, x - p.x, z - p.z, court.blocked)
    expect(p.x).toBeCloseTo(x)
    expect(p.z).toBeCloseTo(z)
  }
  expect(court.blocked(10.8, 0)).toBe(true)
  expect(court.blocked(10.8, -12.5)).toBe(true)
  expect(court.blocked(9.3, -12.5)).toBe(false)
  expect(court.blocked(10.8, -7)).toBe(false)
  expect(court.blocked(10.8, 7)).toBe(false)
})

test('the renovated court has six backboards, a dark lattice, no doubled bleacher kit and a bounded mesh', () => {
  setup()
  let triangles = 0, meshes = 0, diagonals = 0, braces = 0, header = false
  const panes = [], centres = [], m = new Matrix4()
  court.scene.traverse(obj => {
    if (!obj.isMesh) return
    meshes++
    const n = obj.isInstancedMesh ? obj.count : 1
    triangles += n * (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) / 3
    if (!obj.isInstancedMesh) return
    for (let i = 0; i < n; i++) {
      obj.getMatrixAt(i, m)
      const [x, y, z] = m.elements.slice(12, 15)
      if (obj.name === 'box glass' && y > 3 && y < 3.7) panes.push([x, z])
      if (obj.name === 'box wood' && y < 2.5 && Math.abs(x) > 8)
        centres.push([x, y, z].join())
      if (obj.name === 'box matte' && y > 3 && Math.abs(m.elements[2]) > 1)
        diagonals++
      if (obj.name === 'box matte' && Math.abs(x) > 10 && y > 3.75 && y < 4 &&
          Math.abs(m.elements[8]) > .9) {
        expect(Math.abs(x) + Math.abs(m.elements[8]) / 2).toBeCloseTo(11.6)
        braces++
      }
      if (x > 11 && y > 4 && y < 5 && z > 6 && m.elements[10] > 8) header = true
    }
  })
  expect(panes).toHaveLength(6)
  for (const side of [-1, 1]) {
    expect(panes.some(([x, z]) => Math.abs(x) < .1 && side * z > 12)).toBe(true)
    for (const end of [-1, 1])
      expect(panes.some(([x, z]) => side * x > 9 && end * z > 5 && end * z < 9)).toBe(true)
  }
  expect(centres).toHaveLength(new Set(centres).size)
  expect(diagonals).toBeGreaterThan(200)
  expect(braces).toBe(8)
  expect(header).toBe(true)
  // Thirty-five round lamps and their housings take about 3,000 of these.
  expect(triangles).toBeLessThanOrEqual(11000)
  expect(meshes).toBeLessThanOrEqual(15)
  court.light(1, false)
  court.light(0, true)
})

test('the climbing wall follows the curved timber soffit below the lattice', () => {
  setup()
  court.scene.updateMatrixWorld()
  const soffit = court.scene.getObjectByName('box wood')
  let corners = 0, trimmed = 0
  court.scene.traverse(obj => {
    if (!obj.isMesh || obj.position.x < 11 || obj.position.z > -11) return
    const points = obj.geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const p = new Vector3().fromBufferAttribute(points, i).applyMatrix4(obj.matrixWorld)
      if (p.y < 3) continue
      expect(obj.geometry.attributes.uv.getY(i)).toBeLessThanOrEqual(1)
      const [hit] = new Raycaster(p, new Vector3(0, 1, 0)).intersectObject(soffit)
      expect(hit).toBeDefined()
      expect(hit.distance).toBeGreaterThan(.14)
      expect(hit.distance).toBeLessThan(.46)
      trimmed++
      if (Math.abs(p.z+13.94)<.001 || (Math.abs(p.z+10.9)<.001 && p.x>11.5)) corners++
    }
  })
  expect(corners).toBe(2)
  expect(trimmed).toBe(5)
})

test('the climbing face folds at the warm stripe and returns to the wall without touching the mats', ()=>{
  setup()
  court.scene.updateMatrixWorld()
  const shot=(y,z)=>new Raycaster(new Vector3(9.5,y,z),new Vector3(1,0,0))
    .intersectObject(court.scene,true)[0]
  const gray=shot(2.75,-13.54), yellow=shot(2.75,-12.46), orange=shot(2.75,-11.34)
  expect(gray.point.x-orange.point.x).toBeGreaterThan(.23)
  expect(gray.point.x).toBeGreaterThan(yellow.point.x+.04)
  expect(yellow.point.x).toBeGreaterThan(orange.point.x+.03)
  expect(orange.object.uuid).toBe(gray.object.uuid)
  expect(shot(4.61,-11.34).point.x).toBeLessThan(orange.point.x-.07)
  const hit = new Raycaster(new Vector3(11.47,2.75,-10.66),new Vector3(0,0,-1))
    .intersectObject(court.scene,true)[0]
  expect(hit.object.uuid).toBe(gray.object.uuid)
  expect(hit.point.z).toBeCloseTo(-10.9)
  const cap=new Raycaster(new Vector3(11.57,1.76,-10.66),new Vector3(0,0,-1))
    .intersectObject(court.scene,true)
  expect(cap[0].object.uuid).toBe(gray.object.uuid)
  for(const z of [-13.94,-13.28,-12.65,-11.96,-11.28]) {
    const hits=new Raycaster(new Vector3(9.5,1.376,z),new Vector3(1,0,0))
      .intersectObject(court.scene,true)
    const face=hits.find(h=>h.object===gray.object)
    expect(face.point.x-hits[0].point.x).toBeGreaterThan(.23)
    expect(face.point.x-hits[0].point.x).toBeLessThan(.53)
  }
})

test('the wall volumes have depth while a single painted hold map uploads and releases once',()=>{
  setup()
  court.scene.updateMatrixWorld()
  const body=court.scene.getObjectByName('Brown climbing wall')
  expect(body).toBeDefined()
  const map=body.material.map, uploaded=[], disposed=vi.fn()
  expect(map.image.width).toBeGreaterThanOrEqual(352)
  expect(map.image.height).toBeGreaterThanOrEqual(680)
  expect(map.image.width*map.image.height).toBeLessThanOrEqual(300000)
  const pieces=court.scene.getObjectByName('Brown climbing volumes')
  expect(pieces.geometry.attributes.position.count).toBeGreaterThanOrEqual(12)
  const here=new Vector3(), points=pieces.geometry.attributes.position
  let sum=0
  for(let i=0;i<points.count;i++){
    pieces.localToWorld(here.fromBufferAttribute(points,i))
    const probe=new Raycaster(new Vector3(),new Vector3(1,0,0),0,.29)
    function depth(point) {
      probe.ray.origin.copy(point)
      probe.ray.origin.x-=.03
      const [hit]=probe.intersectObject(body)
      expect(hit).toBeDefined()
      return hit.distance-.03
    }
    const relief=depth(here)
    if(i%3!==2) {
      expect(relief).toBeLessThanOrEqual(0)
      expect(relief).toBeGreaterThan(-.02)
    } else {
      expect(relief).toBeGreaterThan(.05)
      sum=Math.max(sum,relief)
    }
    if(i%3===0) {
      const next=pieces.localToWorld(new Vector3().fromBufferAttribute(points,i+1))
      expect(depth(next.lerp(here,.5))).toBeLessThanOrEqual(0)
    }
    expect(court.blocked(here.x,here.z)).toBe(true)
  }
  expect(sum).toBeGreaterThan(.09)
  map.addEventListener('dispose',disposed)
  const renderer={compileAsync(){},initTexture:t=>uploaded.push(t)}
  let stage=warmRoom(renderer,court.scene,court.cam,null)
  while(stage) stage=stage()
  expect(uploaded.filter(t=>t===map)).toHaveLength(1)
  court.dispose()
  court=undefined
  expect(disposed).toHaveBeenCalledTimes(1)
})

test('the maple remains visible through the keys with arcs around all six baskets', () => {
  const { fills, arcs } = setup()
  expect(fills.some(([, , w, d]) => w === 4.84 && Math.abs(d) === 5.81)).toBe(false)
  expect(arcs.filter(([x, z]) => x === 0 && Math.abs(z) > 12)).toHaveLength(2)
  expect(arcs.filter(([x, z]) => Math.abs(x) > 9 && Math.abs(z) === 7)).toHaveLength(4)
})

test('narrow maple courses span the full width of the court', () => {
  const { fills } = setup()
  const courses = fills.filter(([, , w, d]) => d > 2 && d < 3 && w > .05 && w <= .1)
  const x = new Set(courses.map(([x]) => x))
  expect(x.size).toBeGreaterThan(230)
  expect(Math.min(...x)).toBeCloseTo(-11.6)
  expect(Math.max(...x)).toBeGreaterThan(11.49)
})

test('Brown uses one small reflector lit by the ceiling with a dry fallback', () => {
  setup()
  const mirrors = court.scene.children.filter(mesh => mesh.isReflector)
  expect(mirrors).toHaveLength(1)
  const [mirror] = mirrors
  const target = mirror.getRenderTarget()
  expect([target.width,target.height]).toEqual([320,192])
  court.light(1, false)
  expect(mirror.visible).toBe(true)
  expect(mirror.material.fragmentShader).not.toContain('float side = exp(')
  const fallback = court.scene.children.find(mesh => mesh.geometry === mirror.geometry && mesh !== mirror)
  expect(fallback.visible).toBe(false)
  court.light(1, true)
  expect(fallback.visible).toBe(true)
  expect(fallback.material.color.r).toBeCloseTo(.62)
  court.light(0, true)
  expect(fallback.material.color.r).toBeCloseTo(.5)
  expect(mirror.visible).toBe(false)
  expect(mirror.material.uniforms.daylight.value).toBe(0)
})

test('the vault lights both sides of the court from repeated hanging rows', () => {
  setup()
  const lamps = court.scene.children.flatMap(group => group.children).filter(o => o.material?.name === 'light')
  expect(lamps).toHaveLength(1)
  const lamp = lamps[0], matrix = new Matrix4()
  const across = new Set(), rows = new Set()
  for (let i = 0; i < lamp.count; i++) {
    lamp.getMatrixAt(i, matrix)
    const [x, y, z] = matrix.elements.slice(12, 15)
    expect(y).toBeGreaterThan(4.5)
    expect(y).toBeLessThan(9)
    across.add(x)
    rows.add(z)
  }
  expect(across.size).toBeGreaterThanOrEqual(5)
  expect(rows.size).toBeGreaterThanOrEqual(6)
  expect(lamp.count).toBe(across.size * rows.size)
})

test('the suspended lamps light the underside of the vault across the court', () => {
  setup()
  const { roomField, roomMin, fieldScale } = court.scene.children.find(m => m.isReflector).material.uniforms
  const { data, width, height, depth } = roomField.value.image
  const sample = (x, y, z) => {
    const point = new Vector3(x, y, z).sub(roomMin.value).multiply(fieldScale.value)
    const index = (Math.floor(point.z * depth) * height + Math.floor(point.y * height))
      * width + Math.floor(point.x * width)
    return data[index * 4 + 1]
  }
  for (const x of [-9.28, 9.28]) {
    expect(sample(x, 8.96, 0)).toBeGreaterThan(100)
    expect(sample(x, 1, 0)).toBe(0)
  }
})

test('round bell lamps hang below grey housings, with no unseen roof-facing cap',()=>{
  setup()
  const meshes=court.scene.children.flatMap(group=>group.children)
  const lamp=meshes.find(o=>o.material?.name==='light')
  const { position, normal }=lamp.geometry.attributes
  // The white shape read as an irregular polygon with six sides.
  const bearings=new Set()
  let down=0, up=0
  for(const i of lamp.geometry.index.array){
    const ny=normal.getY(i)
    if(ny<-.99) down++
    else if(ny>.99) up++
    const x=position.getX(i), z=position.getZ(i)
    if(Math.hypot(x,z)>.2) bearings.add(Math.round(Math.atan2(x,z)*100))
  }
  // -pi and pi are the same point on the seam.
  expect(bearings.size).toBeGreaterThanOrEqual(12)
  expect(down).toBeGreaterThanOrEqual(36)
  expect(up).toBe(0)
  const housing=court.scene.getObjectByName('lamp housing matte')
  expect(housing.count).toBe(lamp.count)
  lamp.geometry.computeBoundingBox()
  housing.geometry.computeBoundingBox()
  const shade=new Matrix4(), cap=new Matrix4()
  for(let i=0;i<lamp.count;i++){
    lamp.getMatrixAt(i,shade)
    housing.getMatrixAt(i,cap)
    const [x,y,z]=shade.elements.slice(12,15), [u,v,w]=cap.elements.slice(12,15)
    expect([u,w]).toEqual([x,z])
    // The ballast at the top of the housing is seated on the shade.
    expect(v+housing.geometry.boundingBox.max.y-.12).toBeCloseTo(y+lamp.geometry.boundingBox.max.y,2)
    // A metal rim shows around the lens from the floor.
    const rim=v+housing.geometry.boundingBox.min.y
    expect(rim).toBeLessThan(y+lamp.geometry.boundingBox.min.y)
    expect(rim).toBeGreaterThan(y+lamp.geometry.boundingBox.min.y-.01)
  }
  expect(housing.geometry.boundingBox.max.x).toBeGreaterThan(lamp.geometry.boundingBox.max.x)
  expect(housing.material.name).not.toBe('light')
})
