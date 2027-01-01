import { bikeRadius, canRide } from '../src/gameplay/motion'
import { arrivalBlock } from '../rooms/playfield'
import { landing } from '../src/wayfinding/landings'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { broadDoor, broadSite } from '../src/world/broad/broadCafe'
import { placeBuilding } from '../src/world/kit/foundations'
import { grid, walk } from './terrainFixture'
import { phase } from '../src/world/grounds/streets'
import { test, expect } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { waterEdges } from '../src/gameplay/water'
import { buildingIndex, move } from '../src/gameplay/geo'
import { walkingRoutes } from '../src/gameplay/walkers'
import { directory } from '../src/map/directory'

import { obstruction, flightBlocked } from '../src/gameplay/navigation'
import { courts } from '../src/world/athletics/tennis'
import { gymPoint, gymDoor, gymThreshold, gymLanding, gymPitch, gymReturn } from '../src/world/braun/braunPlan'
import { stops, walkStart } from '../src/map/routes'
const d = { ...raw, buildings: raw.buildings.map(b => ({ ...b })), paths: alignPaths(raw.paths) }
broadSite(d)
const wet = waterEdges(d)
const buildings = d.buildings
for (const b of buildings) placeBuilding(b, grid.elevation)
const entries = directory(points, buildings, wet)
const at = buildingIndex(buildings)

// Flood the playable bounds on a metre grid. Subdivide each edge like
// move() so a one-step grid hop cannot jump over a net or wire fence.
for (const bike of [true, false])
  test(
    'public tour arrivals connect to Caltech Hall by ' +
      (bike ? 'bike' : 'foot'),
    () => {
      const width = 995,
        seen = new Uint8Array(width * 1141),
        queue = new Int32Array(seen.length)
      let tail = 0
      const key = (x, z) => (z + 577) * width + x + 497
      const block = (x, z) => obstruction(at, wet, walk, x, z, undefined, bike)
      function clear(x, z, dx, dz) {
        const steps = Math.ceil(Math.hypot(dx, dz) / 0.38)
        for (let i = 1; i < steps; i++)
          if (block(x + (i * dx) / steps, z + (i * dz) / steps)) return false
        return true
      }
      function add(k, dx, dz) {
        if (seen[k]) return
        const x = (k % width) - 497,
          z = Math.floor(k / width) - 577
        if (block(x, z)) {
          seen[k] = 1
          return
        }
        if (!clear(x, z, dx, dz)) return
        seen[k] = 2
        queue[tail++] = k
      }
      add(key(-11, 103), 0, 0)
      for (let i = 0; i < tail; i++) {
        const k = queue[i]
        add(k + 1, -1, 0)
        add(k - 1, 1, 0)
        add(k + width, 0, -1)
        add(k - width, 0, 1)
      }
      const missing = []
      function check(x, z, name) {
        if (!block(x, z))
          for (let a = Math.floor(x) - 1; a <= Math.ceil(x) + 1; a++)
            for (let b = Math.floor(z) - 1; b <= Math.ceil(z) + 1; b++)
              if (seen[key(a, b)] === 2 && clear(x, z, a - x, b - z)) return
        missing.push(name)
      }
      for (const [i, e] of entries.entries()) {
        const [x, z] = walkStart(i, e)
        if (stops[i] === 'bechtel-study') {
          // Private terrace is a separate preview, never a public shortcut.
          expect(!!block(x, z)).toBe(false)
          expect(seen[key(x, z)]).not.toBe(2)
          continue
        }
        check(x, z, e.name)
      }
      for (const { x, z } of courts)
        for (const side of [-1, 1])
          check(x, z + side * 8, 'court ' + x + ' ' + z + ' side ' + side)
      check(86, -156, 'Watson pool terrace')
      check(203, 39, 'Page half-court')
      expect(missing).toEqual([])
    },
    60000,
  )

