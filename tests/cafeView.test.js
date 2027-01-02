import * as T from 'three'
import { expect, test, vi } from 'vitest'
import { cafeView, courtyardView, windowDelay } from '../src/interiors/cafeView'
import { photographicLight } from '../src/engine/light'
import { counterProbe, prepareRoom, roomKit, warmRoom } from '../src/interiors/roomKit'
import { figures } from '../src/gameplay/people'

test('the window clock slows down in rain recovery and never wakes a hidden patio', () => {
  expect(windowDelay('patio', true, 65)).toBe(125)
  expect(windowDelay('patio', true, 166)).toBe(166)
  expect(windowDelay('patio', false, 440)).toBe(440)
  expect(windowDelay('patio', true, Infinity)).toBe(Infinity)
  expect(windowDelay('campus', false, 440)).toBe(100)
  expect(windowDelay(undefined, true, 33)).toBe(Infinity)
})

test('small products keep one allocation across automatic reductions and manual recovery', () => {
  const kit = roomKit(51, { smallParts: true })
  kit.drum(1, 0, 0, 0.08, 0.22, 0.08, '#dc2322')
  kit.drum(0, 0, 1, 0.67, 0.06, 0.67, '#fff')
  kit.oval(1, 0, 1, 0.12, 0.08, 0.1, '#fb923c')
  kit.finish()
  const table = kit.assembly.getObjectByName('drum matte')
  for (const [shape, full, low] of [
    ['drum', 64, 32],
    ['oval', 120, 56],
  ]) {
    const mesh = kit.assembly.getObjectByName('small ' + shape + ' matte')
    const index = mesh.geometry.index
    for (const quality of ['maximum', 'performance', 'high', 'low', 'balanced', 'maximum']) {
      mesh.onBeforeRender({ domElement: { dataset: { quality } } })
      const { start, count } = mesh.geometry.drawRange
      const reduced = ['low', 'performance'].includes(quality)
      expect(count / 3).toBe(reduced ? low : full)
      expect(start).toBe(reduced ? full * 3 : 0)
      expect(index).toBe(mesh.geometry.index)
      const vertices = index.array.slice(start, start + count)
      expect(Math.max(...vertices)).toBeLessThan(mesh.geometry.attributes.position.count)
      expect(table.geometry.index.count).toBe(64 * 3)
    }
  }
  kit.dispose()
})

test('cold room preparation restores the outdoor render target even after cancellation', () => {
  const original = {},
    reflected = {}
  let target = original
  const mirror = { getRenderTarget: () => reflected }
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: vi.fn((next) => {
      target = next
    }),
    compile: () => {
      expect(target).toBe(reflected)
      throw Error('cancelled')
    },
  }
  const room = new T.Scene()
  const cam = new T.PerspectiveCamera()
  expect(() => prepareRoom(renderer, room, cam, mirror)).toThrow('cancelled')
  expect(target).toBe(original)
  renderer.compile = vi.fn()
  renderer.setRenderTarget.mockClear()
  prepareRoom(renderer, room, cam, null)
  expect(renderer.setRenderTarget).not.toHaveBeenCalled()
  expect(renderer.compile).toHaveBeenCalledExactlyOnceWith(room, cam, room)
})

test('warm the anchored furniture and patio on separate idle callbacks without reparenting', () => {
  const renderer = {
    domElement: { dataset: { quality: 'low' } },
    compileAsync: vi.fn(),
    initTexture: vi.fn(),
  }
  const room = new T.Scene()
  const anchored = new T.Group()
  const campus = new T.Scene()
  campus.add(anchored)
  const veneer = new T.DataTexture(new Uint8Array([178, 136, 109, 255]), 1, 1)
  const wood = new T.MeshPhongMaterial({ map: veneer, bumpMap: veneer })
  anchored.add(new T.Mesh(new T.BoxGeometry(), wood))
  anchored.add(new T.Mesh(new T.BoxGeometry(), wood))
  const cam = new T.PerspectiveCamera()
  const inside = warmRoom(renderer, room, cam, null)
  const display = warmRoom(renderer, room, cam, null, { subject: anchored, next: inside })
  expect(renderer.compileAsync).not.toHaveBeenCalled()
  const maps = display()
  expect(renderer.compileAsync).toHaveBeenCalledExactlyOnceWith(anchored, cam, room)
  expect(maps()).toBe(inside)
  expect(renderer.initTexture).toHaveBeenCalledExactlyOnceWith(veneer)
  expect(inside()()).toBeUndefined()
  expect(renderer.compileAsync).toHaveBeenLastCalledWith(room, cam, room)
  expect(anchored.parent).toBe(campus)
})

