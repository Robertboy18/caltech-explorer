import { test, expect } from 'vitest'
import { soil } from '../src/materials/detail'
import { Color } from 'three'

test('the planted athletics verge stops at the curb, court walk and south crossing', () => {
  const shader={ uniforms:{}, vertexShader:'#include <begin_vertex>', fragmentShader:'#include <map_fragment>' }
  soil(null,null,null,{},{}).onBeforeCompile(shader)
  const rule=shader.fragmentShader.match(/bool courtBeds=([^;]+);/)
  expect(rule).toBeTruthy()
  const bed=new Function('x','z','return '+rule[1])
  for (const [x,z] of [[-36.75,216.18],[-37.4,225.7],[-36.44,249.82],[-38.22,275],[-37.89,292.94],[-37.75,320.51]])
    expect(bed(x,z)).toBe(true)
  for (const [x,z] of [[-42,225],[-34.42,226],[-37,195],[-37,372]])
    expect(bed(x,z)).toBe(false)
  // The real edge comes from the surface mask, leaving the concrete
  // seating pads, gates and pedestrian crossings untouched.
  expect(shader.fragmentShader).toMatch(/if\([^\n]*courtBeds[^\n]*&& lawnMask>/)
})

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

test('pale gravel around the two young trees follows the edge of Moore Walk and stays off the steps', () => {
  const shader = {
    uniforms: {},
    vertexShader: '#include <begin_vertex>',
    fragmentShader: '#include <map_fragment>\n#include <fog_fragment>',
  }
  soil(null, null, null, {}, {}).onBeforeCompile(shader)
  const rule = shader.fragmentShader.match(/bool studyGravel=([^;]+);/)
  expect(rule).toBeTruthy()
  const gravel = new Function('x', 'z', 'return ' + rule[1])
  for (const x of [106.46, 108.78, 110.58, 115.06, 119.45]) {
    for (const z of [-266.4, -267.4, -269.91]) expect(gravel(x, z)).toBe(true)
    for (const z of [-272.54, -271.3, -266.07, -265.57]) expect(gravel(x, z)).toBe(false)
  }
  expect(gravel(106.2, -267)).toBe(false)
  expect(gravel(119.8, -267)).toBe(false)
})

test('the gravel reaches the brick walk without a strip of grass from the terrain map', () => {
  const shader = {
    uniforms: {},
    vertexShader: '#include <begin_vertex>',
    fragmentShader: '#include <map_fragment>\n#include <fog_fragment>',
  }
  soil(null, null, null, {}, {}).onBeforeCompile(shader)
  const rule = shader.fragmentShader.match(/bool moore=([^;]+);/)
  expect(rule).toBeTruthy()
  const paving = new Function(
    'campus',
    'base',
    'northEdge',
    'southEdge',
    'pavement',
    'return ' + rule[1],
  )
  for (const x of [106.27, 110.58, 119.5]) {
    const sample = (y) => paving({ x, y }, { r: 0.15, g: 0.21 }, -266.31, -257.3, 0)
    expect(sample(-266.315)).toBe(false)
    expect(sample(-266.309)).toBe(true)
    expect(sample(-266)).toBe(true)
    expect(sample(-256.22)).toBe(false)
  }
})

test('use the actual face normal at the three Avery stair runs, before applying the stone texture', () => {
  const shader = {
    uniforms: {},
    vertexShader: '#include <begin_vertex>',
    fragmentShader:
      '#include <map_fragment>\n#include <normal_fragment_begin>\n#include <normal_fragment_maps>',
  }
  soil(null, null, null, {}, {}).onBeforeCompile(shader)
  const code = shader.fragmentShader
  const cut = code.match(/bool averySteps=([^;]+);/)
  expect(cut).toBeTruthy()
  const stair = new Function('x', 'z', 'return ' + cut[1])
  for (const [x, z] of [
    [154.24, -281],
    [157.1, -290],
    [165, -293.12],
  ])
    expect(stair(x, z)).toBe(true)
  for (const [x, z] of [
    [145, -280],
    [156, -288],
    [159, -286],
    [174, -293],
    [154, -275],
  ])
    expect(stair(x, z)).toBe(false)
  expect(code.indexOf('if(averySteps)')).toBeGreaterThan(
    code.indexOf('#include <normal_fragment_begin>'),
  )
  expect(code.indexOf('if(averySteps)')).toBeLessThan(code.indexOf('vec3 flatWorld='))
})