test('all mapped building footprints have usable bounds and height', () => {
  for (const b of buildings) {
    const [x, z, X, Z] = b.bounds
    expect(
      b.p.length >= 3 &&
        b.h > 0 &&
        b.bounds.every(Number.isFinite) &&
        X > x &&
        Z > z,
      b.name,
    ).toBe(true)
  }
})
test('Athletics has faded orange courts and aprons, Athenaeum stays blue and green', () => {
  expect(courts).toHaveLength(11)
  expect(courts.filter(c => c.z > 200)).toHaveLength(8)
  for (const { site } of courts) {
    if(site.z>200){
      expect(site.paint).toBe('#d58c61')
      expect(site.apron).toBe(site.paint)
      continue
    }
    expect(site.paint).toBe('#2766a1')
    expect(site.apron).toBe('#477760')
  }
})
test('opposing signal axes clear before the next green', () => {
  for (let t = 0; t < 48; t++) {
    expect(phase(t, 0) === 0 || phase(t, 1) === 0).toBe(true)
    for (const axis of [0, 1])
      if (phase(t, axis) === 2 && phase(t + 1, axis) !== 2)
        expect(phase(t + 1, axis)).toBe(1)
  }
})
test('the sloping Bechtel approach is open up to the recessed doors', () => {
  // The concrete wing ends at 55.98. A narrow separation, visible in
  // the tour, precedes the black pavilion and its mapped recess.
  for (let x = 54.1; x < 55.98; x += 0.1) expect(at(x, -282.2)?.code).toBe('014')
  const base = at(55.2, -282.2).base
  for (const h of [1, 2.5, 3, 4, 7]) expect(at(55.2, -280, base + h)?.code).toBe('014')
  for (let x = 58.09; x < 64.4; x += .1)
    for(const h of [1, 2.5, 3]) expect(at(x, -279.98, base + h)?.code).toBe('014')
  for (const x of [60, 61.24, 62.5]) {
    expect(at(x,-278.5,base+4)?.code).toBe('014')
    for(let z=-267;z>-279.75;z-=.25) {
      expect(at(x,z,base+1)).toBeUndefined()
      expect(grid.elevation(x,z)).toBeGreaterThanOrEqual(grid.elevation(x,z+.25)-.001)
    }
  }
  expect(at(55.2,-280,base+8.2)).toBeUndefined()
  expect(at(61.24,-280,base+6.2)).toBeUndefined()
})

test('Broad Café opens on the same clear patio approach on the tour and map', () => {
  const i = stops.indexOf('broad-cafe'), place = entries[i]
  const [x, z] = walkStart(i, place)
  expect([x, z]).toEqual(landing(place)[0][0])
  expect(arrivalBlock(x, z)).toBe(false)
  expect(arrivalBlock(x, z, true)).toBe(false)
  // Aim between the paired leaves on the curved storefront.
  const [X, Z] = broadDoor
  const ring = buildings.find(b => b.code === '096C').p
  expect(broadDoor).toEqual(ring[22])
  const yaw = Math.atan2(X - x, z - Z)
  const blocked = (a, b, wheel) => obstruction(at, wet, walk, a, b, undefined, !wheel, wheel)
  expect(canRide(x, z, yaw, walk, blocked)).toBe(true)
  const distance = Math.hypot(X - x, Z - z)
  for (let j = 0; j < distance - .6; j += .1) {
    const u = x + Math.sin(yaw) * j, v = z - Math.cos(yaw) * j
    expect(obstruction(at, wet, walk, u, v)).toBeFalsy()
    expect(arrivalBlock(u, v)).toBe(false)
  }
  // The door remains solid, including the depth of the handles.
  for (const r of [.4, .22, .05, 0, -.26]) {
    const u = X - Math.sin(yaw) * r, v = Z + Math.cos(yaw) * r
    expect(obstruction(at, wet, walk, u, v)).toBeTruthy()
  }
  // The two leaves sit at slightly different angles. A 22 cm body
  // cannot pass a pull that projects 24.6 cm from either plane.
  for (const side of [-1, 1]) {
    const [u, v] = ring[22 + side], d = Math.hypot(u - X, v - Z)
    const dx = (u - X) / d, dz = (v - Z) / d
    const x = X + .095 * dx - side * .465 * dz, z = Z + .095 * dz + side * .465 * dx
    expect(obstruction(at, wet, walk, x, z)).toBeTruthy()
  }
})

test('walking straight from the Braun tour stop reaches the gym entrance', () => {
  const i = stops.indexOf('braun')
  const [x, z] = walkStart(i, entries[i])
  const player = { x, z }
  const [X, Z] = gymDoor
  const dx = X - x, dz = Z - z
  const distance = Math.hypot(dx, dz)
  const blocked = (a, b) => obstruction(at, wet, walk, a, b, undefined, false)
  for (let step = 0; step < distance / 0.2; step++) {
    move(player, (0.2 * dx) / distance, (0.2 * dz) / distance, blocked)
    if (gymThreshold(player) === 0) return
  }
  throw Error('Blocked on the approach to Braun Gym at ' + JSON.stringify(player))
})

