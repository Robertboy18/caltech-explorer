import { expect, test } from 'vitest'
import { handle, enter, lobby } from '../rooms/state'
import { packPose, validCommand } from '../src/together/protocol'
import { flightTrace } from '../src/together/flightTrace'
import { grid, walk } from './terrainFixture'
import { buildingIndex, move } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightBlocked } from '../src/gameplay/navigation'
import campus from '../public/data/campus.json'

const buildings = structuredClone(campus.buildings.filter(b => ['014','057'].includes(b.code)))
for (const b of buildings) placeBuilding(b,grid.elevation)
const at = buildingIndex(buildings)
const eye = (x,z) => walk(x,z)+3
const flight = (x,z,yaw) => packPose({x,z,y:eye(x,z),yaw,pitch:0,room:'',mode:1})
const cm = ({x,y,z}) => [x,y,z].map(v=>Math.round(v*100))
function send(a,b,via) {
  const key=crypto.randomUUID()
  const s=lobby(key,0)
  const p=enter(s,key,null,0)
  const first = handle(s,p,{type:'move',seq:1,pose:a,jump:true},0)
  expect(first?.event?.type).toBe('move')
  const m={type:'move',seq:2,pose:b,jump:false,via}
  return handle(s,p,m,100)?.event
}

test.each([
  ['Fleming',[168.35,104.96],[168.35,105.74],[169.12,106.52]],
  ['Bechtel',[74.28,-337.55],[74.28,-336.51],[74.80,-335.99]],
])('%s accepts the actual turn without accepting the straight shortcut',(name,start,corner,end)=>{
  const a=flight(...start,2.36), b=flight(...end,2.36)
  expect(send(a,b)?.type).toBe('correct')
  expect(send(a,b,[cm(flight(...corner,2.36))])).toMatchObject({type:'move',pose:b})
})

test('the full path must fit the same horizontal and vertical speed budget',()=>{
  const a=flight(173.3,102.8,2.36),b=flight(173.3,103.1,2.36)
  for(const via of [
    [[17330,150,10680]], // passes through a wall on the way to the bend
    [[15900,130,10280]], // long loop with a small final displacement
    [[17330,1600,10280]], // large climb followed by a descent
  ]) expect(send(a,b,via)?.type).toBe('correct')
})

test('only a short list of packed outdoor flight samples can accompany a move',()=>{
  const a=flight(173.3,102.8,2.36)
  const m={type:'move',pose:a,seq:1,via:[cm(a)]}
  expect(validCommand(m)).toBe(true)
  for (const via of [null,1,true,[],[{}],[[1,2]],[[1,2,3,4]],[[1,'2',3]],
    [[NaN,0,0]],[[0,Infinity,0]],[[0,0,1.5]],[[0,56000,0]],[[0,-5001,0]],
    [[60001,0,0]],[[0,0,-60001]],Array(9).fill(cm(a))])
    expect(validCommand({...m,via})).toBe(false)
  expect(validCommand({...m,jump:true})).toBe(false)
  for (const mode of [0,2]) expect(validCommand({...m,pose:{...a,mode}})).toBe(false)
})

test.each([[168.35,104.96],[74.28,-337.55]])(
  'six frames of sliding at %f,%f preserve the bend and cost no extra messages',(x,z)=>{
    const trace=flightTrace(), yaw=2.36, a=flight(x,z,yaw)
    const p={x,z}
    const blocked=(u,v)=>flightBlocked(at,()=>false,walk,u,v,eye(u,v))
    for(let i=0;i<6;i++) {
      move(p,22/60*Math.sin(yaw),-22/60*Math.cos(yaw),blocked)
      if(i<5) trace.record(a,flight(p.x,p.z,yaw))
    }
    const b=flight(p.x,p.z,yaw)
    const via=trace.turns(a,b)
    expect(via?.length).toBeGreaterThan(0)
    expect(via.length).toBeLessThan(4)
    expect(send(a,b)?.type).toBe('correct')
    expect(send(a,b,via)).toMatchObject({type:'move',pose:b})
    expect(trace.turns(b,a)).toBeUndefined()
  },
)

test('unchanged or straight flight sends no extra payload and traces never span a correction',()=>{
  const trace=flightTrace()
  const a=flight(173.3,102.8,0)
  for(let i=0;i<=25;i++) trace.record(a,{...a,x:a.x+.1*i})
  expect(trace.turns(a,{...a,x:a.x+3})).toBeUndefined()
  trace.record(a,{...a,z:103})
  expect(trace.turns({...a},a)).toBeUndefined()
  expect(trace.turns(a,{...a,mode:0})).toBeUndefined()
})

test('long frames retain a bounded trace even with a direction change every sample',()=>{
  const trace=flightTrace()
  const a=flight(173.3,102.8,0)
  for(let i=0;i<80;i++) trace.record(a,{...a,x:a.x+.02*i,z:a.z+.2*(i%2)})
  const via=trace.turns(a,{...a,x:a.x+1.6})
  expect(via.length).toBeLessThanOrEqual(8)
  expect(validCommand({type:'move',seq:4,pose:a,via})).toBe(true)
})

test.each([[168.03,105.24,22],[74.07,-337.548,44]])(
  'a slide at 30 fps at %f,%f retains bends between rendered frames',(x,z,speed)=>{
    const trace=flightTrace(), yaw=1.92, a=flight(x,z,yaw)
    const p={x,z}
    const blocked=(u,v)=>flightBlocked(at,()=>false,walk,u,v,eye(u,v))
    let samples=0
    const record=({x,z})=>{ trace.record(a,flight(x,z,yaw)); samples++ }
    for(let i=0;i<3;i++) {
      move(p,speed/30*Math.sin(yaw),-speed/30*Math.cos(yaw),blocked,true,.38,record)
      if (i<2) trace.record(a,flight(p.x,p.z,yaw))
    }
    const b=flight(p.x,p.z,yaw)
    expect(send(a,b,trace.turns(a,b))).toMatchObject({type:'move',pose:b})
    expect(samples).toBeGreaterThan(0)
  },
)