test('the counter reflection sees the dry floor and skips the mirror, itself and Low', () => {
  const scene = new T.Scene(),
    dry = new T.Mesh(),
    mirror = new T.Mesh()
  mirror.isReflector = true
  dry.visible = false
  const steel = new T.MeshPhongMaterial(),
    kettle = new T.Mesh(new T.BoxGeometry(), steel)
  scene.add(dry, mirror, kettle)
  const probe = counterProbe(scene, [steel], dry)
  const renderer = { shadowMap: { needsUpdate: true } }
  let resource
  const capture = vi.spyOn(T.CubeCamera.prototype, 'update').mockImplementation(function () {
    resource = this.renderTarget
    expect(dry.visible).toBe(true)
    expect(kettle.visible || mirror.visible).toBe(false)
    expect(renderer.shadowMap.needsUpdate).toBe(false)
  })
  try {
    const allSeats = vi.fn()
    probe.prepare()
    expect(steel.envMap?.isCubeTexture).toBe(true)
    expect(capture).not.toHaveBeenCalled()
    probe.update(renderer, 1, true, allSeats)
    expect(steel.envMap).toBeNull()
    expect(allSeats).not.toHaveBeenCalled()
    expect(capture).not.toHaveBeenCalled()
    probe.update(renderer, 1, false, allSeats)
    expect(allSeats).toHaveBeenCalledExactlyOnceWith(1)
    expect(dry.visible).toBe(false)
    expect(kettle.visible && mirror.visible).toBe(true)
    expect(renderer.shadowMap.needsUpdate).toBe(true)
    expect(steel.envMap).toBe(resource.texture)
    probe.update(renderer, 0.47, false, allSeats)
    expect(allSeats).toHaveBeenCalledOnce()
    probe.update(renderer, 0, true)
    expect(steel.envMap).toBeNull()
    probe.update(renderer, 0.51, false)
    expect(steel.envMap).toBe(resource.texture)
    expect(capture).toHaveBeenCalledOnce()
    probe.update(renderer, 0.1, false)
    probe.update(renderer, 0.43, false)
    expect(capture).toHaveBeenCalledTimes(2)
    probe.clear()
    expect(steel.envMap).toBeNull()
    const released = vi.fn()
    resource.addEventListener('dispose', released)
    probe.dispose()
    expect(released).toHaveBeenCalledOnce()
  } finally {
    capture.mockRestore()
  }
})

test('a seated patron faces the table with both shoes grounded and bounded batches', () => {
  const scene = new T.Scene(),
    group = figures(scene, 1),
    mat = new T.Matrix4()
  const person = { id: 3, size: 1, seatHeight: 0.461, hair: 0, skin: 0, pants: 0, shirt: 0 }
  group.begin()
  group.draw(person, 0, 0, 0, 0, 0, true)
  group.finish(true)
  const [round] = scene.children
  const feet = []
  for (let i = 0; i < round.count; i++) {
    round.getMatrixAt(i, mat)
    if (mat.elements[13] < 0.05) feet.push(new T.Vector3().setFromMatrixPosition(mat))
  }
  expect(feet).toHaveLength(2)
  for (const foot of feet) {
    expect(foot.y).toBeCloseTo(0.035)
    expect(foot.z).toBeGreaterThan(0.26)
  }
  expect(scene.children.every((o) => o.frustumCulled && o.boundingSphere.radius < 1)).toBe(true)
})

