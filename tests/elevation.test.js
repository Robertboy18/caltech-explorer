import { alignPaths } from '../src/world/grounds/alignPaths'
import { ride } from '../src/gameplay/motion'
import { obstruction } from '../src/gameplay/navigation'
import { placeBuilding } from '../src/world/kit/foundations'
import { test, expect } from 'vitest'
import data from '../public/data/campus.json'
import { buildingIndex } from '../src/gameplay/geo'
import { waterEdges } from '../src/gameplay/water'
import { bridgeDeck } from '../src/world/grounds/relief'
import { grid, steps, treads, count, walk } from './terrainFixture'
import { stepIndex } from '../src/gameplay/stairs'
import { fairchild } from '../src/world/other/quads'
import { libraryRail } from '../src/world/fairchild/libraryWalk'
const buildings = data.buildings.map((b) => {
  const model = { ...b }
  placeBuilding(model, grid.elevation)
  return model
})
const at = buildingIndex(buildings)
const wet = waterEdges(data)
test('building perimeters stay inside foundation and roof height bounds', () => {
  const worst = []
  let edges = 0
  for (const b of buildings) {
    const base = b.base
    for (const ring of [b.p, ...b.holes])
      for (const [i, [x, z]] of ring.entries()) {
        const [X, Z] = ring[(i + 1) % ring.length],
          m = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z)))
        for (let j = 0; j < m; j++) {
          const u = x + ((X - x) * j) / m,
            v = z + ((Z - z) * j) / m,
            h = grid.elevation(u, v)
          if (
            h < base - b.foundationDepth ||
            h >= base + b.h ||
            !Number.isFinite(h)
          )
            worst.push([b.code, b.name, u, v, base - h])
          edges++
        }
      }
  }
  expect(worst).toEqual([])
  expect(edges).toBeGreaterThan(84000)
})
test('sample every path at half metre intervals and check stair contact', () => {
  let n = 0
  for (const [p] of alignPaths(data.paths)) {
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1],
        [c, d] = p[i],
        m = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) * 2))
      for (let j = 0; j <= m; j++) {
        const x = a + ((c - a) * j) / m,
          z = b + ((d - b) * j) / m
        if (Math.abs(x) > 495 || z > 561 || z < -575 || wet(x, z) || at(x, z))
          continue
        const y = grid.elevation(x, z),
          e = steps.height(x, z, y) - y
        if (e > 0.27 || e < 0 || !Number.isFinite(walk(x, z)))
          throw Error('invalid tread at ' + x + ',' + z)
        if (!Number.isFinite(y)) throw Error('invalid terrain')
        n++
      }
    }
  }
  expect(n).toBeGreaterThan(93000)
})
test('mapped steps support the rider and leave a clear lane between rails', () => {
  expect(count).toBe(25)
  expect(treads.some(([x,,z])=>Math.abs(x-82.88)<.5 && Math.abs(z+271)<1.6)).toBe(false)
  const east = treads.filter(([x,,z])=>Math.abs(x-104.36)<.2 && Math.abs(z+271)<1.6)
  expect(east.map(([,y,,,h])=>+(y+h/2).toFixed(2))).toEqual([3.64,3.79,3.94])
  expect(treads.length).toBeGreaterThan(145)
  for (const [x, y, z, , h] of treads) {
    expect(walk(x, z)).toBeGreaterThanOrEqual(y + h / 2 - 1e-5)
    expect(walk.railBlocked(x, z === -206.67 ? z + 1.35 : z, 0.52)).toBe(false)
  }
  expect(walk(-32.5, 92)).toBeCloseTo(bridgeDeck(92))
})
test('terrain interpolation follows both triangles on the original mesh', () => {
  const { p, index, elevation } = grid
  for (let i = 0; i < index.length; i += 3 * 71) {
    const tri = [index[i], index[i + 1], index[i + 2]]
    const avg = (read) => tri.reduce((a, v) => a + read(v), 0) / 3
    const x = avg((v) => p.getX(v)),
      z = avg((v) => p.getZ(v))
    expect(elevation(x, z)).toBeCloseTo(
      avg((v) => p.getY(v)),
      5,
    )
  }
})

