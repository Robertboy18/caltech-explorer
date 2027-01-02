import { Color, Matrix4, Raycaster, Vector3 } from 'three'
import { afterEach, expect, test, vi } from 'vitest'
import { court } from '../src/world/braun/braunCourt'
import { gym } from '../src/world/braun/braunGym'

let room
afterEach(() => {
  room?.dispose()
  vi.unstubAllGlobals()
})

function setup() {
  vi.stubGlobal('document', {
    createElement() {
      const labels = [], marks = []
      const context = new Proxy({
        fillText(text) { labels.push(text) },
        drawImage(source) { marks.push(source) },
      }, { get: (o, k) => o[k] || (() => ({ addColorStop() {} })) })
      return { getContext: () => context, labels, marks }
    },
  })
  room = gym()
  return room
}

const back = court.center + court.halfDepth

test('the caged wall clock follows campus time, including a repeated hour', () => {
  const gym = setup()
  const face = gym.scene.getObjectByName('Braun · wall clock')
  expect(face).toBeDefined()
  expect(face.position.x).toBeCloseTo(-4.79, 1)
  expect(face.position.y).toBeGreaterThan(3.12)
  expect(face.position.y).toBeLessThan(4)
  expect(face.position.z).toBeCloseTo(back - .12, 1)
  const map = face.material.map
  const start = map.version
  const rotate = vi.fn()
  map.image.getContext('2d').rotate = rotate
  expect(gym.clock(14, 1230)).toBe(true) // UTC minutes have the same :30 in Pasadena.
  expect(rotate.mock.calls.map(([a]) => Math.round(a * 180 / Math.PI))).toEqual([75, 180])
  expect(gym.clock(14, 1230)).toBe(false)
  gym.prepare('low', 3, 4)
  expect(map.version).toBe(start + 1)
  rotate.mockClear()
  expect(gym.clock(1, 1259)).toBe(true)
  expect(gym.clock(1, 1260)).toBe(true)
  expect(gym.clock(0, 1920)).toBe(true)
  expect(rotate.mock.calls.map(([a]) => Math.round(a * 180 / Math.PI))).toEqual([60, 354, 30, 0, 0, 0])
  expect(map.version).toBe(start + 4)
})

test('the door by the clock has a small vision light and the lobby door stays fully glazed', () => {
  const matte = setup().scene.getObjectByName('box matte')
  const surface = (x, y) => {
    const [hit] = new Raycaster(new Vector3(x, y, back - 1), new Vector3(0, 0, 1)).intersectObject(matte)
    const tint = new Color()
    matte.getColorAt(hit.instanceId, tint)
    return tint.getHex()
  }
  for (const s of [-1, 1]) {
    const left = court.doorX + s * .452, right = -left
    expect(surface(left, 1.5)).toBe(surface(left, 1.25))
    expect(surface(right, 1.5)).not.toBe(surface(right, 1.25))
    expect(surface(right, 1.5)).not.toBe(surface(right + .23, 1.5))
    expect(surface(right, 1.25)).toBe(surface(right, .7))
  }
})

test('orange treadmill decks show through the bottom panes and connect to the consoles', () => {
  const matte = setup().scene.getObjectByName('box matte')
  const frame = new Matrix4(), tint = new Color(), consoles = [], decks = [], stems = []
  for (let i = 0; i < matte.count; i++) {
    matte.getMatrixAt(i, frame)
    const [x, y, z] = frame.elements.slice(12, 15)
    if (Math.abs(z - back) > .125 || x < 2.67 || x > 6.91) continue
    const width = Math.abs(frame.elements[0]), height = frame.elements[5]
    if (y > 5.36 && y < 5.85 && width > .32 && height < .5) consoles.push(x)
    if (y > 4.37 && y < 4.6 && width > .48) {
      matte.getColorAt(i, tint)
      expect(tint.r).toBeGreaterThan(tint.g * 2)
      decks.push(x)
    }
    if (y - height / 2 <= 4.54 && y + height / 2 >= 5.44 && width < .15) stems.push(x)
  }
  expect(decks).toHaveLength(4)
  expect(decks).toEqual(consoles)
  expect(stems).toEqual(consoles)
})

