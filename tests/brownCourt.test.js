import { Matrix4, Raycaster, Vector3 } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { campusRoom } from '../src/campusRooms'
import { move } from '../src/geo'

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
  expect(triangles).toBeLessThanOrEqual(8750)
  expect(meshes).toBeLessThanOrEqual(15)
  court.light(1, false)
  court.light(0, true)
})

test('the climbing wall follows the curved timber soffit below the lattice', () => {
  setup()
  court.scene.updateMatrixWorld()
  const soffit = court.scene.getObjectByName('box wood')
  let corners = 0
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
      corners++
    }
  })
  expect(corners).toBe(2)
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

test('bell shades keep the silhouette and the lit underside without the unseen roof-facing cap',()=>{
  setup()
  const lamp=court.scene.children.flatMap(group=>group.children).find(o=>o.material?.name==='light')
  let down=0, up=0, wall=0
  for(const i of lamp.geometry.index.array){
    const ny=lamp.geometry.attributes.normal.getY(i)
    if(ny<-.99) down++
    else if(ny>.99) up++
    else wall++
  }
  expect(down).toBe(18)
  expect(up).toBe(0)
  expect(wall).toBe(36)
})