test('road, driveway and footpath polygon edges stay on continuous terrain', () => {
  let total = 0
  for (const [kind, ...rings] of data.surfaces) {
    if (!['Path', 'Road', 'Driveway'].includes(kind)) continue
    total++
    for (const ring of rings)
      for (const [i, [x, z]] of ring.entries()) {
        const [X, Z] = ring[(i + 1) % ring.length],
          n = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) * 2))
        let last = grid.elevation(x, z)
        for (let j = 1; j <= n; j++) {
          const u = x + ((X - x) * j) / n,
            v = z + ((Z - z) * j) / n,
            h = grid.elevation(u, v)
          if (!Number.isFinite(h) || Math.abs(h - last) > 0.65)
            throw Error(
              kind + ' at ' + u + ',' + v + ' changes by ' + (h - last),
            )
          last = h
        }
      }
  }
  expect(total).toBeGreaterThan(700)
})

test('the two west pond stairs descend from measured crests to a shared sunken entry', () => {
  // B23 returns between z=-31.93 and -30.43 on the narrow strip next to the pool.
  for (const [x, y] of [
    [-67, 1.11],
    [-63.75, -0.5],
    [-61, -2.02],
    [-56, -2.67],
    [-48.5, -1.1],
    [-45, 0.85],
    [-37, 0.84],
  ])
    expect(Math.abs(walk(x, -31.26) - y), String(x)).toBeLessThan(0.25)
  for (let x = -60.3; x < -51.86; x += 0.25) {
    for (let z = -35.55; z < -30.5; z += 0.25)
      expect(walk(x, z), [x, z].join()).toBeCloseTo(-2.67, 2)
  }
  for (let x = -69; x < -37; x += 0.07) {
    const z = -31.39
    expect(Math.abs(walk(x + 0.07, z) - walk(x, z)), String(x)).toBeLessThan(0.21)
    expect(obstruction(at, wet, walk, x, z, undefined, true), String(x)).toBeFalsy()
  }
})

test('a bicycle can cross the west pond stairs both ways but cannot drop through either rail', () => {
  const blocked = (x, z, wheel) => obstruction(at, wet, walk, x, z, undefined, true, wheel)
  const p = { x: -43.29, z: -31.207, yaw: -Math.PI / 2 }
  ride(p, 0, 25, walk, blocked)
  expect(p.x).toBeCloseTo(-68.29)
  ride(p, 0, -25, walk, blocked)
  expect(p.x).toBeCloseTo(-43.29)
  expect(p.fall).toBeUndefined()
  for (const x of [-64, -62, -50, -48]) {
    expect(blocked(x, -31.19, false)).toBeFalsy()
    for (const z of [-32.15, -30.525]) {
      expect(blocked(x, z, true)).toBeTruthy()
      expect(obstruction(at, wet, walk, x, z, walk(x, -31.22) + 0.935, false)).toBeTruthy()
    }
  }
  expect(walk.solids.hits(-64.012, -33.86, 0.01, 2.02, 2.05)).toBe(true)
  expect(walk.solids.hits(-64.012, -33.86, 0.01, 2.06, 2.26)).toBe(false)
})

test('both south gallery flights stop at the brick and line up with the second arch', () => {
  for(const x of [-42.6833,-22.2167]) {
    const flight=steps.landings.find(f=>Math.abs(f.x-x)<.01 && f.z===130.55)
    expect(flight.z-flight.length).toBeCloseTo(127.7)
    for(let z=126;z<132;z+=.1) expect(walk.railBlocked(x,z,.52)).toBe(false)
    for(const side of [-1,1]) expect(walk.railBlocked(x+side*1.18,129,.22)).toBe(true)
  }
})

test('Turtle Pond stair rails end at the crest', () => {
  expect(walk.railBlocked(-1,103.14,.22)).toBe(true)
  expect(walk.railBlocked(-5,103.45,.22)).toBe(false)
})

