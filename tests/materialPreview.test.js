import { expect, test } from 'vitest'
import { DataUtils, LinearFilter } from 'three'
import { gradeMap, materialPreview } from '../src/materials/materialPreview'

test('campus defaults to warm patina with deep shade while preview links stay distinct', () => {
  const [daylight, patina, contrast] = ['daylight', 'patina', 'contrast'].map(
    name => materialPreview('?photo=1&texture=' + name),
  )
  for (const query of ['', '?photo=1', '?texture=constructor', '?texture=unknown'])
    expect(materialPreview(query)).toEqual({ ...patina, sky: contrast.light, shade: contrast.shade })
  expect(materialPreview('?texture=original')).toBeNull()
  expect(patina.wear).toBeGreaterThan(daylight.wear)
  expect(patina.grain).toBeGreaterThan(contrast.grain)
  expect(contrast.shade).toBeGreaterThan(patina.shade)
  expect(contrast.light).toBeGreaterThan(daylight.light)
})

test('the wall wash samples terrain at texel centres with south increasing down the grid', () => {
  const ground = (x, z) => (x - 2 * z) / 64
  const map = gradeMap(ground)
  expect(map.minFilter).toBe(LinearFilter)
  expect(map.flipY).toBe(false)
  const { width, height, data } = map.image
  for (const [x, z] of [[-251, -335], [247, 129], [-1, 1], [511, -511]]) {
    const col = (.5 + x / 1024) * width - .5
    const row = (.5 + z / 1024) * height - .5
    expect(DataUtils.fromHalfFloat(data[row * width + col])).toBe(ground(x, z))
  }
  map.dispose()
})
