import { stubRoomCanvas } from './roomCanvas'
import { InstancedMesh, Raycaster, Vector3 } from 'three'
import { move } from '../src/gameplay/geo'
import { air } from '../src/engine/weather'
import { test, expect, vi } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { catalog, nearby, interior, entryVisit } from '../src/interiors/interiors'
import { roomKey } from '../src/interiors/roomKey'
import { photoCount, hasInterior } from '../src/map/photoCatalog'
import { namedRoom } from '../src/interiors/campusRooms'
import { orchestra, aislePoint } from '../src/world/beckman/beckmanPlan'
import { broadSite } from '../src/world/broad/broadCafe'
import { placeBuilding } from '../src/world/kit/foundations'
import { waterEdges } from '../src/gameplay/water'
import { directory } from '../src/map/directory'
import { grid } from './terrainFixture'
import { northExit, patioExit } from '../src/gameplay/cafe'
import { acrossRoom } from '../src/wayfinding/indoors'
const data = structuredClone(raw)
broadSite(data)
for (const b of data.buildings) placeBuilding(b, grid.elevation)
const visits = directory(points, data.buildings, waterEdges(data))
const rooms = catalog(data.roomFootprints, visits)

test('scenery deduplication preserves shared room IDs and the footprints they refer to', () => {
  const byId = new Map(rooms.map(room => [room.id, room]))
  expect(byId.get(861).rings[0][0]).toEqual([-440.76, -627.03])
  expect(byId.get(862).rings[0][0]).toEqual([-422.74, -88.55])
  expect(byId.get(884)?.name).toBe('Building #884')
  expect(byId.get(884).rings[0]).toEqual(byId.get(850).rings[0])
  expect(byId.get(887)?.name).toBe('Ramo Auditorium')
  expect(byId.get(889)?.variant).toBe('einstein')
})

test('a doorway resolves to the exact directory card, including shared numbers', () => {
  for (const visit of visits.filter(v => ['077','127','083','084'].includes(v.code))) {
    const room = rooms.find(r => r.code === visit.code && r.name === visit.name)
    expect(entryVisit(visits,room),visit.name).toBe(visit)
  }
  for (const p of [{x:167.79,z:-29.71}, {x:209.61,z:-117.44}]) {
    const entry=nearby(rooms,p)
    expect(entryVisit(visits,entry)?.name).toBe(entry.name)
  }
  expect(entryVisit(visits, undefined)).toBeUndefined()
})
test('all footprints and numbered stops keep their directory entry', () => {
  const outlines = new Set(rooms.filter(r => r.bounds).map(r => r.rings[0]))
  for (const building of data.buildings) expect(outlines.has(building.p)).toBe(true)
  for (const v of visits)
    if (v.code)
      expect(
        rooms.some((r) => r.code === v.code),
        v.name,
      ).toBe(true)
  expect(rooms.find((r) => r.code === '003').type).toBe('Braun Gym')
  expect(rooms.find((r) => r.code === '043').type).toBe('Library · Four floors')
  expect(new Set(rooms.map((r) => r.id)).size).toBe(rooms.length)
  expect(new Set(rooms.map((r) => r.type)).size).toBeGreaterThanOrEqual(12)
})
test('Moore uses the center of each entry, never a side wall or staircase', () => {
  expect(nearby(rooms, {x:55.88,z:-228.4})?.code).toBe('093')
  for (const x of [39.27,72.55]) expect(nearby(rooms,{x,z:-214.65})?.code).toBe('093')
  expect(nearby(rooms, {x:55.88,z:-211.4})?.code).not.toBe('093')
  for(const x of [46, 52, 60, 66]) expect(nearby(rooms,{x,z:-228.6})?.code).not.toBe('093')
})
test('North Houses offer entry from each threshold but leave the shared walkway free', () => {
  const entry = (x, z) => nearby(rooms, { x, z })?.code
  expect(entry(195.35, 84.4)).toBe('053')
  expect(entry(220.49, 87.68)).toBe('054')
  expect(entry(220.49, 85.25)).toBe('054')
  for (const [x, z] of [
    [191, 87.2],
    [198.08, 84.4],
    [201.63, 88.22],
    [204.55, 80],
    [209.8, 80.8],
    [209.8, 85.25],
    [217, 85.54],
    [220.49, 89.56],
    [226.8, 87.5],
  ])
    expect(entry(x, z), String([x, z])).toBeUndefined()
  // The modeled entrance rules only apply in the shared southern porch.
  expect(entry(185, 85)).toBe('053')
  expect(entry(235, 85)).toBe('054')
})