test('each glazed bay has its own clear approach and return, independent of the arch piers', () => {
  for (let bay = -2; bay <= 2; bay++) {
    const landing = gymLanding(bay)
    expect(gymThreshold(landing)).toBeUndefined()
    expect(gymReturn(landing)).toEqual(landing)
    expect(obstruction(at, wet, walk, landing.x, landing.z, undefined, true)).toBeFalsy()
    for (let v = 3.4; v > 1.62; v -= 0.1) {
      const [x, z] = gymPoint(bay * gymPitch, v)
      expect(obstruction(at, wet, walk, x, z)).toBeFalsy()
      if (v < 1.9) expect(gymThreshold({ x, z })).toBe(bay)
    }
    for (const offset of [0, 0.5, -0.5]) {
      const [x, z] = gymPoint((bay + offset) * gymPitch, offset ? 1.86 : 1.24)
      expect(obstruction(at, wet, walk, x, z)).toBeTruthy()
      expect(gymThreshold({ x, z })).toBeUndefined()
    }
  }
})

test('the outer faces of the end piers are solid to the edge of the plaster', () => {
  for (const side of [-1, 1]) {
    const [x, z] = gymPoint(side * 10.05, 1.8)
    expect(obstruction(at, wet, walk, x, z)).toBeTruthy()
  }
})

test('each lantern stops low flight while allowing the camera above', () => {
  for (let bay = -2.5; bay <= 2.5; bay++) {
    const [x, z] = gymPoint(bay * gymPitch, 2.28)
    const floor = walk(x, z)
    expect(flightBlocked(at, wet, walk, x, z, floor + 3)).toBeTruthy()
    expect(flightBlocked(at, wet, walk, x, z, floor + 4.1)).toBeTruthy()
    expect(flightBlocked(at, wet, walk, x, z, floor + 4.75)).toBeFalsy()
  }
})

test('the public path runs through both vestibules and between column pairs', () => {
  for (const id of [488, 490, 491, 492, 590, 774]) {
    const [line] = d.paths[id]
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [X, Z] = line[i]
      for (const bike of [false, true]) {
        const p = { x, z }
        move(
          p,
          X - x,
          Z - z,
          (x, z) => obstruction(at, wet, walk, x, z, undefined, bike),
          false,
          0.1,
        )
        expect(p.x, [id, bike, p.x, p.z].join(',')).toBeCloseTo(X)
        expect(p.z).toBeCloseTo(Z)
      }
    }
  }
})

test('all eight South House arches lead through to the lawn', () => {
  for (let i = 0; i < 8; i++) {
    // Centres between the column pairs fitted to the B23 returns.
    const x = 204.44 + (i + 0.5) * 3.106
    for (const bike of [false, true])
      for (let z = 103; z < 116; z += 0.25)
        expect(!!obstruction(at, wet, walk, x, z, undefined, bike), [x, z, bike].join(',')).toBe(
          false,
        )
    expect(at(x, 108, 6)?.code).toBe('059')
  }
  for (const x of [204.44, 207.55, 210.65, 213.76, 216.86, 219.97, 223.07, 226.18, 229.29]) {
    expect(at(x, 105.32)?.code).toBe('059')
    expect(at(x, 110.84)?.code).toBe('059')
    expect(at(x, 108.07)).toBeUndefined()
  }
})

test('both covered galleries lead to recessed house doors', () => {
  for (const [x, direction] of [[199.14, -1], [235.1, 1]]) {
    for (let z = 101; z < 107.5; z += .2)
      expect(!!obstruction(at, wet, walk, x, z, undefined, false)).toBe(false)
    for (let d = 0; d < 19; d += .2)
      expect(!!obstruction(at, wet, walk, x + direction * d, 107.25, undefined, false)).toBe(false)
    expect(at(x, 109)).toBeDefined()
  }
})

