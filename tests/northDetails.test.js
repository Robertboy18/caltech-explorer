import { expect, test } from 'vitest'
import { yardBarrier } from '../src/world/north/northHolliston'
import { carportOpen, delMarBarrier } from '../src/world/delmar/delMar'
import { northWalkBarrier } from '../src/world/chen/chen'

test('both fenced yards stop pedestrians and clear flying players above equipment',()=>{
  for(const [x,z] of [[173,-147],[187.4,-146],[181,-144],[181,-148.95],[204.5,-152],[208,-169.13],[210,-153]]){
    expect(yardBarrier(x,z,0,.22)).toBe(true)
    expect(yardBarrier(x,z,12,.22)).toBe(false)
  }
  expect(yardBarrier(210,-153,2.01,.22)).toBe(false)
  expect(yardBarrier(178,-147,9,.22)).toBe(true)
  expect(yardBarrier(202,-167,0,.22)).toBe(false)
})

test('the Del Mar carport has open stalls, solid piers and an upper story',()=>{
  expect(carportOpen(-97,-319,0)).toBe(true)
  expect(carportOpen(-94,-317.75,0)).toBe(false)
  expect(carportOpen(-97,-319,4)).toBe(false)
  expect(delMarBarrier(-90,-314,0,.22)).toBe(true)
  expect(delMarBarrier(-77,-314,0,.22)).toBe(false)
})

test('Chen seating leaves a route around the bend',()=>{
  expect(northWalkBarrier(-166.2,-323.4,2,.22)).toBe(true)
  for(let i=0;i<=50;i++)
    expect(northWalkBarrier(-162.24-4.85*i/50,-337.11-5.57*i/50,0,.52)).toBe(false)
  expect(northWalkBarrier(-144.6,-330.95,2,.22)).toBe(true)
  for(let i=0;i<=100;i++){
    const x=-136.91-25.33*i/100,z=-323.32-13.79*i/100
    expect(northWalkBarrier(x,z,0,.52)).toBe(false)
  }
  expect(northWalkBarrier(-122.6,-323.72,2,.22)).toBe(true)
  expect(northWalkBarrier(-118.95,-329.73,0,.22)).toBe(true)
  for(let z=-335.72;z<=-325.51;z+=.1){
    const x=-117.83-(z+335.72)*5.44/10.21
    expect(northWalkBarrier(x,z,0,.52)).toBe(false)
  }
})
