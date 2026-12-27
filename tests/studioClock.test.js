import {expect,test} from 'vitest'
import {director} from '../src/soundtrack/director'
import {tracks} from '../src/soundtrack/tracks'
import {theme} from '../src/soundtrack/theme'
import {span} from '../src/soundtrack/timing'
const order=['first-light','arcades-long','violet-hour','late-long']
const periods=['morning','day','evening','night']
for (const [i,period] of periods.entries()){
  test('a natural '+period+' boundary plays the next theme over the outgoing tail',()=>{
    const plan=director({tracks,fallback:theme,history:order})
    const ctx={period,speed:1,choice:'auto'}
    const first=plan.start(0,ctx)[0]
    expect(first.id).toBe(order[i])
    const t=tracks.find(t=>t.id===first.id)
    plan.ready(first.id,0)
    ctx.period=periods[(i+1)%4]
    const end=0.1+span(t)
    const [load]=plan.tick(end-28,ctx)
    expect(load.id).toBe(order[(i+1)%4])
    plan.ready(load.id,end-27)
    const events=plan.tick(end-2.9,ctx)
    const start=events.find(e=>e.type==='start')
    const leave=events.find(e=>e.type==='leave')
    expect(leave.to).toBeCloseTo(end)
    expect(start.at).toBeCloseTo(leave.from)
    expect(start.fadeIn).toBeCloseTo(t.bars?2.5:1.25)
  })
}
test('a deliberate clock jump waits for a steady sky and crosses on a bar',()=>{
  const plan=director({tracks,fallback:theme})
  const show={period:'day',choice:'auto',speed:1}
  const [load]=plan.start(0,show)
  plan.ready(load.id,0)
  show.period='night'
  expect(plan.tick(10,{...show,jumped:true})).toEqual([])
  expect(plan.tick(11,show)).toEqual([])
  const [next]=plan.tick(11.5,show)
  expect(next.id).toBe('late-long')
  const cmds=plan.ready(next.id,11.6)
  expect(cmds.find(e=>e.type==='start')).toMatchObject({at:12.6,fadeIn:2.5})
  expect(cmds.find(e=>e.type==='leave')).toMatchObject({from:12.6,to:15.1})
})
test('moving out of a regular morning selection still introduces Arcades',()=>{
 const plan=director({tracks,fallback:theme,random:()=>.65})
 const show={period:'morning',choice:'auto',speed:1}
 const started=[]
 function take(commands,now){
  for(const c of commands){
   if(c.type==='load')take(plan.ready(c.id,now),now)
   if(c.type==='start')started.push(c.id)
  }
 }
 take(plan.start(0,show),0)
 for(let n=.25;n<=120;n+=.25){
  if(n===110)show.period='day'
  take(plan.tick(n,{...show,jumped:n===110}),n)
 }
 expect(started[2]).toBe('arcades-long')
})
test('skip during the day-to-night overlap waits until a deck is available',()=>{
  const plan=director({tracks,fallback:theme})
  const show={period:'day',choice:'auto',speed:1}
  const [load]=plan.start(0,show)
  plan.ready(load.id,0)
  show.period='night'
  plan.tick(10,{...show,jumped:true})
  const [next]=plan.tick(11.5,show)
  const cmds=plan.ready(next.id,11.6)
  const [skip]=plan.skip(12.75)
  const switchNow=plan.ready(skip.id,12.85)
  expect(switchNow.find(c=>c.type==='start').at).toBeGreaterThanOrEqual(cmds.find(c=>c.type==='leave').to+.15)
})