test('Caltech Hall west stairs cover the slope between the shrub borders', () => {
  for(let x=-100.9;x<-95;x+=.25) {
    expect(walk.railBlocked(x,101,.52)).toBe(false)
    for(const z of [99.1,102.9]) {
      expect(walk.railBlocked(x,z,.22)).toBe(true)
      expect(walk(x,z)).toBeCloseTo(walk(x,101),2)
    }
  }
})

test('Broad walk has shallow steps, a landing and a steeper upper flight', () => {
  const flights = steps.landings.filter(f => Math.abs(f.z + 206.6) < .1 && f.x < -200)
  expect(flights).toHaveLength(2)
  for (const f of flights) {
    expect(f.width).toBeCloseTo(5.54)
    for (const z of [-209.37,-206.67,-203.97])
      expect(walk.railBlocked(f.x+1,z,.23)).toBe(true)
  }
  const height = x => walk(x, -208.02)
  expect(height(-205) - height(-206)).toBeGreaterThan(2 * (height(-217) - height(-218)))
  expect(height(-208)).toBeCloseTo(height(-210), 1)
  for (let x = -220; x <= -202; x += .1) {
    for (const z of [-208.02,-205.32]) expect(walk.railBlocked(x,z,.52)).toBe(false)
    expect(Math.abs(height(x) - height(x - .1))).toBeLessThan(.24)
  }
})

test('North Field reaches its fence above the dip and P3 has a level roof and two flights', () => {
  for (const z of [324, 342, 354, 375, 387]) {
    expect(walk(-59,z)).toBeCloseTo(walk(-65,z), 0)
    expect(walk(-59,z)-walk(-57,z)).toBeGreaterThan(2)
  }
  // The flat roof ends at the pitch. Facilities driveway 1840 and
  // the B23 points put BOTH lanes at z=403..403.5 in the open cut.
  for (const x of [-97,-89,-81,-73,-67]) {
    expect(walk(x,393)).toBeCloseTo(-3.76,3)
    const y = x < -95 ? -8.215 + (x+95)*.06 : -6.70 + (x+80)*.101
    expect(walk(x,403)).toBeCloseTo(y,3)
  }
  // Check the old stair probes for continuous pavement and every
  // actual tread down the return beside the tennis walk.
  for (let i=0;i<16;i++) {
    const x=-74.15-i*.3125
    expect(walk(x,403.5)).toBeCloseTo(-6.70 + (x+80)*.101,3)
    const u = i<8 ? -55.375-(i+.5)*.375 : -58+(i-7.5)*.375
    expect(walk(u,i<8 ? 283.8 : 285.5)).toBeCloseTo(-2.81-(i+1)*.1625,4)
  }
})

test('Cahill east overhang clears walkers outside the lobby and columns', () => {
  expect(at(-55, 232)).toBeFalsy()
  expect(at(-58, 232)?.code).toBe('017')
  expect(at(-56.09, 237.5)?.code).toBe('017')
})

test('Spalding east steps rise to the automatic door and stop inside the vestibule', () => {
  for (let i = 0; i < 4; i++)
    expect(walk(-142.35 + .5*i, 231.57)).toBeCloseTo(-.57 - .13*i)
  expect(walk(-137.55,231.57)).toBeCloseTo(-.96)
  expect(walk(-137.22,231.57)).toBeCloseTo(-1.065)
  expect(walk(-136.92,231.57)).toBeCloseTo(-1.17,1)
  // The projection is south of the doorway. The north end panel
  // returns to a wall and the narrow backstop remains solid.
  for (const z of [228.16,229.415,230.66]) {
    expect(!!at(-161, z)).toBe(false)
    expect(!!at(-162.2, z)).toBe(true)
  }
  expect(!!at(-159, 233)).toBe(true)
  expect(!!at(-161, 227.3)).toBe(true)
  expect(!!at(-162.2, 227.3)).toBe(true)
  expect(!!at(-161, 233)).toBe(true)
})

