import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ShaderLib, RedFormat } from 'three'
import { stubRoomCanvas } from './roomCanvas'
import { roomKit } from '../src/interiors/roomKit'
import { armchair } from '../src/world/bechtel/bechtelChair'
import { coffeeTable } from '../src/world/bechtel/bechtelFixtures'
import { market, menu } from '../src/world/hameetman/market'
import { orderDesk, serviceLine } from '../src/world/hameetman/storeLobby'
import { furnitureFeet } from '../src/interiors/furnitureShade'
import { shadeCounters } from '../src/world/hameetman/worktopShade'

let kit
beforeEach(() => { stubRoomCanvas(); kit = roomKit(51, { smallParts: true }) })
afterEach(() => { kit.dispose(); vi.unstubAllGlobals() })

describe('light under the Bechtel lounge furniture', () => {
  test.each([0, .62, -1.27])('bake beneath the ends of the splayed chair, yaw %f', yaw => {
    armchair(kit, -1.2, 3.7, .88, yaw)
    kit.finish()
    const context = document.createElement('canvas').getContext('2d')
    const places = vi.spyOn(context, 'translate')
    furnitureFeet(context, kit.assembly)
    // Neither the cushion nor the upper cross rails touch the carpet.
    expect(places).toHaveBeenCalledTimes(4)
    for (const [x, z] of places.mock.calls) {
      const u = (x + 1.2) * Math.cos(yaw) - (z - 3.7) * Math.sin(yaw)
      const v = (x + 1.2) * Math.sin(yaw) + (z - 3.7) * Math.cos(yaw)
      expect(Math.abs(u)).toBeCloseTo(.416, 2)
      expect(v).toBeCloseTo(v > 0 ? .365 : -.39, 2)
    }
    expect(kit.contacts).toHaveLength(1)
    expect(kit.seats).toHaveLength(1)
  })

  test('the two coffee table rails touch down and the stretcher stays clear', () => {
    coffeeTable(kit, 3, -2)
    kit.finish()
    const c = document.createElement('canvas').getContext('2d')
    const places = vi.spyOn(c, 'translate')
    furnitureFeet(c, kit.assembly)
    expect(places).toHaveBeenCalledTimes(2)
    const centers = places.mock.calls.map(([x, z]) => [Math.round(100*x), Math.round(100*z)])
    expect(centers).toEqual(expect.arrayContaining([[278,-200],[322,-200]]))
  })
})

test('the Red Door worktops receive static equipment shadows in the existing reflective batch', () => {
  market(kit)
  kit.finish()
  const model = kit.assembly, count = model.children.length
  const counter = model.children.find(o => o.name === 'box metal')
  const qty = counter.count
  shadeCounters(model)
  expect(model.children).toHaveLength(count)
  expect(counter.count).toBe(qty)
  expect(model.children.filter(o => o.material?.aoMap)).toHaveLength(1)
  const assigned = []
  counter.geometry.attributes.worktop.array.forEach((id, i) => {
    if (!id) return
    const m = counter.instanceMatrix.array, p = 16 * i
    assigned.push([id, m[p+12], m[p+13], m[p+14], m[p], m[p+10]].map(v => +v.toFixed(3)))
  })
  expect(assigned).toEqual([[1,2,1.025,1.2,.84,5.824],[2,3.7,.91,1.2,.84,5.824],[3,5.4,.91,1.2,.84,5.824]])
  const map = counter.material.aoMap
  expect(map.format).toBe(RedFormat)
  const { data, width, height } = map.image
  expect(data.byteLength).toBeLessThan(300000)
  expect(map.generateMipmaps).toBe(true)
  expect(counter.material.map).toBeNull()
  const at = (x, z) => {
    const lane = Math.round((x-2)/1.7)
    const u = Math.floor((lane + .5 + x - (2 + 1.7*lane))*width/3)
    const v = Math.floor((.5 + (z-1.2)/6)*height)
    return data[v*width+u]
  }
  expect(data[0]).toBe(255)
  expect(at(5.4,.38)).toBeLessThan(212)
  // Outer guard clamp at the edge of the opening. No empty shadow
  // along the glass between the two clamps.
  expect(at(1.685,.65)).toBeLessThan(154)
  expect(at(1.685,.23)).toBe(255)
  // Static pickup cups, syrup pumps and blender feet. The aisle between
  // sinks is unoccupied, as is the blank end of the pickup counter.
  for (const [x,z] of [[1.84,-1.53],[2.24,.45],[3.68,1.55],[3.68,3.64]]) {
    expect(at(x,z), 'counter at '+x+', '+z).toBeLessThan(168)
  }
  expect(at(3.92,1.55)).toBeGreaterThan(218)
  expect(at(2,3.64)).toBeGreaterThan(233)
  expect(at(3.7,3.64)).toBeLessThan(at(3.84,3.64))
  expect(at(3.84,3.64)).toBeLessThan(at(3.98,3.64))
  const shader = { ...ShaderLib.phong, uniforms: {} }
  counter.material.onBeforeCompile(shader)
  expect(shader.vertexShader).toContain('vAoMapUv')
  expect(shader.fragmentShader).toContain('roomWash')
  const done = vi.fn()
  map.addEventListener('dispose', done)
  kit.dispose()
  expect(done).toHaveBeenCalledOnce()
})

