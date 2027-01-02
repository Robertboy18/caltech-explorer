import { afterEach, expect, test, vi } from 'vitest'
import { roomKit } from '../src/interiors/roomKit'
import { gardenWindow } from '../src/interiors/roomDetails'
import { fleming, lloyd } from '../src/world/houses/houseRooms'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

test.each([
  ['057', fleming, 5.9, 11.2, 5.7, 10, 2],
  ['054', lloyd, 4.85, 5.8, 3.46, 2, 1],
])('%s shares one continuous court per wall and releases it on leaving', (code, build, w, d, h, count, walls) => {
  stubRoomCanvas()
  const k = { ...roomKit(+code), code, w, d, h, dayPanes: [] }
  let releases
  try {
    build(k)
    expect(k.dayPanes).toHaveLength(count)
    const maps = new Set(k.dayPanes.map(p => p.material.map))
    expect(maps.size).toBe(walls)
    for (const a of k.dayPanes)
      for (const b of k.dayPanes) {
        expect(a.material.map === b.material.map).toBe(a.rotation.y === b.rotation.y)
      }
    releases = [...maps].map(map => vi.spyOn(map, 'dispose'))
    const keys = new Set(k.dayPanes.map(p => p.material.customProgramCacheKey()))
    expect(keys.size).toBe(1)
    gardenWindow(k, 0, 0, 0, 2, 0, 2, 1)
    expect(keys.has(k.dayPanes.at(-1).material.customProgramCacheKey())).toBe(false)
  } finally {
    k.dispose()
  }
  for (const release of releases) expect(release).toHaveBeenCalledTimes(1)
})

test('unregistered openings reuse diffuse glass only for the current visit', () => {
  stubRoomCanvas()
  const rooms = [1, 2].map(seed => ({ ...roomKit(seed), dayPanes: [] }))
  try {
    for (const room of rooms) {
      gardenWindow(room, 0, 1, 0, 2, 0, 2, 1)
      gardenWindow(room, 1, 0, Math.PI / 2, 3, 1, 2.5, 4)
      const [a, b] = room.dayPanes
      expect(a.material.map === b.material.map).toBe(true)
    }
    expect(rooms[0].dayPanes[0].material.map === rooms[1].dayPanes[0].material.map).toBe(false)
  } finally {
    rooms.forEach(room => room.dispose())
  }
})

// Atlas coordinates grow downwards. The wall ends at y=11. Anything
// painted below that line gets projected flat onto the courtyard paving.
test('Lloyd terrace rails stand on the paving and rise into the wall band', () => {
  stubRoomCanvas()
  const k = { ...roomKit(54), code:'054', w:4.85, d:5.8, h:3.46, dayPanes:[] }
  const ctx = document.createElement('canvas').getContext('2d')
  const path = vi.spyOn(Object.getPrototypeOf(ctx), 'bezierCurveTo')
  try {
    lloyd(k)
    const bends = path.mock.calls.filter(c => c[5] > 9 && c[5] < 13)
    expect(bends.length).toBeGreaterThan(0)
    for(const [,a,,b,,end] of bends) {
      expect(end).toBeLessThan(11)
      expect((end + 1.5 * (a + b)) / 4).toBeLessThan(10.3)
    }
  } finally {
    path.mockRestore()
    k.dispose()
  }
})

test('Fleming exit has a double glazed transom, clear approach and trimmed side walls', () => {
  stubRoomCanvas()
  const k = { ...roomKit(57), code:'057', w:5.9, d:11.2, h:5.7, dayPanes:[] }
  const box = vi.fn(k.box)
  try {
    const result = fleming({ ...k, box })
    expect(result.customDoor).toBe(true)
    for(const side of [-1, 1]) {
      expect(box.mock.calls.some(([x,y,z,w,h]) => x*side>0 && y>2.6 && z>11 && w>.8 && h<.15)).toBe(true)
      expect(box.mock.calls.some(([x,y]) => x*side>5.6 && y>1.3 && y<1.45)).toBe(true)
      expect(k.blocked(0.55*side,10.5)).toBe(false)
    }
  } finally {
    k.dispose()
  }
})

test('the repeating court atlas leaves no crown or tree shadow cut in half', () => {
  stubRoomCanvas()
  const k = { ...roomKit(57), code:'057', w:5.9, d:11.2, h:5.7, dayPanes:[] }
  const ctx = document.createElement('canvas').getContext('2d')
  const marks = vi.spyOn(Object.getPrototypeOf(ctx), 'ellipse')
  try {
    fleming(k)
    const edges = marks.mock.calls.filter(([x,,r]) => x-r<0 || x+r>48)
    expect(edges.length).toBe(0)
  } finally {
    marks.mockRestore()
    k.dispose()
  }
})

test('Fleming corner rails meet without overlapping and the exit sign sits on a case', () => {
  stubRoomCanvas()
  const w=5.9, d=11.2
  const k = { ...roomKit(57), code:'057', w, d, h:5.7, dayPanes:[] }
  const box = vi.fn(k.box), panel = vi.fn(k.panel)
  try {
    fleming({ ...k, box, panel })
    const caps = box.mock.calls.filter(([,y]) => y === 1.338)
    for (const side of [-1,1]) {
      const sideEnd = caps.find(([x,,z])=>x*side>w-.2 && z>10)
      const rear = caps.find(([x,,z])=>x*side<w-.2 && x*side>1 && z>11)
      const overlap = Math.min(
        sideEnd[2]+sideEnd[3]/2 - (rear[2]-rear[5]/2),
        Math.abs(rear[0])+rear[3]/2 - (Math.abs(sideEnd[0])-sideEnd[5]/2),
      )
      expect.soft(overlap).toBeCloseTo(0,4)
    }
    const [,height,z,width]=panel.mock.calls.find(([,y])=>y>3)
    const backing = box.mock.calls.find(([,y,,w]) => y===height && w>=width)
    expect(backing).toBeDefined()
    expect(backing[2]+backing[5]/2).toBeGreaterThanOrEqual(d)
    expect(backing[2]-backing[5]/2-z).toBeGreaterThan(0)
    expect(backing[2]-backing[5]/2-z).toBeLessThan(0.005)
  } finally {
    k.dispose()
  }
})