test('the South House walks offer entry at doors, away from the racks and columns', () => {
  const entry = (x, z) => nearby(rooms, { x, z })?.code
  for (const [x, z] of [
    [257.23, 107.19],
    [264.03, 119.61],
    [264.5, 136.6],
    [243, 107.2],
    [186, 107.2],
    [230.2, 107],
    [204.5, 107],
    [216.3, 108],
  ])
    expect(entry(x, z), String([x, z])).toBeUndefined()
  expect(entry(199.14, 107)).toBe('057')
  expect(entry(235.1, 107)).toBe('059')
  expect(entry(267.63, 136.6)).toBe('059')
})

test('nearby detects exterior faces and courtyard walls', () => {
  const room = {
    bounds: [0, 0, 30, 30],
    rings: [
      [
        [0, 0],
        [30, 0],
        [30, 30],
        [0, 30],
      ],
      [
        [5, 5],
        [5, 25],
        [25, 25],
        [25, 5],
      ],
    ],
  }
  expect(nearby([room], { x: -4, z: 15 })).toBe(room)
  expect(nearby([room], { x: 6, z: 15 })).toBe(room)
  expect(nearby([room], { x: 15, z: 15 })).toBeUndefined()
})
test('entrances, aisles and exits stay clear in every generated room', () => {
  stubRoomCanvas()
  try {
    for (const item of rooms) {
      // Page's entry hall is the one labelled illustration. See pageHouse.test.
      if (!photoCount(item) && item.code !== '053') {
        expect(hasInterior(item), item.name).toBe(false)
        expect(interior(item), item.name).toBeUndefined()
        continue
      }
      expect(hasInterior(item), item.name).toBe(true)
      if (item.code === '017') continue // The entrance crosses a sloping storefront. See cahill.test.
      if (item.code === '077' && item.visit) continue // Ramo has two side aisles.
      // These entrances have their own movement tests. The library has
      // elevators facing west, so its center is inside the service core.
      if (item.type === 'Braun Gym' || item.code === '032') continue
      const room = interior(item)
      if (item.code === '093') {
        for (const side of [-1, 1]) {
          expect(room.blocked(side * 1.27, -0.37)).toBe(true)
          for (let z = -3; z < 3; z += 0.15) expect(room.blocked(side * 2.67, z)).toBe(false)
        }
      }
      if (item.code === '043') {
        for (const x of [-3.65,3.65]) expect(room.blocked(x,10.92)).toBe(true)
        expect(room.blocked(.99, 4.54)).toBe(true)
        expect(room.blocked(-.99, 4.54)).toBe(true)
        const seat = room.seating.action({x:.99,z:5.36})
        expect(seat?.[0]).toBe('Sit down')
        seat[1]()
        expect(Math.cos(room.seating.seat.yaw)).toBeCloseTo(-1)
        room.seating.stand()
      }
      if (item.code === '074') {
        expect(room.scene.getObjectByName('rounded matte').count).toBe(206)
        expect(room.scene.getObjectByName('Institute · curved risers')).toBeDefined()
        expect(room.blocked(2.06,-6.72)).toBe(true)
        expect(room.blocked(-3.79,-5.85)).toBe(true)
        expect(room.blocked(0,-6.72)).toBe(false)
      }
      if (namedRoom(roomKey(item))) {
        expect(room.title).toBe(namedRoom(roomKey(item)))
        expect(room.blocked(room.spawn.x, room.spawn.z), item.name).toBe(false)
        expect(room.seating).toBeDefined()
        room.light(0, true)
        room.light(1, false)
      }
      // Fairchild has two lateral power doors and four connected levels.
      // tests/fairchild.test.js walks their paths and both thresholds.
      if (item.code === '043') {
        room.dispose()
        continue
      }
      // East Bridge has a continuous bank at x=0. Traverse the two
      // actual stairs and both thresholds instead of a centre aisle.
      if (item.code === '033E') {
        const p = { ...room.spawn }
        const walk = (x,z) => {
          move(p, x-p.x, z-p.z, room.blocked)
          expect(p.x).toBeCloseTo(x, 3)
          expect(p.z).toBeCloseTo(z, 3)
        }
        expect(room.blocked(0, 0)).toBe(true)
        for (const s of [-1, 1]) {
          walk(s*5.73, room.spawn.z)
          for (let i=0; i<=43; i++) walk(s*5.73, -4.32+i*.25)
          // A step from the middle of the side aisle reaches the chair.
          expect(room.seating.action(p)).toBeUndefined()
          walk(s*5.326, p.z)
          const sit = room.seating.action(p)
          expect(sit?.[0]).toBe('Sit down')
          sit[1]()
          expect(room.seating.seat.y).toBeLessThan(room.eyeHeight(p.x,p.z))
          room.seating.stand()
          walk(s*5.73,p.z)
          walk(s*5.73, 1.27)
          walk(-s*5.73, 1.27)
          walk(-s*5.73, room.spawn.z)
        }
        walk(5.73,room.spawn.z)
        for (const z of [5.025,room.spawn.z]) {
          walk(5.73,z)
          walk(6.25,z)
          expect(room.leaveAt(p)).toBe(true)
          expect(room.blocked(6.8,z)).toBe(true)
          walk(5.73,z)
        }
        expect(room.scene.children.length).toBeLessThan(16)
        room.dispose()
        expect(room.scene.children).toHaveLength(0)
        continue
      }
      // Beckman Auditorium has a central bank of seats and four curved aisles.
      if (item.code === '091') {
        for (let aisle = 0; aisle < 4; aisle++) {
          const p = { ...room.spawn }
          const walk = ([x, z]) => {
            move(p, x - p.x, z - p.z, room.blocked)
            expect(p.x).toBeCloseTo(x, 3)
            expect(p.z).toBeCloseTo(z, 3)
          }
          const across = [aislePoint(orchestra.at(-1), aisle)[0], room.start]
          walk([p.x, room.start])
          walk(across)
          for (const row of orchestra.toReversed()) walk(aislePoint(row, aisle))
          const sit = room.seating.action(p)
          expect(sit?.[0]).toBe('Sit down')
          sit[1]()
          expect(room.seating.seat.y).toBeLessThan(room.eyeHeight(p.x, p.z))
          expect(room.seating.seat.pitch).toBeGreaterThan(0)
          room.seating.stand()
          const front = [p.x,p.z]
          walk([p.x,-7.99])
          walk([0,-7.99])
          walk([front[0],-7.99])
          walk(front)
          for (const row of orchestra) walk(aislePoint(row, aisle))
          walk(across)
          walk([0,room.start])
          walk([0,room.exit + .1])
        }
        expect(room.blocked(0, -9)).toBe(true)
        expect(room.blocked(0, room.exit + .6)).toBe(true)
        room.dispose()
        expect(room.scene.children).toHaveLength(0)
        continue
      }
      for (let z = room.exit + 0.1; z >= -2; z -= 0.25) {
        if (room.blocked(0, z)) throw Error(item.name + ' blocked at ' + z)
      }
      const walker = { x: 0, z: room.start }
      move(walker, 0, -room.start, room.blocked)
      expect(walker.z).toBeCloseTo(0)
      move(walker, 12, 0, room.blocked)
      expect(walker.x, item.name).toBeGreaterThan(0.3)
      move(walker, -walker.x, 0, room.blocked)
      move(walker, 0, room.exit + 0.1, room.blocked)
      expect(walker.z).toBeGreaterThan(room.exit)
      expect(room.blocked(0, room.start)).toBe(false)
      expect(room.blocked(0, room.exit + 0.6)).toBe(true)
      expect(room.scene.children.length).toBeLessThan(16)
      room.dispose()
    }
  } finally {
    vi.unstubAllGlobals()
  }
}, 30000)

