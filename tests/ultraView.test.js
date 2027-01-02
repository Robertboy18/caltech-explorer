import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { ultraView } from '../src/engine/ultra'

function bakedRoom() {
  const info = JSON.stringify({
    room: '043', min: [0, 0, 0], step: 1, dims: [2, 2, 2], scale: 1, lampTint: [1, 1, 1],
    sunStrength: 5, exposure: 1.7,
  })
  const header = new TextEncoder().encode(info.padEnd(Math.ceil(info.length / 4) * 4, ' '))
  const plain = new Uint8Array(4 + header.length + 2 * 2 * 2 * 6 * 4)
  new DataView(plain.buffer).setUint32(0, header.length, true)
  plain.set(header, 4)
  return new Uint8Array(gzipSync(plain)).buffer
}

// Enough of a renderer to follow what a frame does to its shared state.
function fakeRenderer() {
  const listeners = {}, seen = []
  const renderer = {
    seen, listeners,
    autoClear: true,
    coordinateSystem: T.WebGLCoordinateSystem,
    xr: { enabled: false },
    shadowMap: { needsUpdate: false },
    state: { buffers: { depth: { getReversed: () => false } } },
    domElement: { addEventListener: (name, listen) => (listeners[name] = listen) },
    getDrawingBufferSize: (size) => size.set(64, 32),
    getRenderTarget: () => null,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    setRenderTarget() {},
    clearDepth() {},
    render(scene) {
      // three clears the request once it has drawn a casting light's map.
      let casts = false
      scene.traverse?.((o) => (casts ||= !!(o.isDirectionalLight && o.castShadow)))
      if (casts) {
        if (this.shadowMap.needsUpdate) seen.push('room shadows')
        this.shadowMap.needsUpdate = false
      }
    },
  }
  return renderer
}

function readingRoom() {
  const scene = new T.Scene()
  const table = new T.Mesh(new T.BoxGeometry(), Object.assign(new T.MeshPhongMaterial(), { name: 'wood' }))
  const sky = new T.HemisphereLight(), sun = new T.DirectionalLight()
  sun.position.set(-6, 6, -4)
  scene.add(table, sky, sun)
  const plain = table.material, freed = vi.fn()
  return {
    scene, table, sun, sky, plain, freed,
    own: [...scene.children],
    cam: new T.PerspectiveCamera(),
    libraryKey: '043',
    dispose: freed,
  }
}

const afternoon = [0.5, 0.6, -0.6]
const settle = () => new Promise((resolve) => setTimeout(resolve, 20))

afterEach(() => vi.unstubAllGlobals())

async function shown() {
  vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => bakedRoom() }))
  const view = ultraView(''), renderer = fakeRenderer(), room = readingRoom()
  expect(view.present(renderer, room, null, afternoon, 1, false)).toBe(false)
  // The light file is decoded off the main thread, so wait for it by outcome.
  await vi.waitFor(() => expect(view.present(renderer, room, null, afternoon, 1, false)).toBe(true), { timeout: 4000, interval: 10 })
  return { view, renderer, room }
}

test('a showcase frame leaves the campus its pending shadow request', async () => {
  const { view, renderer, room } = await shown()
  renderer.shadowMap.needsUpdate = true

  view.present(renderer, room, null, [0.2, 0.3, -0.9], 1, false)

  expect(renderer.seen).toContain('room shadows')
  expect(renderer.shadowMap.needsUpdate).toBe(true)
})

test('dropping to a low quality level gives back the plain room', async () => {
  const { view, renderer, room } = await shown()
  expect(room.table.material).not.toBe(room.plain)

  expect(view.present(renderer, room, null, afternoon, 1, true)).toBe(false)

  expect(room.table.material).toBe(room.plain)
  expect(room.sun.castShadow).toBe(false)
  expect(room.sun.position.toArray()).toEqual([-6, 6, -4])
})

test('evicting the room restores it before the room frees itself', async () => {
  const { room } = await shown()

  room.dispose()

  expect(room.table.material).toBe(room.plain)
  expect(room.freed).toHaveBeenCalledOnce()
})

test('a light file that fails to arrive is asked for again, a few times', async () => {
  const request = vi.fn(async () => ({ ok: false, status: 503 }))
  vi.stubGlobal('fetch', request)
  vi.stubGlobal('console', { ...console, warn: () => {} })
  const view = ultraView(''), renderer = fakeRenderer(), room = readingRoom()

  for (let i = 0; i < 6; i++) {
    expect(view.present(renderer, room, null, afternoon, 1, false)).toBe(false)
    await settle()
  }

  expect(request).toHaveBeenCalledTimes(3)
})
