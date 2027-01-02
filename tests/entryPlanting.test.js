import { test, expect } from 'vitest'
import { surfaces, entrySurfaces } from '../src/world/grounds/surfaces'
import data from '../public/data/campus.json'
import { inside } from '../src/engine/polygons'

function rectangles(atlas, finished = false) {
  const fills = []
  const ctx = new Proxy({}, {
    get(c, key) {
      if (key === 'fillRect') return (x, z, w, h) => fills.push({ color: c.fillStyle, x, z, w, h })
      return c[key] ?? (() => {})
    },
  })
  surfaces(ctx, data, atlas)
  if (!atlas && finished) entrySurfaces(ctx, false, data)
  return (x, z) => fills.findLast(b => x > b.x && x < b.x + b.w && z > b.z && z < b.z + b.h)
}

test('the map reaches the Guggenheim door between its two planting strips', () => {
  const at = rectangles(true)
  expect(at(69.45, 108.8)?.color).toBe('#fff9e9')
  expect(at(69.45, 108.8)?.w).toBeGreaterThan(2)
  expect(at(69.45, 108.8)?.w).toBeLessThan(4.5)
})

test('the third-base aisle is paved up to the backstop on both maps',()=>{
  for(const atlas of [true,false]) {
    // The 250 m campus fill has the same colour as the concrete.
    // Include the Facilities polygons that paint over it before
    // checking the strip on top of the field and planting bed.
    const plots=[]
    let rings
    const ctx=new Proxy({
      beginPath(){ rings=[] },
      moveTo(x,z){ rings.push([[x,z]]) },
      lineTo(x,z){ rings?.at(-1)?.push([x,z]) },
      fill(rule){
        if ((rule==='evenodd'||rule===undefined)&&rings?.length)
          plots.push({color:this.fillStyle,rings})
      },
      fillRect(x,z,w,h){
        plots.push({color:this.fillStyle,rings:[[[x,z],[x+w,z],[x+w,z+h],[x,z+h]]]})
      },
    },{get:(o,k)=>o[k]??(()=>{})})
    surfaces(ctx,data,atlas)
    if (!atlas) entrySurfaces(ctx,false,data)
    const at=(x,z)=>plots.findLast(p=>p.rings.filter(r=>inside(r,x,z)).length%2)
    const slab=atlas?'#fff9e9':'#e1d1bb'
    for(const z of [371.68,375.5,379.14]) {
      for(const x of [-203.73,-202.51]) expect(at(x,z)?.color).toBe(slab)
      expect(at(-201.67,z)?.color).not.toBe(slab)
      expect(at(-201.67,z)?.color).toBe('#76a34e')
    }
    expect(at(-203.23,383)?.color).not.toBe(slab)
    expect(at(-203.23,383)?.color).toBe('#648048')
    for(const u of [2.71,4.9,6.97]) {
      const x=-202.26+.70612*u, z=379.22+.70809*u
      for(const v of [1.23,2.19,3.11])
        expect(at(x-.70809*v,z+.70612*v)?.color).toBe(slab)
    }
  }
})

test('the two Alumni beds leave the pool gates and the west plaza paved',()=>{
  const path=(x,z)=>data.surfaces.some(([kind,ring,...holes])=>
    kind==='Path'&&inside(ring,x,z)&&!holes.some(h=>inside(h,x,z)))
  for(const atlas of [false,true]) {
    const at=rectangles(atlas,true)
    for(const x of [-110,-112.17,-115,-119.34,-126,-139,-151,-166.9]) {
      expect(at(x,414.34)?.color,String(x)).toBe('#648048')
      expect(path(x,413.54)).toBe(true)
      expect(at(x,413.54)).toBeDefined()
      expect(at(x,413.54).color).not.toBe('#648048')
    }
    for(const x of [-172.1,-170.7,-117.04,-108.72]) {
      expect(at(x,414.34)).toBeDefined()
      expect(at(x,414.34).color).not.toBe('#648048')
    }
    for(const x of [-117.04,-170.7]) {
      expect(path(x,413.66)).toBe(true)
      for (let z=413.77;z<=414.87;z+=.1) {
        const p=at(x,z)
        expect(p.color).toBe(atlas?'#fff9e9':'#e1d1bb')
        expect(p.w).toBeGreaterThan(1.35)
        expect(p.w).toBeLessThan(5)
      }
    }
  }
})

test('P3 paving meets the east fence and both stair landings', () => {
  for (const atlas of [true,false]) {
    const at=rectangles(atlas,true)
    for (const x of [-59.52,-55.81,-53.05])
      expect(at(x,284.3)?.color).toBe(atlas?'#fff9e9':'#e1d1bb')
  }
})

test('both trees on the Bechtel approach are in beds away from the gate walk', () => {
  const at = rectangles(true)
  for (const [x,z] of [[65.91, -273.19],[67.06, -269.1]]) {
    expect(at(x,z)?.color).toBe('#648048')
    expect(at(x,z)?.x).toBeGreaterThan(63)
    expect(at(x,z)?.x + at(x,z)?.w).toBeLessThan(70)
    expect(at(61.24,z)?.color).toBe('#fff9e9')
  }
})

