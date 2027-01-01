import { test, expect } from 'vitest'
import * as T from 'three'
import { roomKit } from '../src/interiors/roomKit'
import { chair } from '../src/interiors/roomFurniture'

test.each([0, 1.22, -Math.PI])('both rear legs connect the pad and the upholstered back at yaw %s', yaw => {
  const plain = () => new T.MeshBasicMaterial()
  const k = roomKit(16, { finishes: { matte: plain, upholstery: plain } })
  try {
    chair(k, 1.24, -.72, yaw, '#be3027')
    k.finish()
    const legs = k.scene.getObjectByName('box matte')
    const cushions = k.scene.getObjectByName('rounded upholstery')
    const matrix = (mesh, i) => {
      const value = new T.Matrix4()
      mesh.getMatrixAt(i, value)
      return value
    }
    expect(legs.count).toBe(4)
    const back = matrix(cushions, 1).invert()
    const pad = matrix(cushions, 0).invert()
    let uprights = 0
    for (let i = 0; i < legs.count; i++) {
      const leg = matrix(legs, i)
      const at = y => new T.Vector3(0, y, 0).applyMatrix4(leg)
      expect(Math.abs(at(-.5).y)).toBeLessThan(.002)
      const seat = at(0).setY(.44).applyMatrix4(pad)
      expect(Math.max(Math.abs(seat.x), Math.abs(seat.z))).toBeLessThan(.46)
      if (seat.z > 0) {
        expect(Math.abs(at(.5).applyMatrix4(pad).y)).toBeLessThan(.4)
        continue
      }
      const tip = at(.5).applyMatrix4(back)
      expect(Math.max(Math.abs(tip.x), Math.abs(tip.y), Math.abs(tip.z))).toBeLessThan(.46)
      uprights++
    }
    expect(uprights).toBe(2)
    expect(k.seats).toEqual([{ x: 1.24, z: -.72, y: 1.19, yaw: Math.PI - yaw }])
    expect(k.blocked(1.24, -.72, .96)).toBe(true)
    expect(k.blocked(1.24, -.72, .98)).toBe(false)
  } finally {
    k.dispose()
  }
})