test('Browne porch, Jorgensen stairs and the walled walk remain accessible', () => {
  const blocked = (x,z) => !!obstruction(at,wet,walk,x,z)
  for(let z=-11;z<=-4.5;z+=.25) expect(blocked(162.2,z)).toBe(false)
  expect(blocked(162.2,-3)).toBe(true)
  for(let z=-37;z>=-75;z-=.5) expect(blocked(151,z)).toBe(false)
  for(const x of [149.94,152.14]) {
    expect(blocked(x,-65)).toBe(true)
    expect(blocked(x,-75)).toBe(false)
  }
  for(const z of [-40.1,-38.6]) expect(blocked(147,z)).toBe(true)
  for(let x=151;x>143.4;x-=.1) expect(blocked(x,-39.35)).toBe(false)
  for(let z=-39.35;z>=-43.5;z-=.1) expect(blocked(143.49,z)).toBe(false)
  expect(walk(150,-39.35)-walk(143.49,-43)).toBeCloseTo(3.24,1)
})

test('Browne west opening connects to the north porch and courtyard gates close their spans', () => {
  const blocked = (x,z) => !!obstruction(at,wet,walk,x,z)
  for(let x=155;x<=163;x+=.1) expect(blocked(x,-5.15)).toBe(false)
  for(const [x,z] of [[160.73,29],[160.73,37],[252.5,70.72],[260.29,67]])
    expect(blocked(x,z)).toBe(true)
})

test('Page steps and the two approaches to the North Houses landing are walkable', () => {
  for (const [x,z,dx,dz,n] of [[175.90,63,0,-.1,30],[176.66,63,0,-.1,30],[177.45,63,0,-.1,30],[237,50,0,-.1,40],[247,46.2,-.1,0,100]]) {
    let previous=walk(x,z)
    for(let i=1;i<=n;i++){
      const u=x+i*dx, v=z+i*dz
      expect(!!obstruction(at,wet,walk,u,v),[u,v].join(',')).toBe(false)
      expect(Math.abs(walk(u,v)-previous)).toBeLessThan(dx ? .02 : .2)
      previous=walk(u,v)
    }
    expect(previous-walk(x,z)).toBeGreaterThan(.55)
  }
})

test('the North Houses porch ends at the olive planters and clears the path under the clock', () => {
  const clear = (x, z, y, bike = true) =>
    expect(!!obstruction(at, wet, walk, x, z, y, bike), String([x, z, y])).toBe(false)
  const blocked = (x, z, y) =>
    expect(!!obstruction(at, wet, walk, x, z, y, false), String([x, z, y])).toBe(true)
  for (let z = 78; z < 92; z += 0.1) clear(209.8, z)
  for (let z = 74; z < 84; z += 0.1) clear(204.55, z)
  for (let x = 195.35; x < 201.55; x += 0.1) clear(x, 84.41)
  for (let z = 84.94; z < 91; z += 0.1) clear(220.49, z)
  for (const x of [189.95, 202.14, 208.15, 225.7, 230.9]) {
    blocked(x, 85.2, 2.76)
    clear(x, 85.2, 3.57, false)
    clear(x, 87.3, 2.76, false)
  }
  // End walls, mail bank, clock-side sorting station and the shared gate.
  for (const [x, z] of [
    [223.1, 85.53],
    [201.44, 85.65],
    [207.59, 85.31],
    [209.8, 77.35],
    [199.27, 85.74],
    [197.3, 83.07],
    [226.12, 87.96],
  ])
    blocked(x, z)
  clear(204.55, 77.35)
})

test('Annenberg southwest porch is open below the upper floors and south steps lead to the doors', () => {
  const blocked = (x,z) => !!obstruction(at,wet,walk,x,z)
  for(let z=-212;z>=-218.6;z-=.1) expect(blocked(111.3,z)).toBe(false)
  expect(at(111.3,-218,walk(111.3,-218)+5)?.code).toBe('016')
  expect(at(106.1,-220,walk(106.1,-220)+5)).toBeUndefined()
  expect(blocked(111.3,-220)).toBe(true)
  const stair=steps.landings.find(f=>Math.abs(f.x-134.3)<.01 && Math.abs(f.z+214.8)<.1)
  expect(stair?.dx).toBeCloseTo(0)
  expect(stair.width).toBeCloseTo(3.6)
  expect(stair.z-stair.length).toBeCloseTo(-216.6)
  for(let z=-207;z>=-216.6;z-=.1) {
    expect(blocked(134.3,z)).toBe(false)
    expect(Math.abs(walk(134.3,z)-walk(134.3,z-.1))).toBeLessThan(.24)
  }
})