test('a walker or bicycle can enter off centre without clipping the narrow jambs', () => {
  for (const [x, z] of [
    [199.14, 104.25],
    [235.1, 104.45],
  ]) {
    for (const bike of [false, true]) {
      const block = (a, b) => !!obstruction(at, wet, walk, a, b, undefined, bike)
      for (const s of [-1, 1]) {
        // The jambs stand 0.89 m either side. A rider clears them by the bars.
        expect(block(x + s * (bike ? 0.84 - bikeRadius : 0.61), z)).toBe(false)
        expect(block(x + s * (bike ? 0.95 - bikeRadius : 0.72), z)).toBe(true)
      }
      for (let u = x - 4.001; u <= x + 4.01; u += 0.16) expect(block(u, 107)).toBe(false)
    }
  }
})

test('the arcade connects both vestibules without opening the houses behind them', () => {
  for (let x = 199.14; x <= 235.1; x += .1)
    expect(!!obstruction(at, wet, walk, x, 107, undefined, false)).toBe(false)
  for (const x of [203.25, 231.1]) {
    expect(at(x, 107)).toBeUndefined()
    expect(at(x, 110)).toBeDefined()
    expect(at(x, 107, 5)).toBeDefined()
  }
})

test('covered walks around Caltech Hall keep the main axes open', () => {
  for (const [left, right, z] of [[-102.5, -47, 57.7], [-18, 4, 58.4], [-103.5, 2, 124.95]])
    for (let x = left; x < right; x += .25)
      expect(!!obstruction(at, wet, walk, x, z, undefined, false), [x,z].join(",")).toBe(false)
  for (let z = 122; z < 129; z += .2)
    expect(!!obstruction(at, wet, walk, -32.5, z, undefined, true)).toBe(false)
  expect(obstruction(at, wet, walk, -47.8, 123.9, undefined, false)).toBeTruthy()
  expect(obstruction(at, wet, walk, -12, 91.75, undefined, false)).toBeTruthy()
})

test('both Turtle Pond decks carry walkers and bikes over the channels',()=>{
  for(const [x,z,X,Z] of [[-2.5,82,-1.06,87.82],[12.5,89,16.63,94.67]]){
    let previous=walk(x,z)
    for(let i=0;i<=40;i++){
      const u=x+(X-x)*i/40,v=z+(Z-z)*i/40
      for(const bike of [false,true]) expect(!!obstruction(at,wet,walk,u,v,undefined,bike)).toBe(false)
      expect(Math.abs(walk(u,v)-previous)).toBeLessThan(.06)
      previous=walk(u,v)
    }
    expect(walk((x+X)/2,(z+Z)/2)).toBeGreaterThan((walk(x,z)+walk(X,Z))/2+.3)
  }
})

test('the Fleming corner opens west to Orange Walk, with a sill and hedge on the north', () => {
  const blocked = (x,z) => !!obstruction(at, wet, walk, x, z, undefined, false)
  for (let x = 165; x < 184; x += .1) expect(blocked(x,107.25),String(x)).toBe(false)
  // Three walk-throughs show a pair of raised openings and a hedge,
  // not the northbound shortcut the old wall and pavement provided.
  for (const x of [170.8,173,173.3,174,175.85]) {
    for (const z of [104.95,105.19,105.48]) {
      expect(blocked(x,z)).toBe(true)
      expect(obstruction(at,wet,walk,x,z,undefined,true)).toBeTruthy()
      for (const h of [1,1.7,2.7]) expect(flightBlocked(at,wet,walk,x,z,walk(x,z)+h)).toBeTruthy()
    }
    for (const side of [-1,1]) {
      const start=side<0 ? 107.18 : 102.8
      const p={x,z:start}
      move(p,0,side*5,blocked)
      expect(side*(p.z-105.24)).toBeLessThan(-.3)
    }
  }
  for(const z of [106.95,107.19,107.25]) for(const [x,end] of [[155,199],[199,155]]) {
    for(const bike of [false,true]) {
      const p={x,z}
      move(p,end-x,0,(u,v)=>!!obstruction(at,wet,walk,u,v,undefined,bike))
      expect(p.x).toBeCloseTo(end,4)
    }
  }
  expect(blocked(173.3,109)).toBe(true)
  expect(blocked(170,105)).toBe(true)
})

