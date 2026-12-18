import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { hallView } from '../src/hallView'
import { photographicLight } from '../src/light'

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
      expect(eye.position.y).toBeCloseTo(36.7)
      expect(eye.position.z).toBeCloseTo(87.18)
      throw new Error('interrupted')
    },
  }
  expect(() => outlook.through(cam, 'maximum')(renderer)).toThrow('interrupted')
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