test('the ninth floor links both elevators, the north study tables and south classroom', () => {
  const ctx = {
    createLinearGradient: () => ({ addColorStop() {} }),
    createPattern() {},
    fillRect() {},
    fillText() {},
    scale() {},
    translate() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
  }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    const room = interior(rooms.find((item) => item.code === '032'))
    expect(room.title).toMatch(/9/)
    const p = { ...room.spawn }
    const walk = (x, z) => {
      move(p, x - p.x, z - p.z, room.blocked)
      expect([p.x, p.z]).toEqual([expect.closeTo(x, 4), expect.closeTo(z, 4)])
    }
    expect(room.blocked(p.x, p.z)).toBe(false)
    expect(room.leaveAt(p)).toBe(false)
    expect(room.blocked(0, 0)).toBe(true)
    expect(room.blocked(-5, -7.4)).toBe(true)
    expect(room.blocked(0, 7.4)).toBe(true)
    expect(room.blocked(-8, 6)).toBe(true)
    walk(-5.1, -4.85)
    walk(-7.24, -4.85)
    walk(-7.24, -5.21)
    const sit = room.seating.action(p)
    expect(sit[0]).toBe('Sit down')
    sit[1]()
    expect(room.seating.seat.yaw).toBeCloseTo(0)
    expect(room.seating.seat.y).toBeLessThan(1.35)
    room.seating.stand()
    expect(room.seating.seat).toBeUndefined()
    walk(-7.24, -4.85)
    walk(5.16, -4.85)
    walk(5.16, 4.377)
    walk(-5.1, 4.377)
    walk(-5.1, 1.53)
    for (const z of [1.53, -1.65]) {
      walk(-5.1, z)
      walk(-3.94, z)
      expect(room.leaveAt(p)).toBe(true)
      walk(-5.1, z)
    }
    room.dispose()
    expect(room.scene.children).toHaveLength(0)
  } finally {
    vi.unstubAllGlobals()
  }
})

