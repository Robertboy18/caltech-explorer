import { expect, test } from 'vitest'
import { edgeDistances, isStreet } from '../src/streets'
import data from '../public/data/campus.json'

test('every class of motor street receives the same edge treatment', () => {
  const pedestrian = ['cycleway','footway','steps','pedestrian','path']
  for (const kind of new Set(data.paths.map(path=>path[2]))) {
    expect(isStreet(kind)).toBe(!pedestrian.includes(kind))
  }
})

test('a subpixel street boundary is recovered on both axes and both sides', () => {
  const w=16
  for(const horizontal of [true,false]) for(const side of [1,-1]) {
    const mask=new Uint8Array(w*w*4)
    for(let i=0;i<w*w;i++) {
      const delta=side*((horizontal?Math.floor(i/w):i%w)-8)
      mask[i*4+3]=delta===0?153:delta<0?255:0
    }
    const distances=edgeDistances(mask,w)
    const at = n => (distances[8*w+8+n*side*(horizontal?w:1)]-128)/127
    expect(at(0)).toBeCloseTo(-.05,2)
    expect(at(1)).toBeCloseTo(.45,2)
    expect(at(-1)).toBeCloseTo(-.55,2)
  }
})

test('a second nearby edge cannot turn asphalt into curb or fill a planting island', () => {
  const w=16
  const mask=new Uint8Array(w*w*4)
  for (let i=0;i<w*w;i++) {
    const x=i%w
    mask[4*i+3]=x===4 || x>=8 && x!==11 ? 255 : 0
  }
  const distances=edgeDistances(mask,w)
  for(let x=2;x<14;x++) {
    expect(distances[8*w+x]<128).toBe(mask[4*(8*w+x)+3]===255)
  }
})
