import { beforeEach, afterEach, test, expect, vi } from 'vitest'
import { stubRoomCanvas } from './roomCanvas'
import { interior } from '../src/interiors/interiors'
import { createWorld } from '../rooms/world'
import { acceptMove } from '../rooms/motion'
import { teammateLanding } from '../rooms/teleport'
import { packPose } from '../src/together/protocol'

beforeEach(stubRoomCanvas)
afterEach(()=>vi.unstubAllGlobals())

function arrivals(code, x, z, yaw, n, model) {
  const room = {world:createWorld(Date.UTC(2026,11,20,21)),players:[],carts:[]}
  const target = packPose({x,z,y:0,mode:0,yaw,pitch:0,room:code})
  for(let i=1;i<=n;i++){
    const visitor = {id:i}
    room.players.push(visitor)
    const {pose}=acceptMove(room,visitor,{...target},100,true)
    const tag=[code,x,z,yaw,i].join()
    expect(pose,tag).toBeTruthy()
    if(i===1) expect(pose).toEqual(target)
    for(const point of [pose,packPose(pose)]){
      if(model.blocked(point.x,point.z)) throw Error(tag+' put the visitor in furniture at '+point.x+','+point.z)
      for(const other of room.players.slice(0,-1))
        expect(Math.hypot(point.x-other.pose.x,point.z-other.pose.z),tag).toBeGreaterThanOrEqual(.58)
    }
    visitor.pose=packPose(pose)
  }
  return room
}

test.each([[-.10,-10.10,3.14],[-2.8,-11,1.57],[-.04,-4.24,3.14]])(
  'two café arrivals at %s, %s can both step away', (x,z,yaw)=>{
    const model=interior({code:'051',base:-1.36})
    try {
      const s=arrivals('051',x,z,yaw,2,model)
      for(const p of s.players) {
        const exit=Array.from({length:16},(_,i)=>i*Math.PI/8).some(t=>
          [1,2,3].every(j=>!model.blocked(p.pose.x+.05*j*Math.cos(t),p.pose.z+.05*j*Math.sin(t))))
        expect(exit).toBe(true)
      }
    }finally{ model.dispose() }
  })

test('a jump from the map misses the corner of the rotated Red Door chair',()=>{
  const model=interior({code:'051',base:-1.36})
  try {
    const s=arrivals('051',.91,-4.24,1.57,1,model)
    const guest={id:2, pose:{x:-11,z:103,y:0,room:'',yaw:0,pitch:0,mode:0}}
    s.players.push(guest)
    const at=teammateLanding(s,guest,s.players[0],2000)
    expect(at?.room).toBe('051')
    expect(model.blocked(at.x,at.z),[at.x,at.z].join()).toBe(false)
    expect(Math.hypot(at.x-.91,at.z+4.24)).toBeLessThan(2)
  } finally { model.dispose() }
})

test('eight visitors can arrive for coffee, get separated, and meet again on the floor',()=>{
  const model=interior({code:'051',base:-1.36})
  try{
    for (const [x,z] of [[-.10,-10.10],[-2.8,-11],[0,4.48],[3.1,-4.9],[.2,1.12]]){
      for (let j=0;j<12;j++) {
        const s=arrivals('051',x,z,j*Math.PI/6,8,model)
        const [a,b]=s.players
        a.pose={...a.pose,room:'',x:-25,z:-26}
        const point=teammateLanding(s,a,b,2000)
        expect(point,[x,z,j].join()).toBeTruthy()
        expect(point.room).toBe('051')
        expect(model.blocked(point.x,point.z)).toBe(false)
        expect(model.exitTo(point)).toBeFalsy()
      }
    }
  }finally{ model.dispose() }
})

test('a substitute arrival does not step out the north door',()=>{
  const model=interior({code:'051',base:-1.36})
  try {
    const room=arrivals('051',0,4.48,.84,2,model)
    expect(model.exitTo(room.players[1].pose)).toBeFalsy()
  }finally{ model.dispose() }
})

test('a party enters the accessible side of a closed utility partition',()=>{
  const model=interior({code:'014',level:4,base:0})
  try {
    const room=arrivals('014-4',-.2,.26,.39,6,model)
    for(const {pose} of room.players) expect(pose.x>.1&&pose.z>.884).toBe(false)
  }finally{ model.dispose() }
})

test('all eight visitors can enter the four-bedroom suite together',()=>{
  const model=interior({code:'014',level:5,base:0})
  try {
    for(let i=0;i<12;i++){
      const {x,z,yaw}=model.spawn
      const room=arrivals('014-5',x,z,yaw+Math.PI*i/24,8,model)
      for(const {pose} of room.players) expect(model.leaveAt?.(pose)).toBeFalsy()
    }
  }finally{ model.dispose() }
})

test('a crowded club room keeps all eight visitors inside',()=>{
  const model=interior({code:'051',level:7,base:0})
  try {
    const {x,z,yaw=0}=model.spawn
    const room=arrivals('051-7',x,z,yaw+Math.PI/12,8,model)
    for(const {pose} of room.players) expect(model.leaveAt(pose)).toBe(false)
  }finally{ model.dispose() }
})
