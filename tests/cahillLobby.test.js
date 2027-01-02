import { expect, test, vi } from 'vitest'
import * as T from 'three'
import { catalog, interior, nearby } from '../src/interiors/interiors'
import { move } from '../src/gameplay/geo'
import { cahillEntry as entry, glassAt, atCahillDoor, cahillLanding } from '../src/world/cahill/cahillPlan'
import { cahillWindows } from '../src/world/cahill/cahillLobby'
import { fieldPoint } from '../src/world/cahill/cahillDisplay'
import { gardenRail } from '../src/world/cahill/cahillGarden'
import data from '../public/data/campus.json'
import stars from '../public/data/stars.json'

function withCanvas(fn) {
  const ctx = new Proxy(
    { createRadialGradient: () => ({ addColorStop() {} }) },
    { get: (t, k) => t[k] ?? (() => {}) },
  )
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    return fn()
  } finally {
    vi.unstubAllGlobals()
  }
}

test('the steel return has sixteen open treads, a clear first landing and one shared grille', () =>
  withCanvas(() => {
    const r = interior({ code: '017', stars })
    const grate = r.model.getObjectByName('Cahill return grating')
    expect(grate?.count).toBe(16)
    expect(grate.geometry.index.count).toBe(6)
    expect(grate.material.alphaTest).toBeGreaterThan(0)
    expect(grate.material.side).toBe(T.DoubleSide)
    const transform = new T.Matrix4()
    const at = (i) => {
      grate.getMatrixAt(i, transform)
      return new T.Vector3().setFromMatrixPosition(transform)
    }
    const first = at(0)
    const last = at(15)
    expect(first.y).toBeCloseTo(2.306, 2)
    expect(last.y - first.y).toBeCloseTo(0.162 * 15)
    expect(last.z - first.z).toBeCloseTo(0.294 * 15)
    // Check the world-space clearance from both steel nosings. The
    // return flight has an oblique footprint.
    grate.updateWorldMatrix(true, false)
    for (const [point, i] of [
      [first, 0],
      [last, 15],
    ]) {
      const v = 0.294 * i + 0.143
      point.applyMatrix4(grate.matrixWorld)
      expect(point.x).toBeCloseTo(0.49 + Math.sin(0.245) * v)
      expect(point.z).toBeCloseTo(-12.77 + Math.cos(0.245) * v)
    }
    const release = vi.spyOn(grate.material.map, 'dispose')
    r.dispose()
    expect(release).toHaveBeenCalledOnce()
  }))

test('all four leaves offer the right room and a spot clear of the glass', () => {
  const rooms = catalog(data.buildings, [])
  const items = rooms.filter((r) => r.code === '017')
  expect(items).toHaveLength(1)
  expect(items[0].type).toBe('Astronomy lobby')
  for (const x of [-75.15, -74.18, -73.22, -72.25]) {
    const v = { x, z: glassAt(x) - 1.71 }
    expect(nearby(rooms, v)).toBe(items[0])
    expect(atCahillDoor(cahillLanding(entry.door - x))).toBe(true)
  }
  for (const [x, z] of [
    [-66, 230],
    [-77, 229],
    [-73.7, 226.41],
    [-73.7, 230.7],
    [-57.54, 235],
    [-79.18, 227.4],
  ])
    expect(nearby(rooms, { x, z })?.code).not.toBe('017')
})
test('cross the aisle, climb to the first landing and return without passing a cheek, rail or pier', () =>
  withCanvas(() => {
    const r = interior({ code: '017', stars })
    const p = { ...r.spawn }
    function walk(x, z) {
      move(p, x - p.x, z - p.z, r.blocked, true, r.maxStride)
      expect(p.x).toBeCloseTo(x, 4)
      expect(p.z).toBeCloseTo(z, 4)
    }
    try {
      expect(r.blocked(p.x, p.z)).toBe(false)
      for (const [x, z] of [
        [0.34, -8.23],
        [-2.24, -8.84],
        [1.86, -8.23],
        [3.32, -9.15],
        [2.69, -13.78],
        [-3.69, -3.8],
        [-6.8, -3.62],
        [-8.73, -3.92],
        [3.36, -5.63],
        [5.84, -0.68],
        [-14, -1.42],
      ])
        expect(r.blocked(x, z), x + '/' + z).toBe(true)
      walk(0, -7.29)
      walk(2.61, -7.29)
      let last = r.eyeHeight(p.x, p.z)
      for (let z = -7.32; z >= -13.56; z -= 0.046) {
        walk(2.61, z)
        const y = r.eyeHeight(p.x, p.z)
        expect(y).toBeGreaterThanOrEqual(last)
        expect(y - last).toBeLessThan(0.029)
        last = y
      }
      expect(last).toBeCloseTo(3.851, 3)
      // A single riser remains to the steel grate. Keep the walkable edge
      // on the finished landing and the viewpoint off the steps.
      expect(2.306 + 0.063 / 2 - (last - 1.68)).toBeCloseTo(0.167, 2)
      expect(r.viewpoint({ x: 2.6, z: -12.3 }, { yaw: 0, pitch: 0 })).toBeUndefined()
      expect(r.viewpoint(p, { yaw: 0, pitch: 0 })?.label).toMatch(/atrium/)
      move(p, -5, -4, r.blocked, true, r.maxStride)
      expect(p.x).toBeGreaterThan(2.05)
      expect(p.z).toBeGreaterThan(-13.66)
      walk(2.61, -7.29)
      walk(0, -7.29)
      walk(0, -2.824)
      for (const seat of r.seats) {
        walk(seat.x, -2.824)
        walk(seat.x, seat.z - 0.661)
        const a = r.seating.action(p)
        expect(a[0]).toBe('Sit down')
        a[1]()
        expect(r.seating.seat).toBe(seat)
        expect(r.eyeHeight(p.x, p.z) - seat.y).toBeGreaterThan(0.32)
        r.seating.action(p)[1]()
        expect(r.seating.seat).toBeUndefined()
        walk(seat.x, -2.824)
      }
      expect(r.seats.length).toBeGreaterThan(9)
      for (const x of [-1.41, -0.49, 0.49, 1.41]) {
        walk(x, -2.824)
        const z = entry.glass - glassAt(entry.door - x)
        walk(x, z - 0.105)
        expect(r.seating.action(p)).toBeUndefined()
        expect(r.exitTo(p)).toEqual(cahillLanding(x))
        expect(r.blocked(x, z + 0.08)).toBe(true)
        walk(x, -2.824)
      }
    } finally {
      r.dispose()
    }
  }))

