import { test, expect } from 'vitest'
import { staticBlock, indoorBlock } from '../rooms/playfield'
import { readFileSync } from 'node:fs'
import { expand, tile } from '../src/wayfinding/grid'

test('shared Brown and Lloyd rooms use the renovated floor layouts', ()=>{
  for (const [x,z] of [[-10.6,0],[5.6,0],[10.8,-7],[10.8,7]])
    expect(indoorBlock('001',x,z),x+','+z).toBe(false)
  for (const [x,z] of [[10.8,0],[10.8,-12.5]]) expect(indoorBlock('001',x,z)).toBe(true)
  for(const [x,z] of [[-1.85,1.87],[2.66,-3.79]])expect(indoorBlock('054',x,z)).toBe(true)
  for(let z=0;z<=5;z+=.25) expect(indoorBlock('054',0,z)).toBe(false)
})

test('routes and rooms respect the Avery shade tree and the corrected Athenaeum columns',()=>{
  const links = expand(readFileSync(new URL('../src/wayfinding/links.bin',import.meta.url)))
  for (const [x,z] of [[159.4,-293.8],[309.25,94.386],[312.55,96.614],[316.61,122.158]]) {
    expect(staticBlock(x,z),x+','+z).toBe(true)
    expect(links[tile(x,z)],x+','+z).not.toBe(255)
  }
  for (const [x,z] of [[161,-294],[309.25,95.5],[312.55,95.5],[316.61,123.9]])
    expect(staticBlock(x,z),x+','+z).toBe(false)
})
