import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { expect, test, vi } from 'vitest'
import { roofFittings } from '../src/world/houses/roofFittings'
import { houseRoofs } from '../src/world/houses/tileRoofs'
import { mappedLighting } from '../src/materials/finishMaps'
import { glazing } from '../src/materials/glazing'

const south = ['057', '058', '059', '060']
const north = ['053', '054', '055']

function roof(code) {
  const boxes = [], slopes = []
  houseRoofs({
    box: (...a) => boxes.push(a),
    // Only the four hip faces of a run are shaded quads with distinct eaves.
    quad: (a, b, c, d, color, shade) => { if (shade === .82) slopes.push(a, b, c, a, c, d) },
  }, { code, base: 0, h: 8 })
  const geometry = new BufferGeometry().setAttribute('position',
    new BufferAttribute(new Float32Array(slopes.flat()), 3))
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))
  const ray = new Raycaster()
  const surface = (x, z) => {
    ray.set(new Vector3(x, 30, z), new Vector3(0, -1, 0))
    return ray.intersectObject(mesh)[0]?.point.y
  }
  const of = (kind) => boxes.filter(box => box[6] === roofFittings[kind])
  return { boxes, surface, of }
}

test('each South House roof carries capped chimneys, vents and a hatch', () => {
  for (const code of south) {
    const { of } = roof(code)
    expect(of('chimney').length, code).toBeGreaterThanOrEqual(3)
    expect(of('vent').length, code).toBeGreaterThanOrEqual(3)
    expect(of('hatch').length, code).toBeGreaterThanOrEqual(1)
  }
})

test('the North House roofs carry the large hatches seen from the air', () => {
  for (const code of north) expect(roof(code).of('skylight').length, code).toBeGreaterThanOrEqual(2)
})

test('every roof fitting stands on the tiles, neither floating nor buried', () => {
  for (const code of [...south, ...north]) {
    const { of, surface } = roof(code)
    for (const kind of Object.keys(roofFittings))
      for (const [x, y, z, w, h, d] of of(kind)) {
        const here = surface(x, z)
        expect(here, `${code} ${kind}`).toBeDefined()
        expect(y - h / 2, `${code} ${kind} foot`).toBeLessThan(here + .12)
        expect(y + h / 2, `${code} ${kind} head`).toBeGreaterThan(here + .15)
        // Clear of the eaves on every side.
        for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]])
          expect(surface(x + dx * (w / 2 + .3), z + dz * (d / 2 + .3)),
            `${code} ${kind} edge`).toBeDefined()
      }
  }
})

test('clay tile keeps half-metre barrel runs in the distant district tiles', () => {
  const context = new Proxy({}, { get: (o, k) => o[k] || (() => ({ addColorStop() {} })) })
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) })
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <opaque_fragment>' }
  glazing(shader, { value: 0 })
  vi.unstubAllGlobals()
  const code = shader.fragmentShader
  const tile = code.slice(code.indexOf('// Tiled sloping roofs'), code.indexOf('pane>1.5&&pane<2.5'))
  const near = tile.slice(tile.indexOf('#ifndef DISTANT_SURFACE'), tile.indexOf('#endif'))
  expect(near).toContain('cell.x')
  expect(tile).toContain('float column=roof.x*2.;')
  expect(near).not.toContain('column')
})

test('the sun still shades those runs, because the normal leans across them', () => {
  const shader = {
    uniforms: {},
    fragmentShader: '#include <lights_lambert_pars_fragment>\n#include <normal_fragment_maps>',
  }
  mappedLighting(shader, 'wall')
  const code = shader.fragmentShader
  const start = code.indexOf('finish.layer==m_tile.layer')
  expect(start).toBeGreaterThan(code.indexOf('vec2 response=surfaceMaps('))
  const tilt = code.slice(start, code.indexOf('bumpedWorld', start))
  expect(tilt).toContain('*2.;')
  expect(tilt).toContain('normal=normalize(normal+mat3(viewMatrix)*across')
  // Outside surfaceMaps, which returns early for distant tiles.
  expect(tilt).not.toContain('DISTANT_SURFACE')
})
