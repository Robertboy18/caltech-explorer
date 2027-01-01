import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { roofAt } from '../src/gameplay/geo'
import { hallView, diningView } from '../src/interiors/hallView'
import { photographicLight } from '../src/engine/light'

test('the ninth-floor camera can see through the tower while sunlight still hits it', () => {
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(),
    tower = new T.Mesh()
  tower.name = 'Caltech Hall exterior'
  sun.castShadow = true
  scene.add(tower, sun)
  const cull = vi.fn()
  const outlook = hallView(scene, 2.2, cull)
  const cam = new T.PerspectiveCamera(68, 1, 0.035, 60)
  cam.position.set(1.47, 1.66, -4.82)
  const shadows = sun.shadow.camera.layers
  const renderer = {
    shadowMap: { enabled: true, needsUpdate: true },
    render: (world, eye) => {
      expect(world).toBe(scene)
      expect(tower.visible).toBe(true)
      expect(tower.layers.test(eye.layers)).toBe(false)
      expect(tower.layers.test(shadows)).toBe(true)
      expect(eye.position.x).toBeCloseTo(-76.03)
      // Terrace + exterior sill - the 85 cm interior sill + eye level.
      expect(eye.position.y).toBeCloseTo(2.2 + 37 - 0.85 + 1.66)
      expect(eye.position.z).toBeCloseTo(87.18)
      throw new Error('interrupted')
    },
  }
  const background = outlook.through(cam, 'maximum')
  expect(background.position.x).toBeCloseTo(-76.03)
  expect(() => background(renderer)).toThrow('interrupted')
  expect(tower.layers.mask).toBe(1)
  expect(shadows.mask).toBe(1)
  expect(cull).toHaveBeenCalledWith(expect.anything(), false, expect.anything(), true, true)
  cam.position.set(0, 1.69, 0)
  cam.rotation.x = Math.PI / 2
  expect(outlook.through(cam, 'high')).toBeUndefined()
})

test('the direct Low pass draws the room over the campus, restoring render state', () => {
  const room = new T.Scene()
  const bg = (room.background = new T.Color('white'))
  const sequence = []
  const renderer = {
    autoClear: true,
    capabilities: { maxSamples: 4 },
    clearDepth() {
      sequence.push('depth')
    },
    render(scene) {
      expect(scene).toBe(room)
      expect(scene.background).toBeNull()
      sequence.push('room')
    },
  }
  photographicLight(renderer)(room, {}, true, () => sequence.push('campus'))
  expect(sequence).toEqual(['campus', 'depth', 'room'])
  expect(room.background).toBe(bg)
  expect(renderer.autoClear).toBe(true)
})

test('Browne windows turn a southward interior axis into the matching campus camera', () => {
  const scene = new T.Scene()
  const exterior = new T.Mesh()
  exterior.name = 'Browne exterior'
  scene.add(exterior)
  const ranges = []
  const cull = vi.fn((position, compact, eye) => ranges.push([compact, eye.far]))
  const window = diningView(scene, cull)
  const cam = new T.PerspectiveCamera(68, 1.62, 0.035, 60)
  cam.position.set(-2.55, 1.66, 3.6)
  cam.rotation.y = Math.PI
  const renderer = {
    shadowMap: { enabled: false },
    render(world, eye) {
      expect(world).toBe(scene)
      expect(exterior.layers.test(eye.layers)).toBe(false)
      expect(eye.far).toBe(34000)
      expect(eye.position.x).toBeCloseTo(161.06)
      expect(eye.position.z).toBeCloseTo(7.55)
      expect(eye.getWorldDirection(new T.Vector3()).x).toBeCloseTo(-1)
    },
  }
  window.through(cam, 'high')(renderer)
  window.through(cam, 'maximum')(renderer)
  expect(ranges).toEqual([
    [true, 184],
    [false, 34000],
  ])
  expect(exterior.layers.mask).toBe(1)
  cam.position.set(0, 1.66, -14)
  cam.rotation.y = 0
  expect(window.through(cam, 'high')).toBeUndefined()
})

test('survey levels separate the Caltech Hall roof, east pier and pool rotunda',()=>{
  const tower={code:'032',base:2.1,poolBase:1.32}
  expect(roofAt(tower,-92,92)).toBeCloseTo(46.3)
  expect(roofAt(tower,-62.6,96.275)).toBeCloseTo(46.3)
  expect(roofAt(tower,-77,92)).toBeCloseTo(45.05)
  expect(roofAt(tower,-77,85)).toBeCloseTo(41.4)
  expect(roofAt(tower,-53,92)).toBeCloseTo(6.99)
})
