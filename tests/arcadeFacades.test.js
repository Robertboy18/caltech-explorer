import { expect, test } from 'vitest'
import { facadeBay } from '../src/world/houses/facades'
import { streetFace } from '../src/world/wilson/wilsonLabs'
import { admissions } from '../src/world/other/admissions'
import { labFront, wellBarrier } from '../src/world/other/labCourt'

function geometry(x){
  const planes=[], boxes=[], quads=[]
  return {
    planes, boxes, quads,
    b:{shape(){},quad:(...args)=>quads.push(args)},
    box:(...args)=>boxes.push(args),
    plane:(...args)=>planes.push(args),
    pos:(u,y,d)=>[x-u,y,127.31-d],
  }
}

test('the west lab windows clear Arms and the gallery roof',()=>{
  const {b,plane,box,pos,planes}=geometry(-89.66)
  facadeBay(b,{code:'033W',base:.1,h:11.55},17.17,plane,box,pos,()=>.5,()=>.9,1)
  const panes=planes.filter(p=>p[5]==='#333842')
  expect(panes.length).toBe(8)
  for(const [u,y,w,h] of panes){
    expect(pos(u+w,0,0)[0]).toBeGreaterThan(-104.53)
    expect(y+h+.1<4.8 || y+.1>5.32).toBe(true)
  }
})

test('six casement groups flank the arched Annex entrance',()=>{
  const {b,plane,box,pos,planes,quads}=geometry(-65.02)
  facadeBay(b,{code:'034',base:.9,h:4.6},24.64,plane,box,pos,()=>.5,()=>.9,0)
  expect(planes.filter(p=>p[5]==='#405155')).toHaveLength(6)
  const crown=Math.max(...quads.flatMap(q=>q.slice(0,4).map(p=>p[1])))
  expect(crown).toBeCloseTo(3.18)
})

test.each([['025',-104.55,37.77,9],['023',-162.05,49.99,13],['027',-212.15,108.15,27]])(
  '%s retains both upper rows and the documented stair bay profile',(code,x,len,count)=>{
    const {b,plane,box,pos,planes,boxes}=geometry(x)
    expect(labFront(b,{code,base:0,h:13},len,plane,box,pos)).toBe(true)
    const panes=planes.filter(p=>p[5]==='#526070')
    const triplets=code==='027'?5:code==='023'?3:0
    const lastPair = code==='027' ? 1 : 0
    expect(panes).toHaveLength(2*count+2*triplets+lastPair)
    const east = panes.filter(([u,y,w])=>u>len-len/count && y>8 && w<.6)
    expect(east).toHaveLength(code==='023' ? 3 : 2*lastPair)
    if (lastPair) {
      for (const [j, [u,y,w]] of east.entries()) {
        expect(y).toBeCloseTo(8.80)
        expect(w).toBeCloseTo(.48)
        expect(u+w/2).toBeCloseTo(len-len/count/2+(j ? .42 : -.42))
      }
    }
    expect(panes.filter(p=>p[2]<.6)).toHaveLength(3*triplets+2*lastPair)
    const deep = panes.filter(p=>p[4]>.6)
    const shafts = boxes.filter(([,y,,h])=>y-h/2<5 && y+h/2>14)
    if (code !== '027') {
      expect(deep).toHaveLength(2)
      expect(shafts).toHaveLength(1)
    } else {
      // Merkin's film shows narrow sashes under raised crowns, flush
      // to the wall. The projecting shaft belongs to the other two labs.
      expect(deep).toHaveLength(0)
      expect(shafts).toHaveLength(0)
      for (const bay of [7.5,20]) {
        const center = bay*len/count
        const pair = panes.filter(([u,,w])=>Math.abs(u+w/2-center)<.01)
        expect(pair.map(p=>Number(p[1].toFixed(2)))).toEqual([5.85,10.15])
        for (const [,,w,h,d] of pair) {
          expect(w).toBeCloseTo(.78)
          expect(h).toBeCloseTo(2.22)
          expect(d).toBeLessThan(.1)
        }
        expect(boxes.filter(([u,y,w,h,d,t])=>Math.abs(u-center)<.01 &&
          y+h/2>14.5 && w>4 && Math.abs(d+t/2)<.05)).toHaveLength(1)
      }
    }
  })