test('Watson opens to the terrace while walls, basin and seating stay solid', () => {
  expect(at(89.5, -165.1)).toBeUndefined()
  expect(wet(89.5, -165.1)).toBe(true)
  expect(at(100, -184)?.code).toBe('095')
  for (const bike of [false, true]) {
    const blocked = (x, z) => !!obstruction(at, wet, walk, x, z, undefined, bike)
    expect(blocked(89.5, -165.1)).toBe(true)
    expect(blocked(80.62, -162.94)).toBe(true)
    expect(blocked(86, -156)).toBe(false)
    expect(blocked(194.25, 39.05)).toBe(true)
    expect(blocked(200, 39.05)).toBe(false)
  }
})

test('Beckman approach, service drive and Orange Walk stay passable', () => {
  expect(walk(-22, -143)).toBeCloseTo(3.63, 1)
  for (const bike of [false, true]) {
    const blocked = (x, z) => !!obstruction(at, wet, walk, x, z, undefined, bike)
    // The old 24-way ring put a post here. Check the actual set of 32
    // around the south entrance and leave the former location clear.
    expect(blocked(-19.19,-144.23)).toBe(false)
    for (let i=0; i<32; i++) {
      const t=(i+.5)*Math.PI/16
      expect(blocked(-22+21.55*Math.sin(t),-165.6+21.55*Math.cos(t))).toBe(true)
    }
    for (const [x,z] of [[-17.15,-132],[174,29],[149,154]])
      expect(blocked(x,z), [x,z].join(',')).toBe(true)
    for (const [x,start,end] of [[-22,-144,-129],[155,-100,-77],[154,152,168]])
      for (let z=start; z<=end; z+=.5)
        expect(blocked(x,z), [x,z].join(',')).toBe(false)
  }
})

test('rideable path segments have no vertical jumps above tread clearance', () => {
  let samples = 0
  for (const [line] of alignPaths(data.paths)) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [X, Z] = line[i]
      const intervals = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) * 4))
      let previous
      for (let j = 0; j <= intervals; j++) {
        const a = x + (X - x) * j / intervals
        const b = z + (Z - z) * j / intervals
        if (obstruction(at, wet, walk, a, b, undefined, true)) {
          previous = undefined
          continue
        }
        const h = walk(a, b)
        if (!Number.isFinite(h) || (previous !== undefined && Math.abs(h - previous) > .27))
          throw Error('Unexpected height change at ' + [a, b, previous, h])
        previous = h
        samples++
      }
    }
  }
  expect(samples).toBeGreaterThan(150000)
}, 15000)

test('Kellogg and Dabney brick stairs climb west between level landings', () => {
  for (const [foot,head,z,rise] of [[13,7,125.76,1.78],[10,6,57.95,1.95]]) {
    const flight = steps.landings.find(f=>f.x===foot && f.z===z)
    expect(flight.length).toBe(foot-head)
    const blocked = (x, z, wheel) => obstruction(at, wet, walk, x, z, undefined, true, wheel)
    const p = { x: foot + 1, z, yaw: -Math.PI / 2 }
    const distance = foot - head + 2
    ride(p, 0, distance, walk, blocked)
    expect(p.x).toBeCloseTo(head - 1)
    expect(p.fall).toBeUndefined()
    ride(p, 0, -distance, walk, blocked)
    expect(p.x).toBeCloseTo(foot + 1)
    expect(p.fall).toBeUndefined()
    expect(walk(head-.2,z)-walk(foot+.2,z)).toBeCloseTo(rise,1)
    for (let x=foot;x>=head;x-=.125) expect(walk.railBlocked(x,z,.52)).toBe(false)
  }
})