test('the view through the glass matches both world axes and skips the rear when facing stairs', () => {
  const world = new T.Scene(),
    capture = vi.fn(),
    cull = vi.fn()
  const { through } = cahillWindows(world, cull, () => {})
  const camera = new T.PerspectiveCamera(68, 1.8, 0.033, 73)
  const renderer = { shadowMap: { needsUpdate: false }, render: capture }
  camera.position.set(0, 1.68, -1.47)
  expect(through(camera, true)).toBeUndefined()
  camera.rotation.y = Math.PI
  through(camera, true)(renderer)
  expect(capture.mock.lastCall[1].position.z).toBeCloseTo(entry.glass + 1.47)
  camera.position.set(-15, 1.22, -3.1)
  camera.rotation.y = Math.PI / 2
  through(camera, true)(renderer)
  const [seen, lens] = capture.mock.lastCall
  expect(seen).toBe(world)
  expect(lens.position.x).toBeCloseTo(entry.door + 15)
  expect(lens.position.y).toBeCloseTo(entry.floor + 0.041 + 1.22)
  expect(lens.getWorldDirection(new T.Vector3()).x).toBeCloseTo(1)
  expect(capture).toHaveBeenCalledTimes(2)
})

test('the projection is east-left, stays finite and releases its maps exactly once', () =>
  withCanvas(() => {
    const panel = fieldPoint(84, -3)
    expect(panel[0]).toBeCloseTo(0.5)
    expect(panel[1]).toBeCloseTo(0.5)
    expect(fieldPoint(94, 2)[0]).toBeLessThan(0.5)
    expect(fieldPoint(84, 2)[1]).toBeLessThan(0.5)
    expect(fieldPoint(264, 3)).toBeUndefined()
    const world = new T.Scene(),
      build = vi.fn(() => interior({ code: '017', stars }))
    const lobby = cahillWindows(world, vi.fn(), build)
    const room = lobby.enter()
    const mesh = room.scene.getObjectByName('Cahill panorama')
    const shader = { uniforms: {}, fragmentShader: '#include <map_fragment>' }
    mesh.material.onBeforeCompile(shader)
    const owned = [
      mesh.material.map,
      shader.uniforms.grainMap.value,
      room.model.getObjectByName('Cahill round star studies').material.map,
    ]
    const spy = vi.fn()
    for (const m of owned) m.addEventListener('dispose', spy)
    lobby.release()
    expect(world.getObjectById(mesh.id)).toBe(mesh)
    lobby.update({ x: -73, z: 228 }, 0.3, 3)
    const phase = shader.uniforms.cycle.value
    expect(phase).toBeGreaterThan(0)
    lobby.update({ x: -73, z: 228 }, 0.3)
    expect(shader.uniforms.cycle.value).toBe(phase)
    expect(lobby.enter()).toBe(room)
    expect(world.getObjectById(mesh.id)).toBeUndefined()
    lobby.release()
    lobby.update({ x: 385, z: -199 }, 0.42)
    lobby.evict()
    expect(spy).toHaveBeenCalledTimes(3)
    expect(build).toHaveBeenCalledOnce()
  }))
