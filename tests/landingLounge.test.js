import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Raycaster, Vector3 } from 'three'
import { campusRoom } from '../src/interiors/campusRooms'
import { roomKit } from '../src/interiors/roomKit'
import { hameetmanSpaces } from '../src/world/hameetman/hameetmanRooms'
import { stubRoomCanvas } from './roomCanvas'

beforeEach(stubRoomCanvas)
afterEach(() => vi.unstubAllGlobals())

test('the landing looks into a framed conference room beside a clear exit', () => {
  const [, w, d, h, build] = hameetmanSpaces[9]
  const kit = { ...roomKit(31466), w, d, h, dayPanes: [] }
  const panes = [], frame = [], fixture = kit.fixture
  kit.fixture = (x, z, yaw) => {
    const f = fixture(x, z, yaw)
    if (z !== d) return f
    const { box, panel } = f
    f.box = (...part) => {
      frame.push({ x: x - part[0], width: part[3], height: part[4], material: part[7] })
      return box(...part)
    }
    f.panel = (...part) => {
      const pane = panel(...part)
      panes.push(pane)
      return pane
    }
    return f
  }
  try {
    build(kit)
    expect(panes).toHaveLength(1)
    const [pane] = panes
    expect(pane.position.z).toBeGreaterThan(d - .1)
    expect(pane.position.z).toBeLessThan(d)
    expect(pane.geometry.parameters.height).toBeGreaterThan(2.5)
    // The room beyond is lit indoors, so it must not follow the daylight.
    expect(kit.dayPanes).not.toContain(pane)
    const parts = [...frame, { x: pane.position.x, width: pane.geometry.parameters.width }]
    for (const { x, width } of parts) {
      expect(x - width / 2).toBeGreaterThan(1.299)
      expect(x + width / 2).toBeLessThan(w + .001)
    }
    expect(frame.filter(p => p.material === 'metal' && p.height > 2.5)).toHaveLength(4)
    expect(frame.filter(p => p.material === 'glass')).toHaveLength(1)
    // The view adds no obstacle along the wall or through the exit.
    for (let x = -.5; x < w - .35; x += .1) expect(kit.blocked(x, d - .4)).toBe(false)
  } finally {
    kit.dispose()
  }
})

test('the glass gives the furniture depth from both sides and keeps visitors on the landing', () => {
  const [, , d] = hameetmanSpaces[9]
  const room = campusRoom('051',9)
  try {
    room.scene.updateMatrixWorld()
    const depth = (x,y,slope=0) => {
      const ray = new Raycaster(new Vector3(x,y,d-.51),new Vector3(slope,0,1).normalize())
      const items = ray.intersectObject(room.scene,true)
      return items.find(({object})=>object.isMesh && !object.material.transparent)?.point.z - d
    }
    // Two sight lines through the same three panes. The opposite wall
    // is behind the table and the wall next to the door stays opaque.
    expect(depth(.74,1.56)).toBeLessThan(.12)
    for (const [x,slope] of [[1.81,.06],[3.86,-.08]]) {
      const table = depth(x,.756,slope), wall = depth(x,1.54,slope)
      expect(table).toBeGreaterThan(1)
      expect(wall).toBeGreaterThan(table + 1)
      expect(wall).toBeLessThan(10)
      expect(room.blocked(x,d-.19)).toBe(true)
      expect(room.blocked(x,d-.5)).toBe(false)
    }
  } finally {
    room.dispose()
  }
})

test('the conference view keeps all eight dark side seats without making them interactive', () => {
  const [,w,d,h,build] = hameetmanSpaces[9]
  const kit = { ...roomKit(31466), w, d, h, dayPanes: [] }
  const parts = [], fixture = kit.fixture
  kit.fixture = (x,z,yaw) => {
    const f = fixture(x,z,yaw)
    if(z<=d) return f
    const box = f.box
    f.box = (...a) => { parts.push(a); return box(...a) }
    return f
  }
  try {
    build(kit)
    const backs = parts.filter(([x,y,,width,height,,,finish]) =>
      x < -4 && y > .6 && height > .25 && width < .6 && finish === 'upholstery')
    expect(backs).toHaveLength(8)
    const cushions = parts.filter(([,y,,,,,,finish])=>finish==='upholstery' && y<.55)
    expect(cushions).toHaveLength(24)
    for (const [x,y,z,,h] of cushions) {
      const base = parts.filter(([u,,v,,,,,finish])=>finish==='metal' && Math.hypot(x-u,z-v)<.22)
      expect(base.some(([,mid,,,height])=>mid-height/2<=.004)).toBe(true)
      const back = parts.find(([u,b,v,,,,,finish])=>finish==='upholstery' && b>.6 && Math.hypot(x-u,z-v)<.31)
      expect(back[1]-Math.cos(back[9])*back[4]/2).toBeLessThanOrEqual(y+h/2)
    }
    expect(kit.seats).toHaveLength(2)
  } finally { kit.dispose() }
})