test('the live courtyard matches the room lens and projected eye on both walls', () => {
  const scene = new T.Scene()
  scene.userData.graphics = 'maximum'
  const cull = vi.fn()
  const preview = courtyardView(scene, 1.9, cull)
  const renderer = { shadowMap: { needsUpdate: true }, render: vi.fn() }
  const cam = new T.PerspectiveCamera(68, 1.4, 0.035, 82)
  cam.position.set(-1.12, 1.22, 2.12)
  expect(preview(cam, false)).toBeUndefined()
  for (const yaw of [Math.PI, Math.PI / 2]) {
    cam.rotation.set(-0.1, yaw, 0, 'YXZ')
    const background = preview(cam, true)
    background(renderer)
    const [world, lens] = renderer.render.mock.lastCall
    expect(background.position).toBe(lens.position)
    expect(world).toBe(scene)
    expect(lens.fov).toBe(cam.fov)
    expect(lens.aspect).toBe(cam.aspect)
    expect(lens.position.x).toBeCloseTo(131.32)
    expect(lens.position.y).toBeCloseTo(3.151)
    expect(lens.position.z).toBeCloseTo(28.81)
    expect(cull).toHaveBeenLastCalledWith(lens.position, false, lens, true, true)
    const d = cam.getWorldDirection(new T.Vector3()).multiply(new T.Vector3(-1, 1, -1))
    expect(d.distanceTo(lens.getWorldDirection(new T.Vector3()))).toBeLessThan(0.0001)
  }
  cam.position.set(4.88, 1.66, -7)
  cam.rotation.set(0, -Math.PI / 2, 0, 'YXZ')
  expect(preview(cam, true)).toBeUndefined()
})

test('the indoor rendering pass restores exterior depth and background state after an exception', () => {
  const scene = new T.Scene()
  const background = (scene.background = new T.Color('#bbccdd'))
  const renderer = {
    autoClear: true,
    capabilities: { maxSamples: 4 },
    getDrawingBufferSize: (size) => size.set(120, 80),
    setRenderTarget: vi.fn(),
    clearDepth: vi.fn(),
    render: vi.fn(() => {
      expect(scene.background).toBeNull()
      expect(renderer.autoClear).toBe(false)
      throw new Error('interrupted pass')
    }),
  }
  const paint = photographicLight(renderer),
    outside = vi.fn()
  expect(() => paint(scene, new T.PerspectiveCamera(), false, outside)).toThrow('interrupted pass')
  expect(outside).toHaveBeenCalledWith(renderer)
  expect(renderer.clearDepth).toHaveBeenCalledOnce()
  expect(renderer.autoClear).toBe(true)
  expect(scene.background).toBe(background)
  expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(null)
})

test('High draws a compact exterior through the glass without clipping the actual sky', () => {
  const scene = new T.Scene()
  scene.userData.graphics = 'high'
  const views = []
  const cull = (pos, compact, camera, shadow, maximum) =>
    views.push({ compact, shadow, maximum, far: camera.far })
  const courtyard = courtyardView(scene, 2, cull)
  const cam = new T.PerspectiveCamera(66, 1.5, 0.03, 80)
  cam.position.set(0, 1.65, -1)
  cam.rotation.y = Math.PI
  const renderer = { shadowMap: { needsUpdate: false }, render: vi.fn() }
  courtyard(cam, true)(renderer)
  expect(views[0]).toMatchObject({ compact: true, shadow: false, maximum: false })
  expect(views[0].far).toBeLessThan(250)
  expect(renderer.render.mock.lastCall[1].far).toBe(34000)
  scene.userData.graphics = 'maximum'
  courtyard(cam, true)(renderer)
  expect(views[1]).toMatchObject({ compact: false, maximum: true, far: 34000 })
})

function example() {
  const scene = new T.Scene()
  let pending
  const idle = (callback) => {
    pending = callback
    return () => {
      pending = undefined
    }
  }
  const build = vi.fn(() => {
    const scene = new T.Scene(),
      model = new T.Group()
    scene.add(model)
    return { scene, model, start: 4.48, reset: vi.fn(), windowLight: vi.fn(), dispose: vi.fn() }
  })
  const prepareModel = vi.fn()
  const slot = cafeView(scene, 1.25, build, { schedule: idle, prepareModel })
  return { scene, build, slot, prepareModel, flush: () => pending?.(), pending: () => pending }
}