test('Bridge Annex clears the arcade and stays one story between the taller labs', () => {
  const model = code => buildings.find(b => b.code === code)
  const annex = model('034')
  expect(annex.base + annex.h).toBeGreaterThanOrEqual(.9 + 4.42)
  // Facade rows are spaced at approximately four meters per floor.
  expect(Math.round(annex.h / 4)).toBe(1)
  for (const wing of ['033E', '033W']) expect(Math.round(model(wing).h / 4)).toBe(3)
})

test('east courtyard stair has matching rails and an open center',()=>{
  for(const x of [-21.09,-44.1]){
    expect(steps.blocked(x,148,.52)).toBe(false)
    for(const side of [-1,1])expect(steps.blocked(x+side*1.035,148,.2)).toBe(true)
  }
})

test('east auditorium stairs have two broad flights and an open level landing', () => {
  const z = -165.3
  const flights = steps.landings.filter(f => f.z === z)
  expect(flights.map(f => f.width)).toEqual([9,7.6])
  for (const f of flights) {
    expect(walk.railBlocked(f.x-1,z+f.width/2,.25)).toBe(true)
    expect(walk.railBlocked(f.x-1,z,.5)).toBe(false)
  }
  for(let x=13.3;x<17.6;x+=.1) {
    expect(walk(x,z)).toBeCloseTo(2.5,2)
    expect(walk.railBlocked(x,z+4,.05)).toBe(false)
  }
})

test('Beckman Institute pool walks stay clear and rise gradually from the auditorium', () => {
  for (const z of [-171.65, -160.95]) {
    for (const bike of [false, true])
      expect(!!obstruction(at, wet, walk, -100, z, undefined, bike)).toBe(false)
    expect(walk(-61,z)).toBeCloseTo(3.84, 2)
    for (let x=-61; x < -51; x+=.5)
      expect(Math.abs(walk(x+.5,z)-walk(x,z))).toBeLessThan(.055)
  }
})

test('paved approaches have no deep trough between the two shoulders', () => {
  // Compare the actual triangles underfoot, including the coarser outer grid.
  for (const [x,z,dx,dz] of [
    [-429,137,0,4], [-430,179,0,4], [439,-476,3,3],
    [-212,-124,0,4], [-203,-124,0,4], [-116,-228,3,3],
    [21,-202,0,4], [187,-166,0,4], [106,152,3,-3],
    [-170,156,3,-3], [-84,-30,0,4], [32,-559,4,0],
  ]) {
    const lowSide = Math.min(grid.elevation(x-dx,z-dz),grid.elevation(x+dx,z+dz))
    expect(lowSide-grid.elevation(x,z), `dip at ${x},${z}`).toBeLessThan(.22)
  }
})

test('Hill and California sidewalks are level across the verge up to the wall', () => {
  for (let z=40;z<=185;z+=5)
    expect(grid.elevation(359.65,z)).toBeCloseTo(grid.elevation(365,z),2)
  for (let x=235;x<=358;x+=4)
    expect(grid.elevation(x,187.75)).toBeCloseTo(grid.elevation(x,192),2)
})

test('Keck terrace follows four risers and leaves the Spalding doors accessible', () => {
  for(let i=0;i<4;i++)
    expect(walk(70.3-i*.58,-116.6)).toBeCloseTo(.76+.155*i,3)
  expect(walk(70.3,-120.7)).toBeCloseTo(.605,2)
  expect(!!obstruction(at,wet,walk,65.7,-117.3,undefined,true)).toBe(true)
  for(let z=-7;z<1;z+=.25)
    expect(!!obstruction(at,wet,walk,68.685,z,undefined,true)).toBe(false)
})

test('Cahill entrance, rails and Wilson corner leave clear pedestrian routes', () => {
  const blocked = (x,z) => !!obstruction(at,wet,walk,x,z)
  for (let x=-51;x>=-65.1;x-=.25) {
    expect(blocked(x,228.7),String(x)).toBe(false)
    if(x<=-54)expect(walk(x,228.7)).toBeCloseTo(-1.92,1)
  }
  for(let z=228.7;z<230.15;z+=.2)expect(blocked(-65.1,z)).toBe(false)
  for(const [x,z] of [[-65.1,231.1],[-80,216.95],[-124.1,220],[-57.47,223],[-232.55,230],[-219.55,219]])
    expect(blocked(x,z),[x,z].join(',')).toBe(true)
  for(const [x,z] of [[-85,215],[-221,221],[-234.79,231]])expect(blocked(x,z)).toBe(false)
})