test('pale concrete and terra-cotta inlays begin inside the Avery arcade', () => {
  const at = rectangles(false)
  expect(at(155.85,-275.5)?.color).toBe('#a67357')
  expect(at(155.85,-281)?.color).toBe('#d6c8b6')
  expect(at(158.36,-282.7)?.color).toBe('#a2543d')
  expect(at(153.12,-286.5)?.color).toBe('#a2543d')
  const atlas = rectangles(true)
  for (const x of [153.12,155.85,158.36]) expect(atlas(x,-286.5)?.color).toBe('#fff9e9')
})

test.each([true,false])('the Page lawn stays visible where path 1193 covers bed 84 (atlas=%s)', atlas => {
  let corners=[], drawn=[], rects=[]
  const ctx=new Proxy({},{
    get(c,key) {
      if (key==='fillRect') return (x,z,w,h)=>rects.push({ x,z,w,h, color:c.fillStyle })
      if (key==='beginPath') return ()=>{corners=[]}
      if (key==='lineTo'||key==='moveTo') return (x,z)=>corners.push([x,z])
      if (key==='fill') return ()=>drawn.push([corners,c.fillStyle])
      return c[key]??(()=>{})
    }
  })
  surfaces(ctx,data,atlas)
  const [bed,path]=[84,1193].map(i=>JSON.stringify(data.surfaces[i][1]))
  if (!atlas) {
    expect(drawn.findLastIndex(([ring])=>JSON.stringify(ring)===bed))
      .toBeLessThan(drawn.findIndex(([ring])=>JSON.stringify(ring)===path))
    entrySurfaces(ctx,false,data)
  }
  const last=drawn.findLastIndex(([ring])=>JSON.stringify(ring)===bed)
  expect(last).toBeGreaterThan(drawn.findIndex(([ring])=>JSON.stringify(ring)===path))
  expect(drawn[last][1]).toBe('#83a755')
  for(const x of [175.31,176.66,178.32]) for (const z of [61.96,62.87,63.14]) {
    expect(rects.findLast(r=>x>r.x && x<r.x+r.w && z>r.z && z<r.z+r.h)?.color)
      .toBe(atlas ? '#fff9e9' : '#e1d1bb')
  }
})

test.each([true, false])('Broad lawn reaches the shaded tables but both paths stay paved (atlas=%s)', atlas => {
  const at = rectangles(atlas, true)
  const pavement = atlas ? '#fff9e9' : '#e1d1bb'
  for (const x of [-161.7, -157, -151]) {
    expect(at(x, -237)?.color).toBe('#83a755')
    expect(at(x, -235.05)?.color).toBe(pavement)
  }
  for (const x of [-165.22, -148.82]) {
    for (const z of [-244, -239.42, -236.3]) expect(at(x, z)?.color).toBe(pavement)
  }
})

test('bed 347 keeps its original sampling mask before the final grass pass', () => {
  const sample = rectangles(false)
  for (const x of [-161.7, -157, -151]) {
    for (const z of [-238.8, -237, -235.85]) expect(sample(x,z)?.color).toBe('#e1d1bb')
    expect(sample(x,-240)?.color).toBe('#83a755')
  }
})

test.each([true, false])('light paving carries around the Merkin bin and the raised planter (atlas=%s)', atlas => {
  const at = rectangles(atlas, true)
  const stone = atlas ? '#fff9e9' : '#e1d1bb'
  for (const [x, z] of [[-120.68,85.67],[-120.68,81.39],[-124.8,86.36]]) {
    expect(at(x, z)?.color).toBe(stone)
  }
  expect(at(-127.94,81.06)?.color).toBe(atlas ? '#fff9e9' : '#b86854')
})

test.each([true,false])('the east end of the Mall is a lawn between two pale walks (atlas=%s)',atlas=>{
 const at=rectangles(atlas,true)
 const path=atlas?'#fff9e9':'#e1d1bb'
 for(const [x,z] of [[-110,84],[-116,82],[-111,88.9],[-106.5,99.45]]) expect(at(x,z)?.color).toBe(path)
 for(const [x,z] of [[-119,95],[-115,101],[-112,92]]) expect(at(x,z)?.color).toBe('#83a755')
})

test.each([true,false])('the annex planting leaves both long aisles and the cross walk clear (atlas=%s)',atlas=>{
 const at=rectangles(atlas,true)
 const paving=atlas?'#fff9e9':'#e1d1bb'
 for(const z of [5,14,21]) {
   expect(at(-76.47,z)?.color).toBe(atlas?'#ab835d':'#90684d')
   for (const x of [-71,-81.4]) expect(at(x,z)?.color).toBe(paving)
 }
 for(const x of [-84,-68]) expect(at(x,9.78)?.color).toBe(paving)
})

test.each([true,false])('Bridge shade occupies a short paved recess facing the walk (atlas=%s)',atlas=>{
 const at=rectangles(atlas,true)
 for(const [x,z] of [[-120.35,151.98],[-118.15,152.10],[-118.15,153.41]])expect(at(x,z)?.color).toBe(atlas?'#fff9e9':'#e1d1bb')
 for(const [x,z] of [[-120,146.65],[-133.8,146]])expect(at(x,z)?.color).toBe(atlas?'#ab835d':'#90684d')
})