test('the card readers and oven rest on the actual countertop planes', () => {
  market(kit)
  kit.finish()
  const readers = [], ovens = []
  for (const o of kit.assembly.children) {
    if (!o.name.startsWith('box ')) continue
    const m = o.instanceMatrix.array
    for (let i = 0; i < m.length; i += 16) {
      if (Math.abs(m[i+14]+3.59)<.001 && Math.abs(m[i+5]-.08)<.001) readers.push(m[i+13]-.04)
      if (Math.abs(m[i+12]-5.4)<.001 && Math.abs(m[i+5]-.18)<.001) ovens.push(m[i+13]-.09)
    }
  }
  expect(readers).toHaveLength(2)
  for (const bottom of readers) expect(bottom).toBeCloseTo(orderDesk.top, 5)
  expect(ovens).toHaveLength(1)
  expect(ovens[0]).toBeCloseTo(.936, 5)
})

test('the register bases and both card readers cast short shadows on their own desk', () => {
  market(kit)
  serviceLine(kit, menu)
  kit.finish()
  const { assembly } = kit
  shadeCounters(assembly)
  const wood = assembly.children.find(o => o.name === 'box wood')
  const map = wood.material.aoMap
  expect(map).toBeTruthy()
  const {data, width, height} = map.image
  expect(data.byteLength).toBeLessThanOrEqual(49152)
  const sample = (x,z) => data[Math.floor((.5 + (x - orderDesk.x)/3)*height)*width +
    Math.floor((.5 + z - orderDesk.z)*width)]
  const slots = [...wood.geometry.attributes.worktop.array]
  expect(slots.filter(v => v !== 0)).toEqual([1])
  for (const x of [3.73,4.23]) {
    expect(sample(x,-3.36)).toBeLessThan(165)
    expect(sample(x,-3.59)).toBeLessThan(165)
  }
  expect(sample(3.98,-3.59)).toBeGreaterThan(235)
  expect(sample(3.98,-3.36)).toBeGreaterThan(235)
})

test('the south glass clips clear both jars and the takeaway stack', () => {
  market(kit)
  kit.finish()
  const metal = kit.assembly.children.find(o => o.name === 'box metal')
  const m = metal.instanceMatrix.array
  let checked = 0
  for (let i = 0; i < m.length; i += 16) {
    if (Math.abs(m[i+14] + 1.65) > .03 || m[i+13] < 1.05 || m[i+13] > 1.14) continue
    const w = (Math.abs(m[i]) + Math.abs(m[i+8])) / 2
    const d = (Math.abs(m[i+2]) + Math.abs(m[i+10])) / 2
    for (const [x, z, radius] of [[2.34,-1.554,.0725],[2.34,-1.392,.0725],[1.84,-1.53,.0645]]) {
      const dx = Math.max(0, Math.abs(m[i+12]-x)-w)
      const dz = Math.max(0, Math.abs(m[i+14]-z)-d)
      expect(Math.hypot(dx,dz)).toBeGreaterThan(radius + .002)
    }
    checked++
  }
  expect(checked).toBe(6)
})