test('the same café serves exterior views and indoor transitions, and evicts safely', () => {
  const { scene, build, slot, flush, prepareModel } = example()
  expect(slot.update({ x: 139, z: 49 }, 0.8)).toBe(false)
  expect(build).not.toHaveBeenCalled()
  flush()
  const room = build.mock.results[0].value
  expect(slot.update({ x: 139, z: 49 }, 0.8)).toBe(true)
  expect(room.windowLight).toHaveBeenCalledOnce()
  slot.update({ x: 139, z: 49 }, 0.6)
  expect(room.windowLight).toHaveBeenLastCalledWith(0.6)
  expect(scene.getObjectById(room.model.id)).toBe(room.model)
  scene.updateMatrixWorld()
  const pos = room.model.localToWorld(new T.Vector3(0, 0, 5.38))
  expect(pos.x).toBeCloseTo(130.2)
  expect(pos.z).toBeCloseTo(25.55)
  for (let i = 0; i < 12; i++) {
    expect(slot.enter()).toBe(room)
    expect(room.model.parent).toBe(room.scene)
    slot.release()
  }
  expect(room.reset).toHaveBeenCalledTimes(12)
  expect(prepareModel).toHaveBeenCalledExactlyOnceWith(room.model)
  expect(build).toHaveBeenCalledOnce()
  expect(room.dispose).not.toHaveBeenCalled()
  slot.update({ x: -198, z: -201 }, 0)
  expect(room.dispose).toHaveBeenCalledOnce()
  expect(scene.getObjectById(room.model.id)).toBeUndefined()
  expect(room.model.parent).toBe(room.scene)
})

test('overflights cancel window builds and reuse furnished rooms on descent', () => {
  const { slot, build, pending } = example()
  const eye = { x: 128, z: 40 }
  slot.update(eye, 1)
  const stale = pending()
  expect(slot.update(eye, 1, 0, null, true)).toBe(false)
  stale()
  expect(build).not.toHaveBeenCalled()
  slot.update(eye, 1)
  pending()()
  const model = build.mock.results[0].value.model
  slot.update(eye, 1, 0, null, true)
  expect(model.parent.visible).toBe(false)
  expect(slot.update(eye, 1)).toBe(true)
  expect(model.parent.visible).toBe(true)
  expect(build).toHaveBeenCalledOnce()
})

test('jumping away or opening the room cancels idle work, even if the callback is delivered late', () => {
  const { slot, build, pending } = example()
  slot.update({ x: 145, z: 39 }, 0.6)
  const stale = pending()
  slot.update({ x: 644, z: 422 }, 0.6)
  expect(pending()).toBeUndefined()
  stale()
  expect(build).not.toHaveBeenCalled()
  slot.update({ x: 145, z: 39 }, 0.6)
  const second = pending()
  const active = slot.enter()
  second()
  expect(build).toHaveBeenCalledOnce()
  expect(active.model.parent).toBe(active.scene)
})

test.each([true, false])('ground preparation restores the render target before the campus draw on low=%s', async low => {
  const previous = new T.WebGLRenderTarget()
  let target = previous
  const renderer = {
    capabilities: { maxSamples: 4 },
    shadowMap: {},
    compile: vi.fn(() => { expect(target === previous).toBe(low) }),
    initTexture: vi.fn(),
    getRenderTarget: () => target,
    setRenderTarget(next) { target = next },
    compileAsync: vi.fn((object, camera, world) => {
      if (world) expect(target === previous).toBe(low)
      return Promise.resolve(object)
    }),
  }
  const outside = new T.Scene()
  const cam = new T.PerspectiveCamera()
  const ground = new T.Mesh(new T.PlaneGeometry(), new T.MeshLambertMaterial({ map: new T.Texture() }))
  const expose = photographicLight(renderer)
  const done = expose.prepareGround(ground, outside, cam, low)
  expose.prepareModel(ground, outside, cam, low)
  expect(renderer.compile).toHaveBeenCalledExactlyOnceWith(ground, cam, outside)
  renderer.compile.mockImplementationOnce(() => { throw Error('interrupt') })
  expect(() => expose.prepareModel(ground, outside, cam, low)).toThrow('interrupt')
  expect(target).toBe(previous)
  expect(renderer.shadowMap.enabled).toBe(!low)
  expect(renderer.initTexture).toHaveBeenCalledWith(ground.material.map)
  expect(renderer.compileAsync).toHaveBeenCalledTimes(low ? 1 : 2)
  expect(renderer.compileAsync).toHaveBeenLastCalledWith(ground, cam, outside)
  await done
  renderer.initTexture.mockImplementationOnce(() => { throw Error('cancelled') })
  expect(() => expose.prepareGround(ground, outside, cam, low)).toThrow('cancelled')
  expect(target).toBe(previous)
})
