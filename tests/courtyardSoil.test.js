import { test, expect } from 'vitest'
import { soil } from '../src/detail'
import { Color } from 'three'

test('display beds and the Bechtel gate leave concrete scoring on the path alone', () => {
  const shader = {
    uniforms: {},
    vertexShader: '#include <begin_vertex>',
    fragmentShader: '#include <map_fragment>\n#include <fog_fragment>',
  }
  soil(null, null, null, {}, {}).onBeforeCompile(shader)
  const rule = shader.fragmentShader.match(/bool mulch=([^;]+);/)
  expect(rule).toBeTruthy()
  const planted = new Function('x', 'z', 'base', 'return ' + rule[1])
  const beds = [
    [51.31, -270.3],
    [56.9, -266.6],
    [109.2, 56],
    [109.9, 60.94],
    [111.38, 63.63],
    [114.3, 64.54],
  ]
  for (const [x, z] of beds) {
    for (const shade of ['#977355', '#6d4c35', '#412d22'])
      expect(planted(x, z, new Color(shade))).toBe(true)
    for (const shade of ['#d7c8b4', '#e2d3b7', '#646253', '#52633b'])
      expect(planted(x, z, new Color(shade))).toBe(false)
  }
  // Do not fence off the crosswalk or spill into the brick walk and adjacent areas.
  for (const [x, z] of [
    [53, -266.37],
    [58.2, -267],
    [109.76, 61.6],
    [110.92, 62.1],
    [111.2, 68.63],
    [140, 56],
    [155, 95],
  ])
    expect(planted(x, z, new Color('#977355'))).toBe(false)
  expect(shader.fragmentShader).toMatch(/if\(mulch\)\s*\{[^}]*pavement=0\.;[^}]*soil=1\.;/)
})
