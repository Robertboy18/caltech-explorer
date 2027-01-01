import { expect, test } from 'vitest'
import * as T from 'three'
import { photographicLight } from '../src/engine/light'
import { reflector } from '../src/engine/reflections'

// A renderer that records the order of passes and, like Three, calls
// onBeforeRender for the mirrors while it draws the scene.
function stage({ x = 0 } = {}) {
  const log = []
  let target = null,
    depth = 0
  const renderer = {
    capabilities: { maxSamples: 4 },
    shadowMap: { needsUpdate: false },
    getDrawingBufferSize: (v) => v.set(800, 600),
    getRenderTarget: () => target,
    setRenderTarget: (t) => (target = t),
    render(scene, cam) {
      if (!scene.isScene) return
      log.push('view' + (depth ? ' nested' : ''))
      depth++
      for (const o of scene.children) if (o.isReflector) o.onBeforeRender(renderer, scene, cam)
      depth--
      log.push('view done')
    },
  }
  const scene = new T.Scene()
  const mirror = new T.Mesh(new T.PlaneGeometry(4, 4))
  mirror.isReflector = true
  mirror.position.set(x, 0, -10)
  mirror.updateMatrixWorld()
  mirror.onBeforeRender = () => log.push(`reflect ${depth ? 'inside' : 'ahead'} ${target ? 'target' : 'screen'}`)
  scene.add(mirror)
  reflector(scene, mirror)
  const cam = new T.PerspectiveCamera(60, 4 / 3, 0.1, 100)
  cam.updateMatrixWorld()
  return { log, renderer, scene, mirror, cam, draw: photographicLight(renderer) }
}

test('a pool in view is reflected before the view, not from inside it', () => {
  const { log, scene, cam, draw } = stage()
  draw(scene, cam, false)
  expect(log).toEqual(['reflect ahead target', 'view', 'view done'])
  log.length = 0
  draw(scene, cam, false)
  expect(log).toEqual(['reflect ahead target', 'view', 'view done'])
})

test('a pool outside the view or hidden is not reflected ahead', () => {
  const far = stage({ x: 90 })
  far.draw(far.scene, far.cam, false)
  expect(far.log.filter((s) => s.includes('ahead'))).toEqual([])
  const hidden = stage()
  hidden.mirror.visible = false
  hidden.draw(hidden.scene, hidden.cam, false)
  expect(hidden.log.filter((s) => s.includes('ahead'))).toEqual([])
})

test('a shadow rebuild keeps the reflection inside the view, after the shadow map', () => {
  const { log, renderer, scene, cam, draw } = stage()
  renderer.shadowMap.needsUpdate = true
  draw(scene, cam, false)
  expect(log).toEqual(['view', 'reflect inside target', 'view done'])
})

test('other views still reflect for themselves', () => {
  const { log, renderer, scene, cam, draw } = stage()
  draw(scene, cam, false)
  log.length = 0
  // A window pass renders the campus directly, even with the same camera.
  renderer.render(scene, cam)
  expect(log).toEqual(['view', 'reflect inside screen', 'view done'])
})

test('only rooms with a baked light field ease the contact pass', () => {
  const {renderer,scene,draw,cam}=stage()
  const values=[]
  const render=renderer.render
  renderer.render=(o,c)=>{
    if(o.isScene) render(o,c)
    else values.push(o.material.uniforms.contactStrength?.value)
  }
  draw(scene,cam,false)
  scene.userData.roomLight=true
  draw(scene,cam,false)
  draw(scene,cam,true)
  scene.userData.roomLight=false
  draw(scene,cam,false)
  expect(values).toHaveLength(3)
  expect(values[0]).toBe(1)
  expect(values[1]).toBeGreaterThan(0)
  expect(values[1]).toBeLessThan(.7)
  expect(values[2]).toBe(1)
})