test('both BBB stairs reach the sheltered landing and keep the pond crossing open', () => {
  const blocked = (x,z) => !!obstruction(at, wet, walk, x, z, undefined, false)
  for (let x = -67; x < -44; x += .1) {
    for (const z of [-31.55,-31.18,-30.95]) {
      expect(blocked(x,z), [x,z].join()).toBe(false)
      expect(Math.abs(walk(x,z)-walk(x+.1,z))).toBeLessThan(.2)
    }
  }
  for (let x = -63.6; x < -47.8; x += .1) expect(blocked(x,-34.25)).toBe(false)
  expect(walk(-67,-31.2)-walk(-56,-31.2)).toBeCloseTo(3.77)
  expect(walk(-45,-31.2)-walk(-56,-31.2)).toBeCloseTo(3.46)
  for (let z = -31.2; z > -35.1; z -= .1) expect(blocked(-55.88,z)).toBe(false)
  for (const x of [-63,-49]) expect(blocked(x,-32.14)).toBe(true)
  expect(blocked(-55.88,-35.56)).toBe(true)
  expect(blocked(-55.88,-30.33)).toBe(true)
})

test('both Annenberg exterior stairs climb straight through the second landing', () => {
  const blocked = (x,z) => !!obstruction(at,wet,walk,x,z,undefined,false)
  for (const [x,start,dir] of [[157.78,-241.43,1],[107.58,-219.57,-1]]) {
    let previous = walk(x,start-dir)
    for(let i=-9;i<=215;i++){
      const z = start+dir*i*.1
      expect(blocked(x,z),[x,z].join(',')).toBe(false)
      const h = walk(x,z)
      expect(Math.abs(h-previous)).toBeLessThan(.23)
      if(i>=0) expect(h).toBeGreaterThanOrEqual(previous-.001)
      previous=h
    }
    for (const [along,rise] of [[10.25,3.85],[21.5,7.7]]) {
      for(const offset of [-.6,0,.6])
        expect(walk(x,start+dir*(along+offset))).toBeCloseTo(walk(133,-217)+rise)
    }
    expect(blocked(x,start+dir*22.5)).toBe(true)
    for(const side of [-1,1]) expect(blocked(x+side*1.15,start+dir*6)).toBe(true)
  }
})

test('the camera cannot cross the gallery returns between storeys', () => {
  for (const [code, x] of [
    ['057', 178.172],
    ['057', 194.717],
    ['059', 239.402],
    ['059', 256.132],
  ]) {
    const b = buildings.find((o) => o.code === code)
    expect(at(x, 106.5, b.base + 5.5)?.code).toBe(code)
    expect(at(x, 106.5, b.base + 1.5)).toBeUndefined()
  }
})

test('the low gallery walls stop feet and wheels but leave the view open', () => {
  for (const [code, left, right] of [
    ['057', 178.13, 194.75],
    ['059', 239.37, 256.18],
  ]) {
    const b = buildings.find((o) => o.code === code)
    for (let i = 0; i < 5; i++) {
      const x = left + ((right - left) * (i + 0.5)) / 5
      for (const bike of [false, true]) {
        expect(!!obstruction(at, wet, walk, x, 105.58, undefined, bike)).toBe(true)
        expect(!!obstruction(at, wet, walk, x, 107.19, undefined, bike)).toBe(false)
      }
      expect(!!obstruction(at, wet, walk, x, 105.58, b.base + 1.73)).toBe(false)
      expect(at(x, 105.4, b.base + 3.24)?.code).toBe(code)
      expect(at(x, 105.4, b.base + 4.5)).toBeUndefined()
      expect(at(x, 107.8, b.base + 4.5)).toBeUndefined()
      expect(at(x, 107.8, b.base + 7.35)?.code).toBe(code)
    }
  }
})

test('both transverse arches lead out to the lawn at the turn', () => {
  for (const x of [267.14, 270.44]) {
    for (let z = 133.4; z < 136.56; z += 0.05) {
      for (const bike of [false, true])
        expect(!!obstruction(at, wet, walk, x, z, undefined, bike), [x, z, bike].join(',')).toBe(
          false,
        )
    }
  }
})

test('Ricketts opens at the twin arches and retains the wall between them', () => {
  const b = buildings.find((o) => o.code === '059')
  for (const z of [106.16, 107.62]) {
    for (let x = 261; x < 268; x += 0.09) {
      for (const bike of [false, true]) {
        if (obstruction(at, wet, walk, x, z, undefined, bike))
          throw Error('Blocked at ' + [x, z, bike])
      }
    }
    expect(at(265.4, z, b.base + 3.15)?.code).toBe('059')
  }
  for (let z = 106.8; z < 117.25; z += 0.1) {
    expect(!!obstruction(at, wet, walk, 263.71, z, undefined, true)).toBe(false)
  }
  for (const [x, z] of [
    [265.31, 106.89],
    [265.33, 109.77],
    [263, 105.09],
    [261.6, 110],
    [259.23, 108.71],
    [260, 104.98],
  ])
    expect(at(x, z, b.base + 1.4)?.code).toBe('059')
  for (let x = 243; x < 268; x += 0.1) {
    const z = x < 261 ? 107.19 : 107.19 + 0.43 * Math.min(1, (x - 261) / 2)
    if (obstruction(at, wet, walk, x, z, undefined, true)) throw Error('Blocked at ' + [x, z])
  }
})

