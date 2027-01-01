import { expect, test, vi } from 'vitest'
import { move } from '../src/gameplay/geo'
import { shot } from '../src/rules/hoops'
import { court, gymPlan } from '../src/world/braun/braunCourt'
import { gym } from '../src/world/braun/braunGym'

test('Braun markings and the practice basket share one NCAA floor plan', () => {
  expect(court.length).toBeCloseTo(28.6512)
  expect(court.width).toBeCloseTo(15.24)
  expect(court.laneWidth).toBeCloseTo(3.6576)
  expect(court.freeThrow - court.baseline).toBeCloseTo(5.7912)
  expect(court.baseline).toBeCloseTo(-1.6002)
  expect(2 * court.center).toBeCloseTo(25.4508)
  expect(court.sideX).toBeGreaterThan(court.width / 2)
  expect(court.rims).toHaveLength(6)
  const [x, y, z] = shot(0.76, 1)
  expect(court.rims[0].x).toBe(x)
  expect(court.rims[0].z).toBeCloseTo(z, 2)
  expect(Math.abs(y - court.rimHeight)).toBeLessThan(0.01)
})

test('entry reaches midcourt, both sidelines and the orange exit pairs', () => {
  const { spawn, blocked, exitGap, play } = gymPlan()
  expect(blocked(spawn.x, spawn.z)).toBe(false)
  expect(exitGap(spawn)).toBeGreaterThan(1.25)
  const p = { ...spawn }
  move(p, Math.sin(spawn.yaw) * 17, -Math.cos(spawn.yaw) * 17, blocked)
  expect(play(p)).toBe(true)
  for (const side of [-1, 1]) {
    const door = { x: 13.9, z: court.center + 14.735 * side }
    expect(blocked(door.x, door.z)).toBe(false)
    expect(exitGap(door)).toBeLessThan(0.56)
    expect(exitGap({ ...door, z: door.z + 1.07 })).toBeGreaterThan(1.25)
  }
  expect(blocked(court.rack.x, court.rack.z)).toBe(true)
  expect(blocked(court.rack.x + 0.82, court.rack.z)).toBe(false)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const pos = { x: 0, z: court.center }
      move(pos, s * court.doorX, t * court.halfDepth, blocked)
      expect(pos.x).toBeCloseTo(s * court.doorX, 1)
      expect(exitGap(pos)).toBeLessThan(0.61)
      expect(play(pos)).toBe(false)
    }
    const q = { x: 0, z: court.center }
    move(q, s * 23, 0, blocked)
    expect(Math.abs(q.x)).toBeGreaterThan(9.5)
    expect(Math.abs(q.x)).toBeLessThan(court.halfWidth - 0.5)
    expect(blocked(q.x, q.z)).toBe(false)
    expect(play(q)).toBe(false)
    move(q, 0, -20, blocked)
    expect(q.z).toBeLessThan(0)
  }
})

test('tiered bleachers provide a court view and preserve the clear standing spot', () => {
  const { seating, blocked } = gymPlan()
  const p = { x: court.front - 0.43, z: court.center }
  expect(blocked(p.x, p.z)).toBe(false)
  expect(blocked(court.front + 0.08, p.z)).toBe(true)
  const [title, sit] = seating.action(p)
  expect(title).toBe('Sit down')
  sit()
  expect(seating.seat.yaw).toBeCloseTo(-Math.PI / 2, 1)
  expect(seating.seat.y).toBeGreaterThan(1.14)
  expect(seating.seat.y).toBeLessThan(1.4)
  seating.action(p)[1]()
  expect(seating.seat).toBeUndefined()
  expect(blocked(p.x, p.z)).toBe(false)
})

function mockCanvas() {
  const context = new Proxy(
    {},
    {
      get(target, key) {
        return target[key] || (() => ({ addColorStop() {} }))
      },
    },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
}

test('Braun batches its fixtures and releases its shared floor, lights and seats', () => {
  mockCanvas()
  try {
    const room = gym()
    const owned = new Set()
    let count = 0,
      meshes = 0
    room.scene.traverse((obj) => {
      if (!obj.isMesh) return
      meshes++
      owned.add(obj.geometry)
      if (obj.material.map) owned.add(obj.material.map)
      if (obj.isInstancedMesh) count += obj.count
    })
    expect(meshes).toBeLessThan(70)
    expect(count).toBeGreaterThan(200)
    expect(room.scene.getObjectByName('Braun · hardwood').visible).toBe(true)
    room.prepare('low')
    expect(room.scene.getObjectByName('Braun · hardwood').visible).toBe(false)
    room.prepare('high')
    expect(room.scene.getObjectByName('Braun · hardwood').visible).toBe(true)
    const net = room.scene.getObjectByName('Braun · practice net')
    const clocks = room.scene.getObjectByName('Braun · practice clocks')
    const rims = room.scene.getObjectByName('Braun · six rims')
    expect(rims.geometry.index.count * rims.count / 3).toBeLessThan(2300)
    expect(clocks.count).toBe(2)
    const clock = clocks.material.map
    const dark = clock.version
    room.ball.position.set(...shot(0.76, 1.1))
    room.prepare('high', 0, 0, true)
    expect(clock.version).toBe(dark + 1)
    room.prepare('high', 0, 0, true)
    expect(clock.version).toBe(dark + 1)
    expect(net.scale.y).toBeGreaterThan(1.02)
    expect(net.position.y).toBeCloseTo(court.rimHeight)
    room.prepare('high')
    expect(clock.version).toBe(dark + 2)
    expect(net.scale.y).toBe(1)
    const released = []
    for (const resource of owned)
      resource.addEventListener('dispose', () => released.push(resource))
    room.dispose()
    expect(released.length).toBe(owned.size)
    expect(new Set(released)).toEqual(owned)
  } finally {
    vi.unstubAllGlobals()
  }
})

test.each(['high', 'low'])(
  'warm each Braun canvas once and restore the render target on %s',
  (level) => {
    mockCanvas()
    try {
      const room = gym(),
        target = {}
      const renderer = {
        domElement: { dataset: { quality: level } },
        getRenderTarget: () => target,
        setRenderTarget: vi.fn(),
        compile: vi.fn(),
        compileAsync: vi.fn(),
        initTexture: vi.fn(),
      }
      let step = room.warm(renderer)
      expect(renderer.compile).not.toHaveBeenCalled()
      let budget = 100
      while (step && --budget) step = step()
      expect(budget).toBeGreaterThan(0)
      if (level === 'high') {
        expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(target)
        expect(renderer.compile).toHaveBeenCalledOnce()
      } else expect(renderer.setRenderTarget).not.toHaveBeenCalled()
      expect(renderer.compileAsync).toHaveBeenCalledOnce()
      const maps = renderer.initTexture.mock.calls.map(([t]) => t)
      expect(maps.length).toBeGreaterThan(12)
      expect(new Set(maps).size).toBe(maps.length)
      expect(maps.every((t) => t.isCanvasTexture)).toBe(true)
      room.dispose()
    } finally {
      vi.unstubAllGlobals()
    }
  },
)

test('restore the campus target if mirror compilation fails', () => {
  mockCanvas()
  try {
    const room = gym()
    const target = {}
    const renderer = {
      domElement: { dataset: { quality: 'high' } },
      getRenderTarget: () => target,
      setRenderTarget: vi.fn(),
      compile() {
        throw Error('lost')
      },
    }
    expect(room.warm(renderer)).toThrow('lost')
    expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(target)
    room.dispose()
  } finally {
    vi.unstubAllGlobals()
  }
})
