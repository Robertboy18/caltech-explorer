import {test,expect,vi} from 'vitest'
import {frameHud} from '../src/ui/frameHud'
import {deferredGuide} from '../src/engine/deferredGuide'

test('defer allocating constellation geometry until requested and hide it once when the sun rises',()=>{
  const render=vi.fn(), create=vi.fn(()=>render)
  const show=deferredGuide(create)
  const camera={}, options={names:true}, mags=[]
  show(camera,options,false,mags)
  show(camera,{},true,mags)
  expect(create).not.toHaveBeenCalled()
  show(camera,options,true,mags)
  show(camera,options,false,mags)
  show(camera,options,false,mags)
  expect(render).toHaveBeenCalledTimes(2)
  expect(render).toHaveBeenLastCalledWith(camera,options,false,mags)
  show(camera,options,true,mags)
  expect(create).toHaveBeenCalledOnce()
})

test('idle compass and clock do no repeated work until a turn or minute change',()=>{
  const clock=vi.fn(ms=>String(ms)), icon=vi.fn(name=>name)
  const time={setAttribute:vi.fn()}, set=vi.fn()
  const hud=frameHud(time,{style:{set transform(value){set(value)}}},clock,icon)
  for(let i=0;i<120;i++) hud(i,0,3,0)
  expect(clock).toHaveBeenCalledOnce()
  expect(set).toHaveBeenCalledOnce()
  hud(60000,1,-2,Math.PI/4)
  expect(set).toHaveBeenLastCalledWith('translateX(-57px)')
  expect(time.innerHTML).toBe('moon60000down')
  expect(time.setAttribute).toHaveBeenLastCalledWith('aria-label','Sky and time, 60000')
  hud(0,0,3,0)
  expect(time.innerHTML).toBe('sun0down')
})