test('both porticos have usable space behind their new column lines', () => {
  for(const [left,right] of [[178.13,194.75],[239.37,256.18]]) {
    for(let x=left+1;x<right-1;x+=.1)
      expect(!!obstruction(at,wet,walk,x,106.2,undefined,false)).toBe(false)
    expect(obstruction(at,wet,walk,left+(right-left)/5,105.15,undefined,false)).toBeTruthy()
  }
})

test('Moore Walk dining hall joins the east residence at ground level', () => {
  for(let x=94;x<=101;x+=.2) expect(at(x,-282)?.code).toBe('014')
  expect(at(97,-275)).toBeUndefined()
})

test('Lot 7 east-west drive stays clear of the stall row', () => {
  for (let x = 286; x <= 336; x += .25) {
    const z = -56.4 + (x - 286) * .93 / 50
    expect(!!obstruction(at, wet, walk, x, z, undefined, true), String(x)).toBe(false)
  }
})

test('all pedestrian routes clear the same obstacles as the player', () => {
  const routes = walkingRoutes({ ...d, buildings }, walk, wet)
  expect(routes.length).toBeGreaterThan(20)
  for (const { x, z, dx, dz, length } of routes) {
    for (let i = 1; i <= length - 1; i += .125) {
      const u = x + dx * i, v = z + dz * i
      if (obstruction(at, wet, walk, u, v)) throw Error('Blocked route at ' + [u,v])
    }
  }
})

test('the cycleway runs under the Church–Crellin bridge in both directions', () => {
  const bridge = buildings.find(b => b.code === '030')
  for (const bike of [true, false]) {
    const block = (x,z) => obstruction(at,wet,walk,x,z,undefined,bike)
    const player = {x:-112.76,z:12}
    move(player,0,22,block,false)
    expect(player.z).toBeCloseTo(34)
    move(player,0,-22,block,false)
    expect(player.z).toBeCloseTo(12)
  }
  expect(at(-112.76,23,bridge.base+4)).toBe(bridge)
  expect(at(-117,23)).toBe(bridge)
  expect(at(-108,23)).toBe(bridge)
})

test('scan path centerlines for new sustained bike obstructions', () => {
  const hits=[]
  for (const [id,[line]] of d.paths.entries()){
    let run=0, longest=0
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1], [X,Z]=line[i]
      const length=Math.hypot(X-x,Z-z)
      const n=Math.ceil(length*4)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n, a=x+(X-x)*t, b=z+(Z-z)*t
        if (Math.abs(a)>495 || b>561 || b< -575 || !obstruction(at,wet,walk,a,b,undefined,true)){
          run=0
          continue
        }
        run+=length/n
        longest=Math.max(longest,run)
      }
    }
    if(longest>2) hits.push([id,+longest.toFixed(2)])
  }
  if(process.env.PATH_AUDIT) console.log(JSON.stringify(hits))
  expect(hits).toEqual([])
},15000)

test('Broad Walk and the Mudd drive pass under solid upper floors', () => {
  for (const [code,x,z,dx,dz] of [['021',-216,129.3,20,0],['096',-165.2,-232,0,21]]) {
    const midX=x+dx/2, midZ=z+dz/2
    const building=buildings.find(b=>b.code===code)
    expect(at(midX,midZ,walk(midX,midZ)+2.2)).toBeUndefined()
    expect(at(midX,midZ,building.base+6)?.code).toBe(code)
    for(const bike of [false,true]){
      const player={x,z}
      const blocked=(u,v)=>obstruction(at,wet,walk,u,v,undefined,bike)
      move(player,dx,dz,blocked,false)
      expect(player.x).toBeCloseTo(x+dx)
      expect(player.z).toBeCloseTo(z+dz)
      move(player,-dx,-dz,blocked,false)
      expect(player.x).toBeCloseTo(x)
      expect(player.z).toBeCloseTo(z)
    }
  }
  expect(at(-205,132)?.code).toBe('021')
  expect(at(-168,-226)?.code).toBe('096')
})

