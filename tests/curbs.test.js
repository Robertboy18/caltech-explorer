import { serviceYard } from '../src/world/grounds/parking'
import { inside } from '../src/gameplay/geo'
import { expect, test } from 'vitest'
import { edgeDistances, isStreet, refineCurbs } from '../src/world/grounds/streets'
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

test('diagonal asphalt and curb edges stay parallel through every pixel phase', () => {
  const w = 64
  for (const slope of [.36, -.72, 1]) {
    const mask = new Uint8Array(w*w*4)
    const edge = y => 32 + slope*(y-32)
    for (let y=0;y<w;y++) for (let x=0;x<w;x++) {
      let coverage = 0
      for (let j=0;j<32;j++)
        coverage += Math.max(0, Math.min(1, edge(y+(j+.5)/32-.5)-x+.5))
      mask[4*(y*w+x)+3] = Math.round(255*coverage/32)
    }
    const distances = edgeDistances(mask,w)
    for (let y=6;y<w-6;y++) for (const offset of [0,.23]) {
      const x = edge(y)+2*offset*Math.hypot(1,slope)
      const k = y*w+Math.floor(x)
      const value = distances[k]+(x%1)*(distances[k+1]-distances[k])
      expect(Math.abs((value-128)/127-offset)).toBeLessThan(.025)
    }
  }
})

test('Del Mar follows the surveyed diagonal despite noisy raster coverage', () => {
  const w=2200, distances=new Uint8Array(w*1100).fill(1)
  const a=[233.98,-411.17], b=[350.02,-445.03]
  const slope=(b[1]-a[1])/(b[0]-a[0])
  const sample=[]
  for(let i=480;i<690;i++){
    const z=a[1]+((i+.5)/2-a[0])*slope
    const j=Math.floor(z*2)
    const k=(j+1900)*w+i+1400
    const d=((j+.5)/2-z)/Math.hypot(1,slope)
    distances[k]=128+Math.round(127*d)+(i%2?17:-17)
    sample.push([k,d])
  }
  refineCurbs(distances,w,[['Road',[a,b,[300,-450]]]])
  for(const [k,d] of sample) expect((distances[k]-128)/127).toBeCloseTo(d,2)
})

test('Facilities asphalt joins the service lanes without covering planting islands', () => {
  const yard = serviceYard(data.surfaces)
  for (const [x,z] of [[135,-186],[140,-136],[164,-116],[164,-103],[201,-157],[215,-141]])
    expect(inside(yard,x,z)).toBe(true)
  for (const [x,z] of [[171,-133],[181,-132],[191,-133],[209,-155],[125,-144]])
    expect(inside(yard,x,z)).toBe(false)
})