test('Synchrotron parapet aligns with the Downs roof cap', () => {
  const roof = code => {
    const {base,h} = buildings.find(b => b.code === code)
    return base + h
  }
  expect(roof('049') + .452).toBeCloseTo(roof('047') + .07, 4)
})

test('Spalding wall borders the sidewalk along its entire length', () => {
  for (let x = -219; x <= -161; x++) {
    expect(!!obstruction(at,wet,walk,x,216.2)).toBe(true)
    expect(!!obstruction(at,wet,walk,x,215.6)).toBe(false)
  }
})

test('Ginsburg connector blocks flight through the glass but clears the drive', () => {
  for(const z of [172,173.7,175]){
    expect(!!obstruction(at,wet,walk,37,z)).toBe(false)
    expect(!!obstruction(at,wet,walk,37,z,8)).toBe(true)
    expect(!!obstruction(at,wet,walk,37,z,13)).toBe(false)
  }
  for(const x of [49.35,61.7])
    for(let z=178.5;z<188;z+=.5)
      expect(!!obstruction(at,wet,walk,x,z)).toBe(false)
})

test('Young and Wellness North have separate low roofs and open Arden approaches', () => {
  const blocked = (x,z) => !!obstruction(at,wet,walk,x,z)
  const young = buildings.find(b => b.code === '008')
  const north = buildings.find(b => b.code === '308')
  expect(young.name).toBe('Young Health Center')
  expect(young.h).toBeLessThan(4)
  expect(north.h).toBeLessThan(5)
  expect(blocked(30,210.42)).toBe(true)
  expect(blocked(24.15,210.42)).toBe(false)
  expect(blocked(50,232.6)).toBe(true)
  expect(blocked(74.25,253)).toBe(true)
  for (let x=26;x<79;x++) expect(blocked(x,240.5-(x-26)*.18)).toBe(false)
  for (let z=242;z<269;z++) expect(blocked(35.57+.09*(z-241),z)).toBe(false)
})

test('Young lot screen wraps the back and sides without closing the fork or door approaches', () => {
  const blocked = (x,z) => !!obstruction(at,wet,walk,x,z)
  for (const [x,z] of [[70,272.5],[57,258],[75,255]]) expect(blocked(x,z)).toBe(true)
  for (let z=237;z<268;z++) expect(blocked(62.8+.38*(z-240),z)).toBe(false)
  // Keep the player centre outside the 0.82 m building clearance.
  for (let x=36.25;x<=38;x+=.25) expect(blocked(x,269.2)).toBe(false)
  for (let z=241;z<243.3;z+=.25) expect(blocked(25.8,z)).toBe(false)
})

test('Dabney steps span the walk between both handrails', () => {
  for (const x of [152.35,154.45,156.5])
    for (let i=0;i<8;i++)
      expect(walk(x,187.55-(i+.5)*.45)).toBeCloseTo(-5.04+(i+1)*.155,2)
  for (const x of [152.265,156.635]) expect(walk.railBlocked(x,185,.22)).toBe(true)
})
test('the lane below Moore follows the surveyed dip, with a smooth crossfall between both stair aprons', () => {
  // LA-B23 class 2 medians in four-metre bins; no paving edits on the lane.
  const section = [2.2,2.14,2.17,2.18,2.14,2.05,2,1.92,1.85,1.8,1.74,1.69,1.67,1.71,1.8,1.95,2.07,2.23,2.27,2.36]
  for (const [i, y] of section.entries()) {
    for (const z of [-207,-206,-205,-204])
      expect(Math.abs(walk(28+4*i,z)-y)).toBeLessThan(.14)
  }
  for(let j=0;j<=20;j++){
    const z=-208.2+j*.2
    let y=walk(14,z)
    for(let x=14.25;x<=103;x+=.25){
      const next=walk(x,z)
      expect(Math.abs(next-y)).toBeLessThan(.035)
      y=next
    }
  }
})
test('the California sidewalk opposite Athletics has a level cross section and a continuous grade', () => {
  for (let x = -105; x <= -50; x++) {
    const y = grid.elevation(x, 188)
    for (const z of [186.4, 187, 188.5])
      expect(grid.elevation(x, z)).toBeCloseTo(y, 3)
    expect(Math.abs(grid.elevation(x + 1, 188) - y)).toBeLessThan(.01)
  }
})