test('P3 retaining walls contain the ramp on both sides', () => {
  for (const bike of [false,true]){
    const blocked=(z)=>!!obstruction(at,wet,walk,-60,z,undefined,bike)
    expect(blocked(402)).toBe(false)
    for (const side of [-1,1]) expect(blocked(402+side*5.74)).toBe(true)
  }
})

test('Broad café seating and tree well leave the cycleway open', () => {
  const blocked=(x,z)=>!!obstruction(at,wet,walk,x,z,undefined,true)
  for(const [x,z] of [[-161,-229],[-154,-229],[-151,-234]])
    expect(blocked(x,z)).toBe(true)
  for(let z=-248; z<=-210; z+=.25) expect(blocked(-165.2,z)).toBe(false)
})

test('lab corner paths and P3 approach stay clear along their entire length',()=>{
  for(const id of [23,29,463]){
    const [line]=d.paths[id]
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1], [u,v]=line[i]
      const count=Math.ceil(Math.hypot(u-x,v-z)*5)
      for(let j=0;j<=count;j++){
        const a=x+(u-x)*j/count, b=z+(v-z)*j/count
        for(const bike of [false,true])
          if(obstruction(at,wet,walk,a,b,undefined,bike))
            throw Error(JSON.stringify({id,a,b,bike}))
      }
    }
  }
  // The two surveyed lanes descend together, without a slab between them.
  expect(walk(-90,399.7)).toBeCloseTo(-7.71,3)
  expect(walk(-90,403)).toBeCloseTo(-7.71,3)
  for (const z of [399.7,403,406.4]) {
    expect(walk(-80,z)).toBeCloseTo(-6.70,3)
    expect(walk(-70,z)).toBeCloseTo(-5.69,3)
  }
})

test('covered paths keep overhead floors and garage columns solid',()=>{
  for(const [x,z] of [[-165,126],[-107,57.6],[453,-489]]){
    expect(at(x,z,walk(x,z)+1.8)).toBeUndefined()
    const roof=at(x,z,walk(x,z)+10)
    expect(roof,String(x)).toBeTruthy()
    expect(at(x,z,roof.base+6)).toBe(roof)
  }
  expect(at(456,-502,walk(456,-502)+1.8)).toBeTruthy()
})

test('Wilson approach clears Broad’s stepped roofs and reaches the Merkin court', () => {
  const broad = buildings.find(o => o.code === '096')
  // The one-storey annex and the two-storey block are about equally wide.
  for (const [x, roof] of [[-215, 7], [-209, 7], [-207, 10.5], [-201, 10.5]]) {
    expect(at(x, -215, broad.base + roof - 1)).toBe(broad)
    expect(at(x, -215, broad.base + roof + 1)).toBeFalsy()
  }
  // The stair tower and the three-storey block stand behind them.
  expect(at(-197, -216, broad.base + 16)).toBe(broad)
  expect(at(-205, -219, broad.base + 14)).toBe(broad)
  // Flight stays clear in front of the tower, above the ledge beside it.
  expect(at(-199.5, -211, broad.base + 13)).toBeFalsy()
  expect(at(-198, -212, broad.base + 11)).toBeFalsy()
  // The tower's cap stands above the rest of the roof.
  expect(at(-197, -216, broad.base + 18.5)).toBe(broad)
  expect(at(-197, -216, broad.base + 19.3)).toBeFalsy()
  expect(at(-180, -216, broad.base + 18.5)).toBeFalsy()
  for (let x = -220; x < -185; x++)
    expect(obstruction(at, wet, walk, x, 42, undefined, false)).toBeFalsy()
  expect(obstruction(at, wet, walk, -212, 33, undefined, false)).toBeTruthy()
})

test('the pool footway skirts the garden and reaches the field on foot and by bike', () => {
  const [path] = d.paths[24]
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [X, Z] = path[i],
      n = Math.ceil(10 * Math.hypot(X - x, Z - z))
    for (let k = 0; k <= n; k++) {
      const a = x + ((X - x) * k) / n,
        b = z + ((Z - z) * k) / n
      if (a > -157 || a < -192) continue
      for (const bike of [false, true]) {
        if (obstruction(at, wet, walk, a, b, undefined, bike)) throw Error([a, b, bike])
      }
    }
  }
})
