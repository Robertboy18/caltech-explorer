import { expect, test } from 'vitest'
import { RGFormat, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { finishMaps, finishes, uvFinish } from '../src/materials/finishMaps'
import { layers, mapSize } from '../src/materials/finishPixels'

test('every finish has two distinct, varying, mipmapped channels', () => {
  const maps = finishMaps()
  expect(maps.format).toBe(RGFormat)
  expect(maps.image.depth).toBe(layers.length)
  expect(maps.image.data.length).toBe(mapSize * mapSize * 2 * layers.length)
  expect(maps.minFilter).toBe(LinearMipmapLinearFilter)
  expect(maps.wrapS).toBe(RepeatWrapping)
  expect(maps.wrapT).toBe(RepeatWrapping)
  expect(Object.keys(finishes)).toEqual(layers)
  const unique = new Set()
  for (const layer of layers) {
    const { bumpMap, specularMap } = uvFinish(layer, .001)
    expect(uvFinish(layer, .003).bumpMap).toBe(bumpMap)
    for (const map of [bumpMap, specularMap]) {
      const pixels = map.image.data
      expect(new Set(pixels).size).toBeGreaterThan(12)
      unique.add(pixels.slice(0, 128).join(','))
    }
  }
  expect(unique.size).toBe(layers.length * 2)
})
