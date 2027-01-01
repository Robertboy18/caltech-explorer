import { describe, it, expect } from 'vitest'
import { streetGardens } from '../src/world/wilson/wilsonLabs'

const red='#a9533d'
// Uneven enough that a level strip would miss the expected heights.
const grade=(x,z)=>.01*x+.03*z+.004*z*z

// Accepts any builder call, so the real streetGardens runs while boxes are kept.
function recorder(){
  const boxes=[]
  const stub=new Proxy(function(){},{
    get:(_,key)=>key===Symbol.toPrimitive?()=>0:stub,
    apply:()=>stub,
  })
  const b=new Proxy({box:(...args)=>boxes.push(args)},{
    get:(target,key)=>key in target?target[key]:stub,
  })
  return {b,boxes}
}

function trim(){
  const {b,boxes}=recorder()
  streetGardens(b,grade)
  return boxes.filter(args=>args[6]===red).map(([x,y,z,w,h,d,,,,rx])=>{
    const dz=Math.cos(rx)*d/2, dy=-Math.sin(rx)*d/2
    return {x,w,h,ends:[[z-dz,y-dy],[z+dz,y+dy]]}
  })
}

function expectRun(pieces,from,to){
  expect(pieces.length).toBeGreaterThan(0)
  expect(pieces[0].ends[0][0]).toBeCloseTo(from)
  expect(pieces.at(-1).ends[1][0]).toBeCloseTo(to)
  for(let j=1;j<pieces.length;j++)
    expect(pieces[j].ends[0][0]).toBeCloseTo(pieces[j-1].ends[1][0])
}

describe('Spalding base trim',()=>{
  it('runs along the landing face and the south hedge foot only',()=>{
    const pieces=trim()
    const landing=pieces.filter(p=>p.x<103.7), foot=pieces.filter(p=>p.x>103.7)
    expectRun(landing,5.18,11.78)
    expectRun(foot,14.26,15.46)
  })

  it('stays thin, proud of each face and short of the cycle line',()=>{
    for(const p of trim()){
      const face=p.x<103.7?103.595:103.81
      expect(p.x+p.w/2).toBeGreaterThan(face)
      expect(p.x-p.w/2).toBeLessThanOrEqual(face+.001)
      expect(p.x+p.w/2).toBeLessThan(107)
      expect(p.h).toBeCloseTo(.07)
    }
  })

  it('follows grade at .15 to .22m',()=>{
    for(const {x,h,ends} of trim())for(const [z,y] of ends){
      expect(y-h/2-grade(x,z)).toBeCloseTo(.15)
      expect(y+h/2-grade(x,z)).toBeCloseTo(.22)
    }
  })
})
