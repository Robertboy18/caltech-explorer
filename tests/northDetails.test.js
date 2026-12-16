import { expect, test } from 'vitest'
import { yardBarrier } from '../src/northHolliston'
import { carportOpen, delMarBarrier } from '../src/delMar'
import { northWalkBarrier } from '../src/chen'

test('both fenced yards stop pedestrians and clear flying players above equipment',()=>{
  for(const [x,z] of [[173,-147],[187.4,-146],[181,-144],[181,-148.95],[202,-163]]){
    expect(yardBarrier(x,z,0,.22)).toBe(true)
    expect(yardBarrier(x,z,12,.22)).toBe(false)
  }
  expect(yardBarrier(178,-147,9,.22)).toBe(true)
  expect(yardBarrier(202,-161.9,0,.22)).toBe(false)
})

test('the Del Mar carport has open stalls, solid piers and an upper story',()=>{
  expect(carportOpen(-97,-319,0)).toBe(true)
  expect(carportOpen(-94,-317.75,0)).toBe(false)
  expect(carportOpen(-97,-319,4)).toBe(false)
  expect(delMarBarrier(-90,-314,0,.22)).toBe(true)
  expect(delMarBarrier(-77,-314,0,.22)).toBe(false)
})

test('Chen seating leaves a route around the bend',()=>{
  expect(northWalkBarrier(-122.6,-323.72,2,.22)).toBe(true)
  expect(northWalkBarrier(-118.95,-329.73,0,.22)).toBe(true)
  for(let z=-335.72;z<=-325.51;z+=.1){
    const x=-117.83-(z+335.72)*5.44/10.21
    expect(northWalkBarrier(x,z,0,.52)).toBe(false)
  }
})