function redDoorRoom(staged = false) {
  stubRoomCanvas()
  return interior({ code: '051', base: -1.36 }, staged)
}

test.each(['high', 'performance'])(
  'prepare the %s Red Door counter between street views and enter on Low',
  (quality) => {
    const room = redDoorRoom()
    try {
      const steel = room.model.getObjectByName('box metal').material
      room.model.removeFromParent()
      room.windowLight(1)
      const variants = []
      function compile(model) {
        if (model === room.model) variants.push(steel.envMap)
      }
      const renderer = {
        domElement: { dataset: { quality } },
        compile: vi.fn(compile),
        compileAsync: vi.fn(compile),
        initTexture: vi.fn(),
        setRenderTarget: vi.fn(),
        getRenderTarget: () => null,
      }
      let stage = room.warm(renderer)
      while (stage) {
        stage = stage()
        expect(steel.envMap).toBeNull()
      }
      if (quality === 'high') {
        expect(variants[0]?.isCubeTexture).toBe(true)
        expect(variants).toEqual([variants[0], variants[0]])
      } else expect(variants).toEqual([null])
      renderer.compile.mockClear()
      room.scene.add(room.model)
      room.reset()
      room.light(1, true, undefined, renderer)
      expect(steel.envMap).toBeNull()
      expect(renderer.compile).toHaveBeenCalledTimes(quality === 'high' ? 1 : 0)
    } finally {
      room.scene.add(room.model)
      room.dispose()
      vi.unstubAllGlobals()
    }
  },
)

