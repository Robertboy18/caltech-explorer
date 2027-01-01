import { expect, test } from 'vitest'
import { soil } from '../src/materials/detail'
import { trackPaint } from '../src/world/athletics/trackPaint'
import { radius, lane, straight } from '../src/world/athletics/athletics'

const fragment = () => ({
  uniforms:{},
  vertexShader:'#include <begin_vertex>',
  fragmentShader:'#include <map_fragment>\n#include <fog_fragment>',
})

test('the track shoulders and the lane decal follow one surveyed curve',()=>{
  const ground = fragment(), paint = fragment()
  soil(null,null,null,{},{}).onBeforeCompile(ground)
  trackPaint(paint,{}, {})
  const shared = paint.fragmentShader.match(/const float halfStraight=[^;]+;|const float c=[^;]+;|float ring=[^;]+;/g)
  expect(shared).toHaveLength(3)
  for (const line of shared) expect(ground.fragmentShader).toContain(line)
  expect(ground.fragmentShader).toContain('pavement*=1.-edgeWeight')
})

function rubberEdge() {
  const shader = fragment()
  soil(null,null,null,{},{}).onBeforeCompile(shader)
  const expression = shader.fragmentShader.match(/float rubberEdge=([^;]+);/)
  expect(expression).toBeTruthy()
  const signed = new Function('q','ring','min','max','return '+expression[1])
  return (x,y) => signed({x,y}, Math.hypot(Math.max(0,Math.abs(x)-straight/2),y)-radius, Math.min,Math.max)
}

test('the inner edge keeps both rubber aprons, grass, and the lane one radius',()=>{
  const edge = rubberEdge()
  for (const sign of [-1,1]) {
    expect(edge(0,sign*radius)).toBeCloseTo(0,6)
    expect(edge(0,sign*(radius-.14))).toBeCloseTo(-.14,6)
    expect(edge(0,sign*(radius+.5*lane))).toBeCloseTo(.5*lane,6)
    expect(edge(sign*(straight/2+radius-.36)*.8,-radius*.8)).toBeLessThan(0)
  }
  expect(edge(-77.1,0)).toBeGreaterThan(0)
  expect(edge(-75,0)).toBeLessThan(0)
  expect(edge(55,-9)).toBeGreaterThan(0)
  expect(edge(55,-4)).toBeLessThan(0)
  expect(edge(64,6)).toBeGreaterThan(0)
  expect(edge(60,6)).toBeLessThan(0)
})

test('the two rectangles at the east jump share a solid surface even in a glancing view',()=>{
  const edge = rubberEdge()
  for (const x of [61,65,73]) for (let y=-6.8;y< -5.9;y+=.025)
    expect(edge(x,y)).toBeGreaterThan(.26)
})
