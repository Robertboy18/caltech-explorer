import * as T from 'three'
import { expect, test } from 'vitest'
import { upgradeRoom } from '../src/engine/ultra/materials'
import { finishRoomMaterial } from '../src/materials/roomFinish'

const named = (material, name) => Object.assign(material, { name })
const box = (material) => new T.Mesh(new T.BoxGeometry(), material)

function room() {
  const wood = named(new T.MeshPhongMaterial({ color: 0xffffff }), 'wood')
  const table = box(wood)
  const floor = new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial())
  floor.rotation.x = -Math.PI / 2
  const sign = box(new T.MeshBasicMaterial())
  const lamps = new T.InstancedMesh(new T.PlaneGeometry(), named(new T.MeshBasicMaterial(), 'light'), 1)
  lamps.setColorAt(0, new T.Color(0.5, 0.6, 0.7))
  return { wood, table, floor, sign, lamps }
}

const snapshot = ({ table, floor, lamps }) => ({
  table: table.material, floor: floor.material, lamps: lamps.material,
  cast: table.castShadow, tint: Array.from(lamps.instanceColor.array),
})

test('the upgrade can be taken off again, leaving the room as it was', () => {
  const made = room()
  const before = snapshot(made)
  const dressing = upgradeRoom([made.table, made.floor, made.sign, made.lamps], {})

  dressing.on()
  dressing.glow(1)
  expect(made.table.material).not.toBe(before.table)
  expect(made.floor.material.isMeshLambertMaterial).toBe(true)
  expect(made.sign.material.isMeshBasicMaterial).toBe(true)
  expect(made.table.castShadow).toBe(true)

  dressing.off()
  expect(snapshot(made)).toEqual(before)
})

test('materials that other things share are copied, never edited', () => {
  const { wood, table } = room()
  const compile = wood.onBeforeCompile
  const dressing = upgradeRoom([table], {})

  dressing.on()

  expect(wood.onBeforeCompile).toBe(compile)
  expect(wood.color.getHex()).toBe(0xffffff)
  expect(table.material.color.r).toBeLessThan(1)
})

test('only the roots it is given are changed, so visitors keep their own look', () => {
  const { table } = room()
  const beaver = box(new T.MeshLambertMaterial())
  const fur = beaver.material
  const scene = new T.Scene()
  scene.add(table, beaver)

  upgradeRoom([table], {}).on()

  expect(beaver.material).toBe(fur)
  expect(beaver.castShadow).toBe(false)
})

test('the room finish keeps its grain and swaps its stand-in light for the baked one', () => {
  const plain = named(new T.MeshPhongMaterial(), 'matte')
  finishRoomMaterial(plain, 'box', { roomField: { value: null } })
  const mesh = box(plain)
  upgradeRoom([mesh], {}).on()
  const shader = {
    uniforms: {}, vertexShader: T.ShaderLib.phong.vertexShader, fragmentShader: T.ShaderLib.phong.fragmentShader,
  }

  mesh.material.onBeforeCompile(shader)

  expect(mesh.material.defines.ROOM_PLANAR).toBe(1)
  expect(shader.fragmentShader).not.toContain('outgoingLight*=roomWash')
  expect(shader.fragmentShader).toContain('outgoingLight -= reflectedLight.indirectDiffuse')
  expect(shader.fragmentShader).toContain('ultraIrradiance(ultraPoint, ultraFace)')
})
