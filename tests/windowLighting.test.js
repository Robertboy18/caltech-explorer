import { expect, test } from 'vitest'
import { hallScreen, facade } from '../src/world/kit/campus'
import { braun } from '../src/world/chemistry/chemistry'
import { downs } from '../src/world/other/downs'
import { reflects, isWindow } from '../src/materials/glazing'
import { windowGlow } from '../src/engine/lighting'

test('lab casements, South Houses and tinted bands use the window lighting path', () => {
  for (const color of [
    '#40505a', '#526070', '#405253', '#405155', '#626565', '#374955',
    '#333842', '#494b4e', '#182c50', '#243046', '#223353', '#794837',
  ]) expect(isWindow(reflects(color))).toBe(true)
  for (const color of ['#292527', '#333738', '#ab683c', '#f1f0e9'])
    expect(isWindow(reflects(color))).toBe(false)
})

test('both Caltech Hall screens keep each arched crown lit with its sash', () => {
  for (const angle of [0, Math.PI]) {
    const crowns = [], sashes = []
    const b = {
      box(x,y,z,w,h,d,color) {
        if (isWindow(reflects(color)) && y > 40)
          sashes.push(windowGlow(x,y,z,w,h))
      },
      quad(a,b,c,d,color,m,room) {
        if (isWindow(reflects(color))) crowns.push(room)
      },
    }
    hallScreen(b, facade(b,-77.5,0,92,angle))
    expect(sashes).toHaveLength(15)
    expect(crowns).toEqual(sashes.flatMap(light => Array(12).fill(light)))
  }
})

test('Braun upper panes are separate rooms on every principal elevation', () => {
  for (const edge of [0, 1, 3, 5, 6, 7]) {
    const panes = []
    braun({h:16.9}, edge, 64, (u,y,w,h,d,color) => {
      if (y > 9 && isWindow(reflects(color))) panes.push(w)
    }, () => {}, () => [0,0,0], () => 0)
    expect(panes.length).toBeGreaterThan(0)
    expect(new Set(panes)).toEqual(new Set([2.04]))
  }
})

test('Downs repeats three window bands on the ends and long walls', () => {
  const rows = new Map()
  downs({shape() {}, box(x,y,z,w,h,d,color) {
    if (h !== .98 || !isWindow(reflects(color))) return
    const face = w > d ? (z > 169 ? 'S' : 'N') : (x > 79 ? 'E' : 'W')
    if (!rows.has(face)) rows.set(face, new Set())
    rows.get(face).add(y)
  }}, {base:0,h:18.4}, () => 0)
  expect(rows.size).toBe(4)
  for (const heights of rows.values()) expect([...heights]).toEqual([6.83,11.2,15.57])
})
