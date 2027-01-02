import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Scene, ShaderLib } from 'three'
import { libraryFloor } from '../src/world/fairchild/fairchildFloor'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

test.each([0, 1, 2, 3])(
  'level %i uses a single floor pass and only the lobby reflects the ceiling strips',
  (level) => {
    const scene = new Scene()
    const floor = libraryFloor({ scene, random: () => 0.5, contacts: [], seats: [] }, level, [])
    floor(1)
    expect(scene.children).toHaveLength(1)
    const [{ material, geometry }] = scene.children
    const shader = { ...ShaderLib.basic, uniforms: { ...ShaderLib.basic.uniforms } }
    try {
      material.onBeforeCompile(shader)
      expect(shader.fragmentShader.includes('cameraPosition.xz')).toBe(level === 1)
      expect(shader.fragmentShader.includes('floorPoint')).toBe(level === 1)
      expect(shader.vertexShader.includes('floorPoint')).toBe(level === 1)
      expect(Object.keys(shader.uniforms)).toEqual(Object.keys(ShaderLib.basic.uniforms))
      expect(material.map.image.width * material.map.image.height).toBeLessThan(900000)
    } finally {
      material.map.dispose()
      material.dispose()
      geometry.dispose()
    }
  },
)