test('an interrupted Red Door warmup leaves the counter ready for the street', () => {
  const room = redDoorRoom()
  try {
    const steel = room.model.getObjectByName('box metal').material
    const renderer = {
      domElement: { dataset: { quality: 'maximum' } },
      compile: vi.fn(),
      compileAsync() {
        expect(steel.envMap?.isCubeTexture).toBe(true)
        throw Error('cancelled')
      },
      setRenderTarget: vi.fn(),
      getRenderTarget: () => null,
    }
    const display = room.warm(renderer)()
    expect(steel.envMap).toBeNull()
    expect(display).toThrow('cancelled')
    expect(steel.envMap).toBeNull()
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})

test('cancelling a partly furnished market frees its unpublished meshes', () => {
  const close = vi.spyOn(InstancedMesh.prototype, 'dispose')
  const draft = redDoorRoom(true)
  try {
    expect(draft.next().done).toBe(false)
    expect(draft.next().done).toBe(false)
    expect(draft.next().done).toBe(false)
    draft.return()
    expect(close.mock.calls.length).toBeGreaterThan(0)
    expect(new Set(close.mock.instances).size).toBe(close.mock.calls.length)
    expect(draft.next().done).toBe(true)
  } finally {
    close.mockRestore()
    vi.unstubAllGlobals()
  }
})

test('only the Red Door leaves lead outdoors, including when checking a route', () => {
  const room = redDoorRoom()
  try {
    for (const s of [-1, 1]) {
      const fixed = { x: s * 1.01, z: 5 }
      expect(room.blocked(fixed.x, fixed.z)).toBe(false)
      expect(room.exitTo(fixed)).toBeUndefined()
      expect(acrossRoom(room, [fixed.x, 4.61], [fixed.x, 5])).toBe(true)
      expect(room.blocked(fixed.x, 5.2)).toBe(true)
      const x = s * 0.68
      expect(room.exitTo({ x, z: room.start })).toBeUndefined()
      expect(room.exitTo({ x, z: 5 })).toEqual(northExit)
      expect(acrossRoom(room, [x, 4.6], [x, 5])).toBe(false)
    }
    expect(room.exitTo({ x: -2.85, z: -20.406 })).toEqual(patioExit)
    expect(acrossRoom(room, [-2.23, -20.406], [-2.85, -20.406])).toBe(false)
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})

test('Red Door links the north portal, espresso counter, lounge and store aisles',()=>{
  const room=redDoorRoom()
  try {
    const p={x:0,z:room.start}
    function walk(x,z) {
      move(p,x-p.x,z-p.z,room.blocked)
      expect([p.x,p.z]).toEqual([expect.closeTo(x,4),expect.closeTo(z,4)])
    }
    walk(0,1.43)
    expect(room.cafe.action(p,0)).toBeUndefined()
    // Low keeps directional daylight across the windows and furniture,
    // but never binds a live mirror as a sampler.
    const slab=room.scene.getObjectByName('Red Door · matte floor')
    const mirror=room.scene.children.find(m=>m.isReflector)
    room.light(1,true,[.6,.8,0])
    expect(mirror.visible).toBe(false)
    expect(slab.visible).toBe(true)
    const shader={uniforms:{},vertexShader:'',fragmentShader:''}
    slab.material.onBeforeCompile(shader)
    expect(shader.uniforms.sun).toBe(mirror.material.uniforms.sun)
    expect(shader.uniforms.sun.value.x).toBeCloseTo(-.6)
    expect(shader.uniforms.tDiffuse).toBeUndefined()
    try {
      air.overcast.value = air.rainfall.value = 1
      room.light(1,true,[.6,.8,0])
      expect(room.patioRain).toBe(true)
      expect(shader.uniforms.sun.value.x).toBeCloseTo(0)
      const drops = room.scene.getObjectByName('Passing rain')
      expect(drops.layers.mask).toBe(1 << 2)
      room.light(1,false,[.6,.8,0])
      expect(room.patioRain).toBe(false)
      // Balanced keeps the floor mirror, but substitutes the local patio.
      room.light(1,false,[.6,.8,0],undefined,true)
      expect(room.patioRain).toBe(true)
      expect(mirror.visible).toBe(true)
      room.light(1,true,[.6,.8,0])
      expect(room.scene.getObjectByName('Passing rain')).toBe(drops)
    } finally {
      air.overcast.value = air.rainfall.value = 0
    }
    room.light(0,false,[0,-1,0])
    expect(slab.visible).toBe(false)
    expect(mirror.visible).toBe(true)
    expect(shader.uniforms.daylight.value).toBe(0)
    room.light(1,false,[.6,.8,0])
    walk(0,-4.18)
    walk(3.5,-4.18)
    const order=room.cafe.action(p,0)
    expect(order[0]).toBe('Order at the register')
    order[1]()
    expect(room.cafe.action(p,200)).toBeUndefined()
    walk(0,-4.18)
    walk(0,1.13)
    expect(room.cafe.action(p,900)).toBeUndefined()
    expect(room.cafe.label(5300)).toContain('Pick up')
    room.serviceFrame(5300)
    expect(room.model.getObjectByName('Espresso').visible).toBe(true)
    room.cafe.action(p,5300)[1]()
    room.serviceFrame(5301)
    expect(room.model.getObjectByName('Espresso').visible).toBe(false)
    expect(room.cafe.service(5400).collected).toBe(true)
    expect(room.cafe.service(8500)).toBeNull()
    expect(room.cafe.label(5301)).toBe('Red Door · Café')
    walk(0,-1)
    walk(-.4,-1)
    const seat=room.cafe.action(p,3400)
    seat[1]()
    expect(room.cafe.seat.y).toBeLessThan(1.3)
    room.cafe.action(p,3401)[1]()
    expect(room.cafe.seat).toBeUndefined()
    walk(0,-1)
    walk(0,-12)
    walk(0,-2.16)
    walk(6.42,-2.16)
    for (const z of [.39,2.38]){
      walk(6.42,z)
      walk(9.9,z)
      walk(6.42,z)
    }
    for(const [x,z] of [[2,0],[4,3],[8.2,1.38],[10.62,2],[-2.88,-.37],[5.65,-6],[-1.708,-14.36],[-1.708,-12.56]])
      expect(room.blocked(x,z),x+'/'+z).toBe(true)
    walk(6.42,-2.16)
    walk(0,-2.16)
    walk(0,5)
    expect(p.z).toBeGreaterThan(room.exit)
    const drops = room.scene.getObjectByName('Passing rain')
    // Sky and planting on layer two belong to the room even while the
    // detailed furniture is on the outdoor campus for street views.
    const scenery=['patio foliage','patio sky','patio paving'].map(name=>room.scene.getObjectByName(name))
    for(const item of scenery) expect(item.layers.mask).toBe(1<<2)
    expect(scenery[0].geometry.attributes.position.count/3).toBeLessThan(60)
    const owned=scenery.flatMap(m=>[m.geometry,m.material,m.material.map]).filter(Boolean)
    const released = [drops.geometry, drops.material, ...owned].map(resource => {
      const spy = vi.fn()
      resource.addEventListener('dispose', spy)
      return spy
    })
    const disposed=vi.fn()
    room.scene.traverse(o=>{ if(o.isReflector)o.getRenderTarget().addEventListener('dispose',disposed) })
    room.dispose()
    for (const spy of released) expect(spy).toHaveBeenCalledTimes(1)
    expect(disposed).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('the door by the passage connects the queue, book exchange and store lobby', () => {
  const room=redDoorRoom()
  try {
    expect(nearby(rooms,{x:135.3,z:51.3})?.code).toBe('051')
    const p = {x:-2.216,z:-20.406}
    const to = (x,z) => {
      move(p,x-p.x,z-p.z,room.blocked)
      expect([p.x,p.z]).toEqual([expect.closeTo(x,4),expect.closeTo(z,4)])
    }
    to(0,-20.406)
    to(0,-15.64)
    to(1,-15.64)
    to(1,-15.02)
    to(2.35,-15.02)
    const exchange=room.cafe.action(p,100)
    expect(exchange[0]).toContain('book')
    exchange[1]()
    expect(room.cafe.label(400)).toContain('Moshaal')
    expect(room.cafe.label(6000)).toBe('Red Door · Café')
    to(3.93,-15.02)
    to(3.93,-11.02)
    to(3.51,-10.98)
    to(3.51,-4.2)
    to(1.429,-4.2)
    to(1.17,-2.27)
    to(0,-2.16)
    expect(room.blocked(2.65,-7.4)).toBe(true)
    expect(room.blocked(2.38,-15.55)).toBe(true)
    expect(room.blocked(9.6,-18.55)).toBe(true)
    expect(room.blocked(4.8,-17.26)).toBe(false)
    expect(room.blocked(0,-19.55)).toBe(false)
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})

function diningRoom(staged = false) {
  stubRoomCanvas()
  return interior({ code: '052' }, staged)
}

test('a paused Browne approach releases every completed batch on eviction', () => {
  const close = vi.spyOn(InstancedMesh.prototype, 'dispose')
  try {
    const draft = diningRoom(true)
    for (let i = 0; i < 3; i++) expect(draft.next().done).toBe(false)
    draft.return()
    expect(close.mock.calls.length).toBeGreaterThan(0)
    expect(new Set(close.mock.instances).size).toBe(close.mock.calls.length)
    expect(draft.next().done).toBe(true)
  } finally {
    close.mockRestore()
    vi.unstubAllGlobals()
  }
})

test.each(['low', 'high'])(
  'prepare the %s dining room and avoid duplicate texture uploads',
  (quality) => {
    let room
    try {
      room = diningRoom()
      const r = {
        domElement: { dataset: { quality } },
        compile: vi.fn(),
        compileAsync: vi.fn(),
        initTexture: vi.fn(),
        setRenderTarget: vi.fn(),
        getRenderTarget: () => null,
      }
      let next = room.warm(r)
      while (next) next = next()
      expect(r.compileAsync).toHaveBeenCalledOnce()
      expect(r.compile).toHaveBeenCalledTimes(quality === 'low' ? 0 : 1)
      const uploads = r.initTexture.mock.calls.map(([map]) => map)
      expect(uploads.length).toBeGreaterThan(0)
      expect(new Set(uploads).size).toBe(uploads.length)
      const glass = room.scene.getObjectByName('box glass').material
      expect(!!glass.envMap).toBe(quality !== 'low')
      const table = room.scene.getObjectByName('rounded laminate').material
      expect(room.scene.getObjectByName('drum laminate').material).toBe(table)
      expect(uploads).toContain(table.map)
      const release = vi.fn()
      table.map.addEventListener('dispose', release)
      room.dispose()
      room = undefined
      expect(release).toHaveBeenCalledOnce()
    } finally {
      room?.dispose()
      vi.unstubAllGlobals()
    }
  },
)

test('entering on Low while High is warming compiles the matte scene', () => {
  const room = diningRoom()
  try {
    const glass = room.scene.getObjectByName('box glass').material
    const renderer = {
      domElement: { dataset: { quality: 'high' } },
      compile: vi.fn(() => expect(glass.envMap).toBeNull()),
    }
    room.warm(renderer)
    renderer.domElement.dataset.quality = 'low'
    room.light(1, true, undefined, renderer)
    expect(renderer.compile).toHaveBeenCalledOnce()
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})

test('both Browne doors lead to the checkout, food island and north dining tables', () => {
  try {
    const room = diningRoom()
    const p = { ...room.spawn }
    function walk(x, z) {
      move(p, x - p.x, z - p.z, room.blocked)
      expect([p.x, p.z]).toEqual([expect.closeTo(x, 4), expect.closeTo(z, 4)])
    }
    expect(room.blocked(p.x, p.z)).toBe(false)
    expect(room.title).toContain('Browne')
    expect(room.exitTo(p)).toBeUndefined()
    walk(0, 5.53)
    expect(room.exitTo(p)?.x).toBeLessThan(158.5)
    walk(0, 0.81)
    walk(0, -7.9)
    walk(0, -10.12)
    expect(room.blocked(0, -12.6)).toBe(true)
    expect(room.blocked(1.88, -3.15)).toBe(true)
    expect(room.blocked(5.82, -12.25)).toBe(true)
    walk(4.17, -10.12)
    walk(4.17, -14.94)
    expect(room.blocked(4.96, -14.2)).toBe(true)
    expect(room.blocked(8, -19)).toBe(false)
    // The service counter must end at the partition without protruding
    // through it into the public aisle by the rear door.
    expect(room.blocked(5.2, -20.65)).toBe(false)
    room.scene.updateMatrixWorld()
    const down = new Raycaster(new Vector3(5.2, 1.41, -20.65), new Vector3(0, -1, 0), 0, 1.28)
    expect(down.intersectObjects(room.scene.children)).toHaveLength(0)
    expect(room.blocked(-1.216, -4.868)).toBe(true)
    expect(room.blocked(-1.216, -3.254)).toBe(false)
    expect(room.blocked(-16.643, -2.131)).toBe(false)
    expect(room.blocked(-16.643, -6.62)).toBe(true)
    expect(room.blocked(-17.187, -1.16)).toBe(true)
    walk(4.17, -15.849)
    walk(8, -15.849)
    walk(8, -19.254)
    walk(8, -15.849)
    walk(4.17, -15.849)
    walk(4.17, -14.94)
    walk(-4.9, -14.94)
    walk(-4.9, -8.33)
    walk(-7.71, -8.33)
    walk(-7.71, -6.38)
    walk(-11.55, -6.38)
    walk(-11.55, -1.28)
    walk(-15.32, -1.28)
    walk(-15.32, 0.28)
    expect(room.exitTo(p)?.x).toBeLessThan(163.9)
    expect(room.exitTo(p)?.z).toBeCloseTo(-5.22)
    expect(room.blocked(-8, 2)).toBe(false)
    expect(room.blocked(-10, 3)).toBe(true)
    expect(room.blocked(0, 6.14)).toBe(true)
    expect(room.blocked(-16.55, -12)).toBe(true)
    expect(room.blocked(-15.32, 1.17)).toBe(true)
    expect(room.blocked(-2.32, -23.03)).toBe(true)
    walk(-15.32, -1.28)
    walk(-11.55, -1.28)
    walk(-11.55, -9.38)
    const chosen = room.seating.action(p)
    expect(chosen?.[0]).toBe('Sit down')
    chosen[1]()
    expect(room.seating.seat.y).toBeLessThan(1.35)
    room.seating.stand()
    expect(room.seating.seat).toBeUndefined()
    room.dispose()
    expect(room.scene.children).toHaveLength(0)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('Browne can be entered at either pair of glass doors, away from the service walls', () => {
  const items = catalog(raw.buildings, [])
  const code = (x, z) => nearby(items, { x, z })?.code
  expect(code(157.28, 10.16)).toEqual('052')
  expect(code(162.77, -5.18)).toEqual('052')
  expect(code(157.49, 14.98)).not.toEqual('052')
  expect(code(172.24, -8.93)).not.toEqual('052')
})

test('the street and the local patio alternate without painting the same rails twice', () => {
  const room = redDoorRoom()
  try {
    room.scene.updateMatrixWorld()
    // At the centre of the lower push bar, the local patio owns the entire
    // rail. When the live campus supplies it there must be no second surface.
    const ray = new Raycaster(new Vector3(-2, 1.035, -20.41 + .514), new Vector3(-1, 0, 0))
    const rails = () => ray.intersectObject(room.scene).filter(hit =>
      hit.point.x < -3.34 && hit.point.x > -3.49 && !hit.object.material.transparent)
    ray.layers.set(0)
    expect(rails()).toHaveLength(0)
    ray.layers.set(2)
    expect(rails().length).toBeGreaterThan(0)
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})

test('the black storefront sill ends at the active patio doorway', () => {
  const room = redDoorRoom()
  try {
    room.scene.updateMatrixWorld()
    const sill = z => {
      const ray = new Raycaster(new Vector3(-2, 0.195, z), new Vector3(-1, 0, 0))
      return ray.intersectObject(room.scene).some(hit => hit.point.x < -3.17 &&
        hit.point.x > -3.4 && !hit.object.material.transparent)
    }
    for (const z of [-21.02, -20.41, -19.80]) {
      expect(room.exitTo({ x:-2.91, z })).toEqual(patioExit)
      expect(sill(z)).toBe(false)
    }
    // The low rail still runs up to each jamb.
    expect(sill(-19.20)).toBe(true)
    expect(sill(-21.77)).toBe(true)
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})

test('the last café light strip reaches the recessed patio door glass', () => {
  const room = redDoorRoom()
  try {
    room.scene.updateMatrixWorld()
    const ray = new Raycaster(new Vector3(-2, 1.6, -19.75), new Vector3(-1, 0, 0))
    const hit = ray.intersectObject(room.scene).find(hit => hit.object.material.name === 'glass')
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <opaque_fragment>' }
    hit.object.material.onBeforeCompile(shader)
    const planes = [...shader.fragmentShader.matchAll(/abs\(pane\.x\+([\d.]+)\)/g)]
    expect(planes.some(([, x]) => Math.abs(hit.point.x + Number(x)) < .02)).toBe(true)
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})

test('patio glass sits behind the two push rails and follows the outer jambs', () => {
  const room = redDoorRoom()
  try {
    room.scene.updateMatrixWorld()
    for (const [y, z] of [
      [1.4, -21.65], [1.4, -20.924], [1.4, -19.896], [1.4, -19.17],
      [2.9, -20.41], [3.12, -19.896],
    ]) {
      const ray = new Raycaster(new Vector3(-2, y, z), new Vector3(-1, 0, 0))
      const glazing = ray.intersectObject(room.scene).filter(hit =>
        hit.object.material.name === 'glass' && hit.point.x > -3.5 && hit.point.x < -3)
      expect(glazing).toHaveLength(1)
      // The east face is at campus x 133.57. A pane in front of the
      // jamb at x 133.55 would veil the metal and the safety notices.
      expect(glazing[0].point.x).toBeLessThan(-3.35)
      expect(glazing[0].point.x).toBeGreaterThan(-3.41)
    }
  } finally {
    room.dispose()
    vi.unstubAllGlobals()
  }
})