test('the auxiliary board over the BEAVERS exit tracks both practice modes and goes dark after play', () => {
  const courtRoom = setup()
  const maps = []
  courtRoom.scene.traverse(obj => {
    if (obj.material?.map && obj.position.x > 10 && obj.position.y > 4 &&
        Math.abs(obj.position.z - back) < .3) maps.push(obj.material.map)
  })
  expect(maps).toHaveLength(1)
  const [display] = maps
  const { labels, marks } = display.image
  const dark = display.version
  expect(labels).toEqual(expect.arrayContaining(['CALTECH', 'GUEST', 'PERIOD', 'FOULS']))
  expect(labels).not.toContain('88')
  expect(new Set(marks).size).toBe(2)
  const clocks = courtRoom.scene.getObjectByName('Braun · practice clocks').material.map
  const idle = clocks.version
  labels.length = 0
  courtRoom.prepare('high', 2, 3)
  expect(labels).toEqual(expect.arrayContaining(['MADE', '2', 'SHOTS', '3']))
  expect(display.version).toBe(dark + 1)
  expect(clocks.version).toBe(idle + 1)
  labels.length = 0
  courtRoom.prepare('low', 2, 3)
  expect(labels).toEqual([])
  expect(display.version).toBe(dark + 1)
  courtRoom.practice = { points: 3, count: 4 }
  courtRoom.prepare('low')
  expect(labels).toEqual(expect.arrayContaining(['MADE', '3', 'SHOTS', '4']))
  expect(display.version).toBe(dark + 2)
  labels.length = 0
  courtRoom.practice = undefined
  courtRoom.prepare('high')
  expect(display.version).toBe(dark + 3)
  expect(clocks.version).toBe(idle + 3)
  expect(labels).toContain('CALTECH')
  expect(labels).not.toContain('MADE')
  expect(labels).not.toContain('4')
})

test('four high grilles line up with the two doors and gallery banks, leaving the basket clear', () => {
  const matte = setup().scene.getObjectByName('box matte')
  const grilles = [], m = new Matrix4()
  for (let i = 0; i < matte.count; i++) {
    matte.getMatrixAt(i, m)
    const [x, y, z] = m.elements.slice(12, 15)
    const w = Math.abs(m.elements[0]), h = Math.abs(m.elements[5])
    if (Math.abs(z - back) < .15 && y > 7 && h > .4 && w > 1) grilles.push({ x, w })
  }
  grilles.sort((a, b) => a.x - b.x)
  expect(grilles).toHaveLength(4)
  for (const [outer, inner] of [[grilles[0], grilles[1]], [grilles[3], grilles[2]]]) {
    expect(Math.abs(Math.abs(outer.x) - court.doorX)).toBeLessThan(.4)
    expect(Math.abs(Math.abs(inner.x) - 5.2)).toBeLessThan(.5)
    expect(inner.w).toBeGreaterThan(outer.w)
  }
})

test('the near pairs of doors have a glazed upper light and pale kick panels beneath the bar', () => {
  const matte=setup().scene.getObjectByName('box matte')
  const frame = new Matrix4(), glazing=[], kicks=[]
  for(let i=0;i<matte.count;i++) {
    matte.getMatrixAt(i,frame)
    const [x,y,z]=frame.elements.slice(12,15)
    if (Math.abs(z-back)>.18 || Math.abs(Math.abs(x)-court.doorX)>.95) continue
    const w=Math.abs(frame.elements[0]), h=Math.abs(frame.elements[5])
    if (w>.63 && w<.85 && y>1.3 && h>.7) glazing.push(x)
    if (w>.63 && w<.85 && y<.4 && h>.12) kicks.push(x)
  }
  for(const side of [-1,1]){
    expect(glazing.filter(x=>x*side>0)).toHaveLength(2)
    expect(kicks.filter(x=>x*side>0)).toHaveLength(2)
  }
})
