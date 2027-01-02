import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/interiors/roomKit'
import { coffeeTable, lounge, pantry } from '../src/world/bechtel/bechtelFixtures'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

// Record each part as it is drawn, still passing it on to the room batches.
function record(target, parts) {
  for (const shape of ['box', 'rounded', 'drum']) {
    const draw = target[shape]
    target[shape] = (...args) => {
      const [x, y, z, w, h, d, color, finish] = args
      parts.push({ shape, x, y, z, w, h, d, color, finish })
      draw(...args)
    }
  }
}

test('coffee table is a low walnut round on an open wood trestle', () => {
  const kit = roomKit(14), parts = []
  record(kit, parts)
  coffeeTable(kit, 1, 2)
  const tops = parts.filter(p => p.shape === 'drum')
  expect(tops).toHaveLength(1)
  expect(tops[0]).toMatchObject({ x: 1, z: 2, w: 0.82, d: 0.82, finish: 'wood' })
  expect(tops[0].y + tops[0].h / 2).toBeCloseTo(0.415)
  expect(parts.every(p => p.finish === 'wood')).toBe(true)
  expect(parts.filter(p => p.shape === 'box').length).toBeGreaterThanOrEqual(6)
  expect(kit.contacts).toHaveLength(1)
  expect(kit.blocked(1, 2)).toBe(true)
  expect(kit.blocked(1.66, 2)).toBe(false)
  kit.dispose()
})

test('suite lounge uses the wide coffee table', () => {
  const kit = roomKit(14), parts = []
  record(kit, parts)
  lounge(kit, 0, 0)
  expect(parts.filter(p => p.shape === 'drum')).toMatchObject([{ x: 0, z: 0.23, w: 0.82 }])
  expect(parts.some(p => p.finish === 'metal')).toBe(false)
  kit.dispose()
})

test('pantry keeps its footprint with open shelves above the counter', () => {
  const kit = roomKit(14), parts = []
  const f = kit.fixture(0, 0, 0)
  record(f, parts)
  pantry(f)
  for (const p of parts) {
    expect(Math.abs(p.x) + p.w / 2).toBeLessThanOrEqual(0.921)
    expect(p.z - p.d / 2).toBeGreaterThanOrEqual(-0.002)
    expect(p.z + p.d / 2).toBeLessThanOrEqual(0.726)
  }
  const shelves = parts.filter(p => p.y > 1.4 && p.w > 1.6 && p.d > 0.2 && p.h < 0.06)
  expect(shelves).toHaveLength(2)
  expect(parts.filter(p => p.shape === 'drum').length).toBeGreaterThanOrEqual(3)
  expect(kit.contacts).toEqual([[0, 0.342, 1.8, 0.684, 0.36, 0]])
  try {
    kit.finish()
    kit.assembly.traverse(mesh => {
      if (!mesh.isInstancedMesh) return
      expect(mesh.instanceMatrix.array.every(Number.isFinite)).toBe(true)
    })
  } finally {
    kit.dispose()
  }
})

test('the cross brace is let into the legs on both trestles',()=>{
  const kit=roomKit(14), parts=[]
  record(kit,parts)
  coffeeTable(kit,0,0)
  const rail=parts.find(p=>p.shape==='box' && p.w>.4)
  const legs=parts.filter(p=>p.h>.25)
  expect(legs).toHaveLength(4)
  // At brace height the tilt moves the centerline less than 6 mm.
  for(const s of [-1,1]) expect(legs.some(p=>
    Math.abs(p.x-rail.x-s*rail.w/2)<p.w/2 &&
    Math.abs(p.y-rail.y)<.024 && Math.abs(p.z-rail.z)<p.d/2-.006)).toBe(true)
  kit.dispose()
})

test('wood trim, chair and table top share the painted grain, retaining distinct shaders',()=>{
  const kit=roomKit(14)
  lounge(kit,0,0)
  const wood=kit.finish().filter(m=>m.name==='wood')
  expect(wood).toHaveLength(3)
  expect(wood.every(m=>m.map?.isCanvasTexture)).toBe(true)
  const maps=new Set(wood.map(m=>m.map))
  expect(maps.size).toBe(1)
  let released=0
  for (const map of maps) map.addEventListener('dispose',()=>released++)
  kit.dispose()
  expect(released).toBe(1)
})
