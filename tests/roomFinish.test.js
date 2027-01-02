import { expect, test, vi } from 'vitest'
import { ShaderLib } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { counterProbe, polishedFloor, roomKit } from '../src/interiors/roomKit'
import { campusRoom } from '../src/interiors/campusRooms'
import { uvFinish } from '../src/materials/finishMaps'
import { grain } from '../src/materials/grain'

function compile(material, type = 'phong') {
  const { vertexShader, fragmentShader } = ShaderLib[type]
  const shader = { uniforms: {}, vertexShader, fragmentShader }
  material.onBeforeCompile(shader)
  return shader
}

test('instanced finishes reuse exterior maps, isolate reflective metals and free only the room field', () => {
  const kit = roomKit(42)
  for (const finish of ['matte', 'leather', 'upholstery', 'metal', 'light']) {
    kit.box(0, 2, 0, 1, 1, 1, '#fff', finish)
  }
  const materials = kit.finish()
  const [wall, leather, cloth, steel, light] = materials
  const field = kit.field.roomField.value
  const release = vi.fn(),
    shared = vi.fn()
  field.addEventListener('dispose', release)
  wall.bumpMap.addEventListener('dispose', shared)
  const probe = counterProbe(kit.scene, materials)
  try {
    expect(wall.bumpMap).toBe(uvFinish('plaster', 1).bumpMap)
    expect(leather.specularMap).toBe(uvFinish('panel', 1).specularMap)
    expect(cloth.bumpMap).toBe(uvFinish('cloth', 1).bumpMap)
    expect(kit.scene.userData.roomLight).toBe(true)
    expect(Number(wall.defines.ROOM_GRAIN)).toBeLessThan(.65)
    expect(Number(wall.defines.ROOM_GRAIN)).toBeGreaterThan(Number(steel.defines.ROOM_GRAIN))
    const shader = compile(wall)
    expect(shader.uniforms.roomGrain.value).toBe(grain())
    expect(shader.uniforms.roomField.value).toBe(field)
    expect(shader.vertexShader).toContain('vBumpMapUv = pores')
    expect(shader.fragmentShader).toContain('roomWash(finishPoint')
    expect(light.isMeshBasicMaterial).toBe(true)
    probe.prepare()
    expect(steel.envMap.isCubeTexture).toBe(true)
    for (const m of [wall, leather, cloth]) expect(m.envMap).toBeNull()
  } finally {
    probe.dispose()
    kit.dispose()
    wall.bumpMap.removeEventListener('dispose', shared)
  }
  expect(release).toHaveBeenCalledTimes(1)
  expect(shared).not.toHaveBeenCalled()
})

test('Chen shares a bounded light field across both floor paths and dims the oculus at night', () => {
  stubRoomCanvas()
  try {
    const room = campusRoom('018')
    try {
      const mirror = room.scene.children.find((m) => m.isReflector)
      const dry = room.scene.children.find((m) => m.geometry === mirror.geometry && !m.isReflector)
      const ceiling = room.scene.getObjectByName('drum skylight').material
      const { roomDay, roomField } = mirror.material.uniforms
      expect(compile(dry.material, 'basic').uniforms.roomField).toBe(roomField)
      const { data } = roomField.value.image
      expect(data.length).toBeLessThanOrEqual(112 * 48 * 112 * 4)
      const peaks = [0, 0, 0]
      for (let i = 0; i < data.length; i += 4)
        for (let j = 0; j < 3; j++) peaks[j] = Math.max(peaks[j], data[i + j])
      expect(peaks.every((v) => v > 175)).toBe(true)
      room.light(0, true)
      expect(roomDay.value).toBe(0)
      expect(ceiling.color.r).toBeLessThan(0.15)
      room.light(1, false)
      expect(roomDay.value).toBe(1)
      expect(ceiling.color.r).toBeCloseTo(1)
    } finally {
      room.dispose()
    }
  } finally {
    vi.unstubAllGlobals()
  }
})

test('equal fixtures at opposite ends of a room cast equal pools of light', () => {
  const kit = roomKit(7)
  for (const x of [-4, 4]) kit.drum(x, 2, 0, 1, 0.1, 1, '#fff', 'light')
  kit.finish()
  try {
    const { data, width } = kit.field.roomField.value.image
    let difference = 0
    for (let i = 0; i < data.length; i += 4) {
      const reflected = i + 4 * (width - 1 - 2 * ((i / 4) % width))
      difference = Math.max(difference, Math.abs(data[i + 1] - data[reflected + 1]))
    }
    expect(difference).toBeLessThanOrEqual(1)
  } finally {
    kit.dispose()
  }
})

// Thin ceiling lamps came out of the floor as stacks of stripes that crawled
// as the visitor walked: the blur skipped texels between its samples.
test('the floor blur leaves no gaps between its samples', () => {
  stubRoomCanvas()
  for (const roughness of [0.44, 1, 1.55, 2])
    for (const size of [[320, 192], [384, 240], [768, 448]]) {
      const floor = polishedFloor(roomKit(1), -1, -1, 2, 2, {
        roughness, reflectionSize: size, light: 'vec3 lit=base; float reflection=.1;',
      })
      const level = Number(floor.mirror.material.fragmentShader.match(/blurLevel = ([\d.]+)/)[1])
      // A sample read from level n is at least 2^n texels wide.
      expect(2 ** level).toBeGreaterThanOrEqual(0.003 * roughness * size[0] - 0.01)
      expect(2 ** level).toBeGreaterThanOrEqual(0.005 * roughness * size[1] - 0.01)
      const target = floor.mirror.getRenderTarget()
      expect(target.texture.generateMipmaps).toBe(true)
      expect(target.samples).toBe(4)
    }
})

test('the default grain is shared across shapes but owned by one room', () => {
  stubRoomCanvas()
  const rooms=[roomKit(22),roomKit(22)]
  try {
    const woods=rooms.map(k=>{
      for (const shape of ['box','rounded','drum'])
        k[shape](0,1,0,1,1,1,'#765432','wood')
      const surfaces=k.finish().filter(m=>m.name==='wood')
      expect(surfaces).toHaveLength(3)
      expect(surfaces[0].defines.ROOM_PLANAR).toBe(1)
      expect(surfaces[2].defines.ROOM_PLANAR).toBeUndefined()
      expect(new Set(surfaces.map(m=>m.map)).size).toBe(1)
      return surfaces[0].map
    })
    expect(woods[0]).not.toBe(woods[1])
    expect(woods[0].isCanvasTexture).toBe(true)
  } finally {
    rooms.forEach(k=>k.dispose())
    vi.unstubAllGlobals()
  }
})
