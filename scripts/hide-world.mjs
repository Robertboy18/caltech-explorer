// The whole campus built in node, for the hide-and-seek bakes and checks. The
// real modules run through Vite's loader with a canvas that draws nothing, so
// collision, ground heights and geometry are the ones the game plays with.
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import * as T from 'three'
import { createServer } from 'vite'
import config from '../vite.config.js'

export const root = fileURLToPath(new URL('..', import.meta.url))

// Every drawing call is accepted and forgotten. Only sizes matter here.
function blankContext(canvas) {
  const gradient = { addColorStop() {} }
  const pixels = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h) * 4) })
  const known = {
    canvas,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createConicGradient: () => gradient,
    createPattern: () => null,
    getImageData: (x, y, w, h) => pixels(Math.round(w), Math.round(h)),
    createImageData: (w, h) => pixels(Math.round(w), Math.round(h)),
    measureText: (text) => ({ width: 10 * String(text).length }),
    getLineDash: () => [],
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  }
  return new Proxy(known, {
    get: (target, key) => (key in target ? target[key] : () => {}),
    set: (target, key, value) => ((target[key] = value), true),
  })
}

function blankDocument() {
  return {
    createElement() {
      let context
      const canvas = {
        width: 300,
        height: 150,
        style: {},
        getContext: () => (context ??= blankContext(canvas)),
        toDataURL: () => 'data:,',
        addEventListener() {},
      }
      return canvas
    },
    createElementNS() {
      return this.createElement()
    },
  }
}

const json = async (name) => JSON.parse(await readFile(root + 'public/data/' + name, 'utf8'))

/**
 * @param {{ pieces?: object[] }} [options]  `pieces` replaces src/gameplay/hideCover.json,
 *   so the same campus can be built with other natural cover or none.
 */
export async function loadWorld({ pieces } = {}) {
  globalThis.document ??= blankDocument()
  const vite = await createServer({
    configFile: false,
    root,
    base: config.base,
    appType: 'custom',
    logLevel: 'error',
    cacheDir: root + '.cache/hide/vite',
    plugins: [
      pieces && {
        name: 'hide-cover-override',
        enforce: 'pre',
        load: (id) => id.endsWith('/src/gameplay/hideCover.json') ? JSON.stringify({ pieces }) : undefined,
      },
      ...config.plugins,
    ],
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  })
  const load = (path) => vite.ssrLoadModule('/src/' + path)
  const [data, terrain, points, relief] = await Promise.all([
    json('campus.json'),
    json('terrain.json'),
    json('landmarks.json'),
    readFile(root + 'public/data/relief.bin'),
  ])
  const [{ build }, { broadSite }, { terraceBeds }, { instituteBeds }, { alignPaths }, { waterEdges },
    { buildingIndex, inside }, { obstruction }, { passableStep }, { broadWalk }] = await Promise.all([
    load('engine/build.js'),
    load('world/broad/broadCafe.js'),
    load('world/keck/keckEngineering.js'),
    load('world/beckman/institute.js'),
    load('world/grounds/alignPaths.js'),
    load('gameplay/water.js'),
    load('gameplay/geo.js'),
    load('gameplay/navigation.js'),
    load('gameplay/motion.js'),
    load('world/broad/broadStairs.js'),
  ])
  // The same preparation, in the same order, as src/main.js.
  data.survey = data.buildings
  broadSite(data)
  terraceBeds(data)
  instituteBeds(data)
  data.paths = alignPaths(data.paths)
  terrain.relief = new Int16Array(relief.buffer.slice(relief.byteOffset, relief.byteOffset + relief.byteLength))
  const scene = new T.Scene(),
    wet = waterEdges(data)
  const fields = {
    start: async () => {},
    finish: async () => {},
    roads: new T.DataTexture(),
    planting: () => new T.DataTexture(),
  }
  let groundMaterial
  const ground = await build(scene, data, terrain, points, wet, false, fields, async () => {}, (mesh) => {
    groundMaterial = mesh.material
  })
  scene.updateMatrixWorld(true)
  const buildingAt = buildingIndex(data.buildings),
    broad = data.buildings.find((o) => o.code === '096')

  /** Whether a walker may stand here, as src/main.js decides it at ground level. */
  function blocked(x, z) {
    const level = broad ? broadWalk(x, z, undefined, broad.stairBase, broad.h / 3) : undefined
    if (level === null || (level !== undefined && Math.abs(level - ground(x, z)) > 0.45)) return true
    return !!obstruction(buildingAt, wet, ground, x, z)
  }
  /** Whether one short step on foot goes through. */
  const step = (x, z, u, v) => passableStep(ground(x, z), ground(u, v)) && !blocked(u, v)

  return { root, vite, load, data, terrain, scene, ground, groundMaterial, wet, buildingAt, inside, obstruction,
    blocked, step, close: () => vite.close() }
}