test.each([
  ['034',4,14.22,148.75,0,4],
  ['033W',0,39.07,166.38,-1,0],
  ['033E',7,39.07,127.29,1,0],
  ['034',3,5.64,143.12,1,0],
])('%s edge %i limits courtyard casements to the south Annex face', (code,edge,len,z,direction,count)=>{
  const {b,plane,box,planes}=geometry(0)
  const pos=(u,y,d)=>[-77+d,y,z+direction*u]
  facadeBay(b,{code,base:.9,h:code==='034'?4.6:11.55},len,plane,box,pos,()=>.5,()=>.9,edge)
  const panes=planes.filter(p=>p[5]==='#405155')
  expect(panes).toHaveLength(count)
  for(const [u,,w,h] of panes){
    expect(w).toBeGreaterThan(2.2)
    expect(h).toBe(1.68)
    expect(pos(u+w/2,0,0)[2]).toBeGreaterThan(144)
  }
})

test.each([['033W',0,-89.5],['033E',7,-65.1]])(
  '%s courtyard ground floor repeats the narrow upper sash pattern',(code,edge,x)=>{
    const {b,plane,box,planes}=geometry(x)
    facadeBay(b,{code,base:.1,h:11.55},39.07,plane,box,(u,y,d)=>[x,y,150+u],()=>.5,()=>.1,edge)
    const panes=planes.filter(p=>p[5]==='#333842')
    const ground=panes.filter(p=>p[1]<3.85)
    expect(ground).toHaveLength(13)
    for(const [u,v,w,h] of ground){
      expect(v).toBeGreaterThan(.69)
      expect(panes.some(([a,y,width,height])=>a===u && y>4 && width===w && height===h)).toBe(true)
      expect(planes.filter(([a,y,width,,,color])=>a===u && y>v && y<v+h && width===w && color==='#e6ddca')).toHaveLength(3)
    }
  })

test.each([['023',10,111.01,16.46],['027',0,56.31,21.55]])(
  '%s Wilson steps have two door leaves and matching handles',(code,i,z,len)=>{
    const {b,plane,box,boxes}=geometry(0)
    const pos=(u,y,d)=>[-212-d,y,z+u]
    streetFace({...b,box(){}},{code,base:0,h:13},i,len,plane,box,pos,()=>0)
    const leaves=boxes.filter(p=>p[6]==='#70422d')
    expect(leaves).toHaveLength(2)
    expect(leaves[1][0]-leaves[0][0]).toBeGreaterThan(leaves[0][2])
    expect(boxes.filter(p=>p[6]==='#e2b567')).toHaveLength(2)
    if(code==='023'){
      // Line the leaves up with the middle stairs, clear of the two
      // inner piers of the three-opening gallery on Wilson.
      const center=z+(leaves[0][0]+leaves[1][0])/2
      expect(center).toBeCloseTo(117.88,1)
      for(const [u,,w] of leaves) for(const s of [-1,1])
        expect(wellBarrier(-216.12,z+u+s*w/2,0,.23)).toBe(false)
      expect(wellBarrier(-216.12,120.6,0,.23)).toBe(true)
    }
  })

test('admissions has four porch shafts and three separate dormer sills',()=>{
  const cylinders=[], boxes=[]
  admissions({cyl:(...args)=>cylinders.push(args),box:(...args)=>boxes.push(args),quad(){},tread(){}},()=>0)
  expect(cylinders.filter(p=>p[4]>2)).toHaveLength(4)
  expect(boxes.filter(p=>p[1]===6.69)).toHaveLength(3)
})
