import * as T from 'three'
import { expect, test, vi } from 'vitest'
import { roomSoup } from '../src/engine/ultra/roomSoup'

const named = (material, name) => Object.assign(material, { name })
const corners = (soup, from, n) =>
  Array.from({ length: n }, (_, i) => Array.from(soup.positions.slice((from + i) * 3, (from + i) * 3 + 3)))
const rgb = (array, vertex) => Array.from(array.slice(vertex * 3, vertex * 3 + 3))

test('flattens instances into world space with their tints', () => {
  const scene = new T.Scene()
  const boxes = new T.InstancedMesh(new T.BoxGeometry(), named(new T.MeshPhongMaterial(), 'matte'), 2)
  boxes.setMatrixAt(0, new T.Matrix4().makeTranslation(2, 0, 0))
  boxes.setMatrixAt(1, new T.Matrix4().makeScale(2, 1, 1).setPosition(-3, 0, 0))
  boxes.setColorAt(0, new T.Color().setRGB(1, 0, 0))
  boxes.setColorAt(1, new T.Color().setRGB(0, 0.5, 0))
  scene.add(boxes)

  const soup = roomSoup(scene)

  expect(soup.count).toBe(2 * 12 * 3)
  const xs = corners(soup, 0, soup.count).map((c) => c[0])
  expect(Math.min(...xs)).toBeCloseTo(-4)
  expect(Math.max(...xs)).toBeCloseTo(2.5)
  // A surface never reflects more than fresh paint, so pure red is capped.
  expect(rgb(soup.albedo, 0)[0]).toBeCloseTo(0.85)
  expect(rgb(soup.albedo, 0)[1]).toBe(0)
  expect(rgb(soup.albedo, 36)).toEqual([0, 0.5, 0])
  expect(rgb(soup.emissive, 0)).toEqual([0, 0, 0])
  expect(soup.kind[0]).toBe(0)
})

test('lamps and skylights emit, glass and hidden meshes are left out', () => {
  const scene = new T.Scene()
  const glass = new T.Mesh(new T.BoxGeometry(), new T.MeshPhongMaterial({ transparent: true, opacity: 0.135 }))
  const lamp = new T.Mesh(new T.PlaneGeometry(), named(new T.MeshBasicMaterial({ color: 0xffffff }), 'light'))
  const hidden = new T.Group()
  hidden.visible = false
  hidden.add(new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial()))
  scene.add(glass, lamp, hidden)

  const soup = roomSoup(scene)

  expect(soup.count).toBe(6)
  expect(rgb(soup.albedo, 0)).toEqual([0, 0, 0])
  expect(rgb(soup.emissive, 0)).toEqual([1, 1, 1])
  // 1 marks a lamp and 2 an opening to the sky, which goes dark at night.
  expect(soup.kind[0]).toBe(1)
})

test('multiplies vertex colors, map colour and normals follow a squashed mesh', () => {
  const geometry = new T.BoxGeometry()
  const colors = new Float32Array(geometry.attributes.position.count * 3).fill(0.5)
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  const map = new T.Texture()
  const mesh = new T.Mesh(geometry, new T.MeshPhongMaterial({ vertexColors: true, map }))
  mesh.scale.set(4, 1, 1)
  mesh.rotation.y = Math.PI / 2
  const scene = new T.Scene()
  scene.add(mesh)

  const soup = roomSoup(scene, { mapColor: () => [0.4, 0.2, 0.2] })

  expect(rgb(soup.albedo, 0)[0]).toBeCloseTo(0.2)
  expect(rgb(soup.albedo, 0)[1]).toBeCloseTo(0.1)
  // The +x face of the box now points along -z.
  expect(rgb(soup.normals, 0)[0]).toBeCloseTo(0)
  expect(rgb(soup.normals, 0)[2]).toBeCloseTo(-1)
})

test('cove slats stay painted wood and are marked as washed by a hidden strip', () => {
  const scene = new T.Scene()
  scene.add(new T.Mesh(new T.PlaneGeometry(), named(new T.MeshBasicMaterial({ color: 0x808080 }), 'cove')))

  const soup = roomSoup(scene)

  expect(soup.kind[0]).toBe(3)
  expect(rgb(soup.albedo, 0)[0]).toBeGreaterThan(0.1)
  expect(rgb(soup.emissive, 0)).toEqual([0, 0, 0])
})

test('a cool glowing slat is a skylight, a warm one a lamp', () => {
  const scene = new T.Scene()
  const slats = new T.InstancedMesh(new T.PlaneGeometry(), named(new T.MeshBasicMaterial(), 'light'), 2)
  slats.setColorAt(0, new T.Color('#f4f6f9'))
  slats.setColorAt(1, new T.Color('#fff7da'))
  scene.add(slats)

  const soup = roomSoup(scene)

  expect(soup.kind[0]).toBe(2)
  expect(soup.kind[6]).toBe(1)
})

test('a painted map counts by its mean colour, not by one spot of it', () => {
  const pixels = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 255])
  let wide = 0
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = { getContext: () => ({ drawImage() {}, getImageData: () => ((wide = canvas.width), { data: pixels }) }) }
      return canvas
    },
  })
  const map = new T.Texture({ width: 512, height: 256 })
  const scene = new T.Scene()
  scene.add(new T.Mesh(new T.PlaneGeometry(), new T.MeshLambertMaterial({ map })))

  const soup = roomSoup(scene)
  vi.unstubAllGlobals()

  expect(wide).toBeGreaterThan(1)
  expect(rgb(soup.albedo, 0)[0]).toBeCloseTo(0.5)
})

test('furniture is baked in the deeper cherry it is shown in, and several roots can be given', () => {
  const table = new T.Mesh(new T.PlaneGeometry(), named(new T.MeshPhongMaterial({ color: 0xffffff }), 'wood'))
  const wall = new T.Mesh(new T.PlaneGeometry(), new T.MeshPhongMaterial({ color: 0xffffff }))

  const soup = roomSoup([table, wall])

  expect(soup.count).toBe(12)
  expect(rgb(soup.albedo, 0)[0]).toBeCloseTo(0.76)
  expect(rgb(soup.albedo, 6)[0]).toBeCloseTo(0.85)
})
