import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { dimAtNight, lamps } from '../src/engine/lighting'
import { Batch } from '../src/engine/build'
import { stepIndex } from '../src/gameplay/stairs'
import { details } from '../src/world/kit/campus'
import { streetLights } from '../src/world/grounds/streets'
import { jets } from '../src/world/grounds/flow'
import { turtles } from '../src/world/throop/turtles'
import { instituteSigns } from '../src/world/beckman/institute'
import { courtNumbers } from '../src/world/catalina/catalinaSigns'

const data = JSON.parse(readFileSync('public/data/campus.json'))
data.buildings.find((o) => o.code === '003').base = 0

// Canvases which accept any drawing call.
beforeAll(() => {
  vi.stubGlobal('Path2D', class {})
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = {}
      const context = new Proxy({}, {
        get: (target, key) => key in target ? target[key]
          : () => ({ addColorStop() {}, width: 0, data: new Uint8ClampedArray(4) }),
      })
      return Object.assign(canvas, { getContext: () => context })
    },
  })
})
afterAll(() => vi.unstubAllGlobals())

// What an unlit material's shader becomes.
function compiled(material) {
  const source = T.ShaderLib[material.isPointsMaterial ? 'points' : 'basic']
  const shader = { uniforms: {}, vertexShader: source.vertexShader, fragmentShader: source.fragmentShader }
  material.onBeforeCompile(shader)
  return shader
}

const dimming = 'outgoingLight*=mix(1.,.2,lampNight);'
function expectDusk(material) {
  const { uniforms, fragmentShader } = compiled(material)
  expect(uniforms.lampNight).toBe(lamps.night)
  expect(uniforms.poolsMap).toBe(lamps.pools)
  const at = fragmentShader.indexOf(dimming)
  expect(at).toBeGreaterThan(-1)
  // A lamp gives light back after the dimming, not before it.
  expect(fragmentShader.indexOf('outgoingLight+=lampLight')).toBeGreaterThan(at)
}

// Every material which would ignore the night. Signal lenses are lights, and
// Cahill's near-black steel screens hang under their own downlights.
function unlit(draw) {
  const scene = new T.Scene()
  draw(scene)
  const found = new Set()
  scene.traverse(({ name, material }) => {
    if (name.startsWith('Cahill ')) return
    if (material && (material.isMeshBasicMaterial || material.isPointsMaterial) && material.toneMapped)
      found.add(material)
  })
  return [...found]
}

test('dusk dimming keeps the material edits made before it', () => {
  const material = new T.MeshBasicMaterial()
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = '// first\n' + shader.fragmentShader
  }
  const plain = new T.MeshBasicMaterial()
  expect(dimAtNight(material)).toBe(material)
  expect(compiled(material).fragmentShader).toContain('// first')
  expectDusk(material)
  // Materials with different edits must not share one program.
  const other = dimAtNight(new T.MeshBasicMaterial())
  expect(material.customProgramCacheKey()).not.toBe(plain.customProgramCacheKey())
  expect(material.customProgramCacheKey()).not.toBe(other.customProgramCacheKey())
  expect(other.customProgramCacheKey()).toBe(dimAtNight(new T.MeshBasicMaterial()).customProgramCacheKey())
})

describe('nothing unlit stays day-bright at night', () => {
  test('campus signs, entrance lettering and the Caltech Hall nameplate', () => {
    const steps = {
      ...stepIndex(),
      bench() {},
      contacts: { box() {}, circle() {}, wall() {} },
      chairs: [], shrubs: [], blooms: [],
    }
    const materials = unlit((scene) =>
      details(scene, new Batch(steps, []), () => 0, data, new Batch(steps, [])))
    expect(materials.length).toBeGreaterThan(40)
    materials.forEach(expectDusk)
  })

  test.each([
    ['street names and stop signs', (scene) => streetLights(scene, () => 0)],
    ['the Beckman Institute letters', (scene) => instituteSigns(scene)],
    ['street numbers', (scene) => courtNumbers(scene, [], () => 0)],
    ['turtle wakes', (scene) => turtles(scene)],
    ['fountain spray', (scene) => {
      const water = jets(scene, 0, 0, 0)
      water.stream(0, 0, 0, 1, 0, 0, 0.4, 3)
      water.build(2)
    }],
  ])('%s', (_, draw) => {
    const materials = unlit(draw)
    expect(materials.length).toBeGreaterThan(0)
    materials.forEach(expectDusk)
  })

  test('fountain spray keeps its ballistic paths', () => {
    const [spray] = unlit((scene) => {
      const water = jets(scene, 0, 0, 0)
      water.stream(0, 0, 0, 1, 0, 0, 0.4, 3)
      water.build(2)
    })
    expect(compiled(spray).vertexShader).toContain('transformed.y+=4.*flight.z*t*(1.-t);')
  })
})