test('the Fairchild terrace is level to its rail above a shallow surveyed lawn', () => {
  const deck = stepIndex(), boxes = []
  fairchild({ tread: deck.add, box: (...a) => boxes.push(a), cyl() {}, quad() {} }, { base: -1.93 }, grid.elevation)
  const floor = (x, z) => deck.height(x, z, grid.elevation(x, z))
  for (let x = 53.4; x <= 57.9; x += .25)
    for (let z = 26; z <= 52.5; z += .5) expect(floor(x, z)).toBeCloseTo(-.65)
  // Sample the rendered terrain, not just the analytic survey. Exposed
  // terrain at slab height flickers through the pavement as the camera moves.
  for (let x = 53.4; x <= 57.8; x += .2)
    for (let z = 25.4; z < 53.17; z += .25)
      expect(floor(x,z) - grid.elevation(x,z)).toBeGreaterThan(.01)
  // The drop is a wall under the rail. Beyond it the lawn is nearly flat.
  for (let z = 31; z <= 47; z += 1) expect(libraryRail(57.5, z, 0, .22)).toBe(true)
  for (let x = 58.2; x <= 66; x += .6) {
    expect(Math.abs(floor(x, 39.27) + 3.1)).toBeLessThan(.1)
    for (let z = 30; z <= 48.5; z += .5) {
      expect(floor(x, z)).toBeGreaterThan(-3.2)
      expect(Math.abs(floor(x + .6, z) - floor(x, z))).toBeLessThan(.2)
    }
  }
  // Each fence bay on the two returns stands on the grade it crosses.
  const bases = boxes.filter(a => a[6] === '#984f37' && a[4] === 1.2 && a[0] > 58)
  expect(bases.length).toBeGreaterThan(6)
  for (const [x, y, z, w] of bases) {
    const g = [-1, 0, 1].map(i => grid.elevation(x + i * w / 2, z))
    expect(y + .6).toBeGreaterThan(Math.min(...g) + .3)
    expect(y - .6).toBeLessThan(Math.min(...g))
    expect(y + .6 - Math.max(...g)).toBeLessThan(1)
  }
})

test('the South Houses lawn stays at the arcade datum through the back walk', () => {
  for (const x of [205,217,229]) {
    for (let z=120; z<=132; z+=.5) {
      expect(Math.abs(walk(x,z)+1.45), [x,z].join(',')).toBeLessThan(.11)
    }
  }
})

test('Page leaves a level path by the former stair and closes the sides of the new flight', () => {
  for (let z = 60; z <= 63; z += .1) {
    expect(!!obstruction(at,wet,walk,173.1,z)).toBe(false)
    expect(Math.abs(walk(173.1,z)-walk(173.1,63))).toBeLessThan(.12)
  }
  for (const x of [175.35, 177.97]) {
    for (const ride of [false,true]) {
      for (const z of [60.1,61]) expect(obstruction(at,wet,walk,x,z,undefined,ride)).toBeTruthy()
      expect(!!obstruction(at,wet,walk,x,63,undefined,ride)).toBe(false)
    }
  }
  expect(steps.solids.hits(176.66,60,.1,2.07,2.3)).toBe(true)
  expect(steps.solids.hits(174.64,61.86,.11,-.89,-.22)).toBe(true)
  expect(steps.solids.hits(174.64,61.86,.11,.3,1.99)).toBe(false)
  expect(steps.solids.hits(176.66,60,.1,-.45,1.75)).toBe(false)
})
