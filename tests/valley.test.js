import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
import { decodeCover, valleyTexture } from '../src/world/city/valley'
import { fringe } from '../src/world/city/valleyEdge'
import survey from '../public/data/terrain.json'

test('the river plain southeast of campus has no artificial summits or pits', () => {
  const { n, h, step } = survey.far
  const at = (x, z) => h[(n+z/step)*(2*n+1) + n+x/step]
  // USGS Elevation Point Query, one-metre DEM acquired June 2024.
  // The grid uses a local median, so sub-metre deviations are expected.
  expect(Math.abs(at(2800,15400)-48.426)).toBeLessThan(.5)
  expect(Math.abs(at(2600,16200)-51.964)).toBeLessThan(.5)
  for (let z=14800; z<=16600; z+=step)
    for (let x=2000; x<=3800; x+=step) {
      const y = at(x,z)
      expect(y).toBeGreaterThan(44)
      expect(y).toBeLessThan(68)
      for (const [a,b] of [[200,0],[0,200],[-200,0],[0,-200]])
        expect(Math.abs(y-at(x+a,z+b))).toBeLessThan(20)
    }
})

test('the regional surface keeps pairs in west-to-east order with north in the first row', () => {
  const raw = readFileSync(new URL('../src/world/city/valley.bin', import.meta.url))
  const field = decodeCover(raw)
  expect(field).toHaveLength(256 * 256)
  for (let i = 0; i < raw.length; i += 37) {
    expect(field[i * 2]).toBe((raw[i] & 15) * 17)
    expect(field[i * 2 + 1]).toBe((raw[i] >> 4) * 17)
  }
  const at = (x, z) => field[Math.floor(128 + z / 60) * 256 + Math.floor(128 + x / 60)]
  expect(at(-2300, -1350)).toBeGreaterThan(165)
  expect(at(3050, -6600)).toBeLessThan(18)
  expect(at(340, 5500)).toBeGreaterThan(80)
  expect(at(0, 0)).toBeGreaterThan(40)
  expect(() => decodeCover(raw.subarray(1))).toThrow()
})

test('the shader receives one mipmapped R8 survey without a network request', () => {
  const map = valleyTexture()
  expect(map.image.width).toBe(256)
  expect(map.image.height).toBe(256)
  expect(map.image.data.byteLength).toBe(65536)
  expect(map.flipY).toBe(false)
  expect(map.generateMipmaps).toBe(true)
  expect(valleyTexture()).toBe(map)
})

test('distant roof and tree profiles stay outside the playable bounds and use one indexed draw', () => {
  // Sentinel grade reproduces the lowered border of the rendered mesh.
  const geometry = fringe(survey.near, () => -32, valleyTexture().image.data)
  const { position, uv } = geometry.attributes
  expect(position.count).toBeGreaterThan(2400)
  expect(geometry.index.count / 3).toBeLessThan(12000)
  expect(geometry.groups).toHaveLength(0)
  let nearest = Infinity,
    span = 0
  let high = -Infinity
  for (let i = 0; i < position.count; i += 2) {
    const radius = Math.hypot(position.getX(i), position.getZ(i))
    nearest = Math.min(nearest, radius)
    span = Math.max(span, radius)
    if (Math.max(Math.abs(position.getX(i)), Math.abs(position.getZ(i))) >= 1000)
      high = Math.max(high, position.getY(i))
    if (!Number.isFinite(position.getY(i))) throw Error('Missing background height')
  }
  expect(uv.count).toBe(position.count)
  expect(high).toBeCloseTo(-35.2)
  expect(nearest).toBeGreaterThan(718)
  expect(span).toBeGreaterThan(4600)
  expect(span).toBeLessThan(5750)
  geometry.dispose()
})