test('a world-space garden mesh can be culled like an instance batch', () =>
  withCanvas(() => {
    const scene = new T.Scene()
    gardenRail(scene, { cyl: vi.fn() }, () => entry.floor)
    const m = scene.getObjectByName('Cahill garden mesh')
    m.userData.range(new T.Vector3(-70, 1, 228), true)
    expect(m.visible).toBe(true)
    m.userData.range(new T.Vector3(-57, 1, 41), false, true)
    expect(m.visible).toBe(false)
    m.material.map.dispose()
    m.material.dispose()
    m.geometry.dispose()
  }))

test('indoor shader preparation stays detached and cancels on a jump or early entry', () => {
  const queue = []
  const mock = () => {
    const scene = new T.Scene(),
      model = new T.Group()
    scene.add(model)
    const last = vi.fn(),
      first = vi.fn(() => last)
    return {
      scene,
      model,
      windowLight: vi.fn(),
      warm: vi.fn(() => first),
      first,
      last,
      reset: vi.fn(),
      dispose: vi.fn(),
    }
  }
  const world = new T.Scene(),
    build = vi.fn(mock)
  const slot = cahillWindows(world, vi.fn(), build, (fn) => {
    queue.push(fn)
  })
  const close = { x: -68, z: 227 },
    far = { x: 281, z: -308 },
    gl = {}
  slot.update(close, 1, 606, gl)
  queue.shift()()
  const room = build.mock.results[0].value
  slot.update(close, 1, 606) // pass overhead
  expect(queue).toHaveLength(0)
  slot.update(close, 1, 606, gl)
  slot.update(close, 1, 606, gl)
  expect(queue).toHaveLength(1)
  queue.shift()()
  expect(room.warm).toHaveBeenCalledWith(gl)
  expect(room.model.parent).not.toBe(room.scene)
  const delayed = queue.shift()
  slot.update(far, 0.2, 906, gl)
  delayed()
  expect(room.first).not.toHaveBeenCalled()
  expect(room.dispose).toHaveBeenCalledOnce()
  expect(room.model.parent).toBe(room.scene)
  slot.update(close, 0.2, 906, gl)
  queue.shift()()
  slot.update(close, 0.2, 906, gl)
  const second = slot.enter()
  queue.shift()()
  expect(second.warm).not.toHaveBeenCalled()
  expect(second.model.parent).toBe(second.scene)
  slot.release()
  slot.update(close, 1, 907, gl)
  expect(queue).toHaveLength(0)
  slot.evict()
})

test('a short flight suspends a partially prepared lobby until the next approach', () => {
  const jobs = [],
    world = new T.Scene(),
    model = new T.Group()
  const finish = vi.fn(),
    compile = vi.fn(() => finish)
  const room = {
    model,
    scene: new T.Scene(),
    windowLight: vi.fn(),
    warm: vi.fn(() => compile),
    dispose: vi.fn(),
  }
  room.scene.add(model)
  const slot = cahillWindows(
    world,
    vi.fn(),
    () => room,
    (step) => {
      jobs.push(step)
    },
  )
  const near = { x: -70, z: 228 },
    sidewalk = { x: -34, z: 230 },
    renderer = {}
  const update = (eye = near, onFoot = true) => slot.update(eye, 0.5, 120, onFoot && renderer)
  update()
  jobs.shift()() // build and attach
  update()
  jobs.shift()() // begin warmup
  const queued = jobs.shift()
  update(near, false)
  queued()
  expect(compile).not.toHaveBeenCalled()
  expect(world.getObjectById(model.id)).toBe(model)
  update()
  jobs.shift()()
  expect(compile).toHaveBeenCalledOnce()
  const pending = jobs.shift()
  update(sidewalk)
  pending()
  expect(finish).not.toHaveBeenCalled()
  update()
  jobs.shift()()
  expect(finish).toHaveBeenCalledOnce()
  expect(room.warm).toHaveBeenCalledOnce()
  expect(room.dispose).not.toHaveBeenCalled()
  slot.evict()
})
