import { test, expect } from 'vitest'
import { acceptMove, advanceMotion, cutsCorner, talkTo, studentPosition, walkStep } from '../rooms/motion.js'
import { teammateLanding } from '../rooms/teleport.js'
import { createWorld } from '../rooms/world.js'
import { tickObjects, cannonHeight } from '../rooms/objects.js'
import { ground, routes, staticBlock, cannonBase } from '../rooms/playfield.js'
import { readFileSync } from 'node:fs'
import { applyFall, cartCrowded, studentAt } from '../src/together/movement.js'
import { cartHalfLength } from '../src/gameplay/cartStops.js'
import { lectureHeight } from '../src/world/lectures/lectureTiers.js'
import { helperDelay, cannonX, cannonZ, cannonAngle } from '../src/gameplay/roomRules.js'
import { buddyAt, companion } from '../src/gameplay/buddy.js'
import { stridePhase } from '../src/gameplay/stroll.js'

function setup() {
  const a = { id: 1 }
  const b = { id: 2 }
  const s = { world: createWorld(Date.UTC(2026, 11, 20, 22)), players: [a, b], carts: [] }
  const pose = (x, z, mode = 0) => ({
    x,
    z,
    mode,
    y: ground(x, z),
    room: '',
    pitch: 0,
    yaw: Math.PI / 2,
    sitting: false,
  })
  const move = (p, position, t, jump = false) => {
    const result = acceptMove(s, p, position, t, jump)
    if (result.pose) p.pose = result.pose
    return result
  }
  return { s, a, b, pose, move, m: s.world.motion }
}

test.each([[-4.05,10.64], [4.05,10.64], [-4.05,10.88], [4.05,10.88]])(
  'an occupied arrival under the arch at %s, %s stays in the original Fleming hall', (x,z) => {
  const {a,b,move,pose} = setup()
  const from = {...pose(x, z),room:'057',y:0}
  expect(move(b,from,0,true).pose).toMatchObject(from)
  const result = move(a,from,50,true)
  expect(result.correct).toBe(true)
  expect(result.pose.z).toBeLessThan(10.88)
  expect(Math.hypot(result.pose.x-x, result.pose.z-from.z)).toBeGreaterThanOrEqual(.58)
})

test.each([[0,10.74],[-5.48,15.46],[5.48,13.76]])('a requested doorway landing at %s, %s stays indoors', (x,z) => {
  const {a,move,pose} = setup()
  const from = {...pose(x,z),room:'057',y:0}
  const result = move(a,from,0,true)
  expect(result.correct).toBe(true)
  expect(result.pose.room).toBe('057')
  expect(result.pose.z < 10.67 || result.pose.z > 11.4 || Math.abs(result.pose.x) >= 1.2).toBe(true)
  expect(Math.abs(result.pose.x) <= 5.33 || Math.abs(result.pose.z-z) >= .93).toBe(true)
})

test('server sweeps moving vehicles and the same knockdown clock drives both visitors', () => {
  const { s, m, a, b, move, pose } = setup()
  move(a, pose(-26, -28, 2), 0)
  move(b, pose(-24, -28), 0)
  expect(move(a, pose(-24.8, -28, 2), 100).changed).toBe(true)
  const fallen = structuredClone(m)
  const local = {}
  const remote = {}
  expect(move(b, pose(-16, -28), 1100, true).pose).toBeNull()
  for (const t of [100, 430, 1000, 3700]) {
    expect(applyFall(local, 0, m, b.id, t)).toBe(true)
    expect(applyFall(remote, 0, fallen, b.id, t)).toBe(true)
    expect(local).toEqual(remote)
    if (t === 1000) expect(local.knockdown.tilt).toBe(1)
  }
  expect(advanceMotion(s, 4100)).toBe(true)
  expect(m.falls).toEqual({})
  expect(b.recovered).toBe(4100)
  expect(applyFall(local, 0, m, b.id, 4100)).toBe(false)
  // Up where they landed, a little further along the blow.
  expect(local.x).toBeGreaterThan(-24)
  expect(local.x).toBeCloseTo(b.pose.x, 1)
})

test('jump, level change, cart passenger and implausible input cause no impacts', () => {
  const { s, m, a, b, pose, move } = setup()
  move(a, pose(-26, -28, 2), 0)
  move(b, pose(-24, -28), 0)
  expect(move(a, pose(-2, -28, 2), 150).pose).toBeNull()
  expect(move(a, pose(-24.8, -28, 2), 200, true).jump).toBe(true)
  b.pose.y += 3
  move(a, pose(-23.6, -28, 2), 300)
  s.carts.push({ driver: a.id, passenger: b.id, x: -23.6, z: -28, yaw: Math.PI / 2 })
  b.pose = a.pose
  expect(move(a, pose(-22.4, -28, 2), 400).pose).toBeTruthy()
  expect(m.falls).toEqual({})
})

test('physical separation permits moving apart, indoor floor isolation and cart blocking', () => {
  const { a, b, s, move, pose } = setup()
  move(a, pose(-26, -28), 0)
  move(b, pose(-25, -28), 0)
  // Meeting someone on foot is settled on the mover's screen, which lags this
  // room's view of them. Refusing it here snapped walkers back.
  expect(move(a, pose(-24.8, -28), 100).pose).toBeTruthy()
  expect(move(a, pose(-26.5, -28), 200).pose).toBeTruthy()
  s.carts.push({ x: -25, z: -28, yaw: 0 })
  b.pose = { ...pose(0, 1), room: '043-1', y: 0 }
  expect(move(a, pose(-25.8, -28), 300).pose).toBeNull()
  const c = { ...b.pose, room: '043-2' }
  expect(move(a, c, 350, true).pose).toEqual(c)
  expect(move(a, { ...c, x: c.x + 0.5 }, 450).pose).toBeTruthy()
  expect(move(a, { ...c, sitting: true }, 500).pose).toBeNull()
})

test('server uses baked ground solids and permits jumps only to a clear destination', () => {
  const { a, move, pose } = setup()
  expect(staticBlock(0, 0)).toBe(true)
  expect(staticBlock(0, -1)).toBe(false)
  move(a, pose(0, -1), 0)
  expect(move(a, pose(0, 1), 300).pose).toBeNull()
  expect(move(a, pose(0, 1), 400, true).pose).toBeTruthy()
  expect(move(a, pose(0, 0), 500, true).pose).toBeNull()
})

test('the same student falls and returns on every client including late arrivals', () => {
  const { s, m, a, move, pose } = setup()
  const start = studentPosition(m, 0, 100)
  move(a, pose(start.x - 2, start.z, 2), 0)
  expect(move(a, pose(start.x - 1, start.z, 2), 100).changed).toBe(true)
  const record = structuredClone(m.students[0])
  const person = routes[0],
    route = person.paths[m.period]
  const local = studentPosition(m, 0, 1700)
  expect(local.fall).toBe(1)
  expect(studentAt(person, route, false, m.period, 1700, record)).toEqual(local)
  expect(advanceMotion(s, 4100)).toBe(true)
  expect(studentPosition(m, 0, 4100)).toEqual(start)
  expect(m.students[0].recovered).toBe(4100)
})

test('talk pauses one visitor, rejects distant speakers and expires without client timer', () => {
  const { s, m, a, b, move, pose } = setup()
  move(a, pose(-23, -27), 0)
  move(b, pose(-66, -27), 0)
  expect(talkTo(s, b, 0, 50)).toBe(false)
  expect(talkTo(s, a, 0, 100)).toBe(true)
  expect(talkTo(s, a, 0, 200)).toBe(false)
  expect(studentPosition(m, 0, 100).x).toBe(studentPosition(m, 0, 9900).x)
  advanceMotion(s, 20200)
  expect(m.students[0]).toEqual({ delay: 20000 })
})

test('the cannon dispatcher selects the same helper even with no camera nearby', () => {
  const { s, m } = setup()
  const gun = (s.world.objects.cannon = { phase: 'down', start: 0 })
  const t = helperDelay * 1000
  expect(tickObjects(s, t)).toBe(true)
  const { id, arriveAt } = gun.helper
  expect(studentPosition(m, id, arriveAt).helping).toBe(true)
  tickObjects(s, arriveAt)
  expect(s.world.objects.cannon.phase).toBe('rising')
  advanceMotion(s, m.students[id].task.until)
  expect(m.students[id].task).toBeUndefined()
})

test('a shared spawn in a blocked cell is moved to separate clear ground', () => {
  const { a, b, move, pose } = setup()
  for (const p of [a, b]) {
    const r = move(p, pose(0, 0), 0, true)
    expect(r.correct).toBe(true)
    expect(staticBlock(r.pose.x, r.pose.z)).toBe(false)
  }
  expect(Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z)).toBeGreaterThanOrEqual(0.58)
})

test('room keys and built interior walls hold even when motion samples skip a counter', () => {
  const { a, move, pose } = setup()
  const inside = { ...pose(0, 1), room: '051', y: 0 }
  expect(move(a, { ...inside, room: 'constructor' }, 0).pose).toBeNull()
  expect(move(a, { ...inside, room: 'unknown' }, 0).pose).toBeNull()
  expect(move(a, inside, 0).pose).toEqual(inside)
  expect(move(a, { ...inside, x: 6 }, 500).pose).toBeNull()
  expect(move(a, { ...inside, x: 6 }, 500, true).pose).toBeTruthy()
  expect(move(a, { ...inside, x: 90 }, 600, true).pose).toBeNull()
})

test('flight respects campus roofs, altitude limits and vertical travel budget', () => {
  const { a, move, pose } = setup()
  const fly = { ...pose(0, -60, 1), y: ground(0, -60) + 3 }
  expect(move(a, fly, 0).pose).toBeNull()
  expect(move(a, { ...fly, y: fly.y + 220 }, 0).pose).toBeNull()
  const high = { ...fly, y: fly.y + 80 }
  expect(move(a, high, 10).pose).toEqual(high)
  expect(move(a, { ...high, y: high.y - 40 }, 100).pose).toBeNull()
  expect(move(a, { ...high, y: high.y - 1, z: -58 }, 100).pose).toBeTruthy()
})

test.each([[385.87,386.89],[386.89,385.87],[382.47,392.54]])(
  'a flight from z=%s to z=%s cannot skip the North Field net between samples', (z,Z) => {
    const { a, b, move, pose } = setup()
    const fly = (x,z,h) => ({ ...pose(x,z,1), y: ground(x,z) + h })
    expect(move(a,fly(-190,z,6),0).pose).toBeTruthy()
    expect(move(a,fly(-190,Z,6),250).pose).toBeNull()
    expect(move(a,fly(-189,z,6),320).pose).toBeTruthy()
    expect(move(b,fly(-190,z,10.5),0).pose).toBeTruthy()
    expect(move(b,fly(-190,Z,10.5),250).pose).toBeTruthy()
  },
)

test('flight can climb clear before reaching the net or turn along its side', () => {
  const { a, move, pose } = setup()
  const fly = (x,z,h) => ({ ...pose(x,z,1), y: ground(x,z) + h })
  expect(move(a,fly(-190,385.87,6),0).pose).toBeTruthy()
  expect(move(a,fly(-193,385.87,9.35),250).pose).toBeTruthy()
  // The 3D bounding box touches the fence, but the actual climb passes over it.
  expect(move(a,fly(-191,386.89,11.5),450).pose).toBeTruthy()
})

test('a parked cart between two valid bike positions cannot be skipped', () => {
  const { a, s, move, pose } = setup()
  s.carts.push({ x: -25, z: -28, yaw: 0 })
  expect(move(a, pose(-27, -28, 2), 0).pose).toBeTruthy()
  expect(move(a, pose(-23, -28, 2), 350).pose).toBeNull()
  expect(move(a, pose(-27, -29, 2), 450, true).pose).toBeTruthy()
})

test('both cart occupants can exit simultaneously without overlapping or generating a hit', () => {
  const { a, b, s, move, pose, m } = setup()
  s.carts.push({ x: -25, z: -28, yaw: 0 })
  for (const p of [a, b]) {
    p.pose = pose(-25, -28, 2)
    p.exiting = true
  }
  const door = pose(-25, -30.46)
  expect(move(a, pose(-20, -28), 40).pose).toBeNull()
  expect(a.exiting).toBe(true)
  expect(move(a, door, 50).pose).toEqual(door)
  expect(move(b, door, 50).correct).toBe(true)
  expect(Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z)).toBeGreaterThanOrEqual(0.58)
  expect(m.falls).toEqual({})
  for (const p of [a, b]) {
    expect(p.exiting).toBeUndefined()
    expect(staticBlock(p.pose.x, p.pose.z)).toBe(false)
  }
})

test('travel along a wall remains legal while crossing is denied', () => {
  const { a, move, pose } = setup()
  expect(move(a, pose(-2, -0.1), 0).pose).toBeTruthy()
  expect(move(a, pose(2, -0.1), 350).pose).toBeTruthy()
  expect(move(a, pose(2, 0.7), 450).pose).toBeNull()
})

test('Bechtel roommates arriving together never spawn back in the exit', () => {
  const { s, move, pose } = setup()
  s.players.push({id:3},{id:4})
  for (const visitor of s.players) {
    const result = move(visitor,{...pose(0,4.95),room:'014-1',y:0,yaw:0},100,true)
    expect(result.pose).toBeDefined()
    const {x,z} = result.pose
    expect(Math.abs(x) < 0.55 && z > 5.47).toBe(false)
  }
})

test('a teleport landing on an unoccupied threshold stays in the club room',()=>{
  const {a,move,pose}=setup()
  const {pose:target}=move(a,{...pose(0,2.70),y:0,yaw:0,room:'051-4'},100,true)
  expect(target.room).toBe('051-4')
  expect(Math.abs(target.x)<1.2 && target.z>2.67).toBe(false)
})

test.each([
  ['north campus table', -167, -297],
  ['lab terrace', -141, 137],
  ['Church rack', -178.83, 6.27],
  ['west garden rack', 47.14, -293.37],
  ['Olive Walk call station', 155.55, 90.58],
  ['Ricketts call station', 264.08, 95.28],
  ['east lantern', 274.33, 94.81],
  ['Keck bowl', -63.9, -257],
  ['Keck post', -63.9, -264.16],
  ['Keck low light', -67, -248.47],
  ['Keck south plaque', -100.38, -210.32],
])('the shared field blocks the %s', (_, x,z) => {
  expect(staticBlock(x,z)).toBe(true)
})

test('the denser outdoor survey preserves the actual aisles and turn on the residence stair', () => {
  const routes = [
    [-163.31,-302,-163.31,-287],
    [-175.58,4,-175.58,7],
    [153,92.25,177,92.25],
    [264,92.25,276,92.25],
    [53.36,-289.8,46.9,-289.8],
    [46.9,-289.8,46.9,-288.42],
    [46.9,-288.42,52.3,-288.42],
  ]
  for (const [x,z,X,Z] of routes) for (let i = 0; i <= 320; i++) {
    const u = x + (X-x) * i / 320, v = z + (Z-z) * i / 320
    expect(staticBlock(u,v), [u,v].join()).toBe(false)
  }
  expect(staticBlock(49,-289.10)).toBe(true)
})

test.each([
  [196.84,-224.93,Math.PI],
  [197.55,-225.05,1.31], // diagonal corner between the four cardinal probes
])('a jump to Steele’s porch at %s, %s toward %s clears both lattice piers',(x,z,yaw)=>{
  const {a,b,s,pose}=setup()
  a.pose=pose(-26,-28)
  b.pose={...pose(x,z),yaw}
  const spot=teammateLanding(s,a,b,1000)
  expect(spot).toBeDefined()
  for(const z of [-226.53,-223.81]){
    // A visitor needs .22 m of extra clearance on every side.
    expect(Math.hypot(Math.max(0,Math.abs(spot.x-196.83)-.19),
                     Math.max(0,Math.abs(spot.z-z)-.21))).toBeGreaterThan(.22)
    expect(staticBlock(196.84,z)).toBe(true)
  }
  expect(staticBlock(196.84,-225.17)).toBe(false)
})

test('arrival beside a top-row Braun spectator checks the court height before crowding',()=>{
  for (const yaw of [Math.PI/2,2.09,-.79,0,1.03,Math.PI]) {
    const {s,a,b,pose}=setup()
    a.pose=pose(-26,-28)
    b.pose={...pose(13.92,16.48),room:'003',yaw,y:1.58}
    const landing=teammateLanding(s,a,b,1000)
    expect(landing,'facing '+yaw).toMatchObject({room:'003',y:0})
    expect(landing.x).toBeLessThan(10.485)
    expect(Math.abs(landing.z-16.48)).toBeLessThan(.48)
    s.players.push({id:3,pose:{...landing,y:0}})
    const retry=teammateLanding(s,a,b,2000)
    expect(retry,'another landing facing '+yaw).toMatchObject({room:'003',y:0})
    expect(Math.hypot(retry.x-landing.x,retry.z-landing.z)).toBeGreaterThanOrEqual(.58)
  }
})

test('a crowd arriving together in Baxter spreads over the correct steps', () => {
  const { s, a, b, move, pose } = setup()
  const room = '077'
  const aisle = { ...pose(0, 0), room, y: lectureHeight(room, 0, 0) }
  for (let id = 3; id <= 8; id++) s.players.push({ id })
  for (const visitor of s.players) {
    const { x, y, z } = move(visitor, aisle, 500).pose
    expect(y).toBeCloseTo(lectureHeight(room, x, z), 5)
  }
  expect(a.pose.y).not.toBeCloseTo(b.pose.y)
})

test('no packed Braun visitor can keep a borrowed step height after being moved',()=>{
  const {s,a,b,move,pose}=setup()
  const stair={...pose(13.92,16.48),room:'003',y:0}
  expect(move(a,stair,500).pose).toMatchObject({room:'003',y:1.58})
  const other=move(b,{...stair,y:1.58},800).pose
  // The next step is close enough to stand 65 cm away. A second
  // arrival should not inherit the first visitor's height.
  expect(other).toMatchObject({room:'003',x:13.27,z:16.48,y:1.36})
  for (const [i, x] of [12.62,11.97,11.32,10.67].entries())
    s.players.push({id:i+3,pose:{...stair,x,y:.85}})
  const guest={id:7}
  s.players.push(guest)
  const below=move(guest,{...stair,y:1.58},900).pose
  expect(below).toMatchObject({room:'003',y:0})
  expect(below.x).toBeLessThan(10.485)
  expect(move(a,{...stair,x:2,y:1.58},1500,true).pose).toMatchObject({room:'003',y:0})
})

test('joining any seated classroom visitor starts with feet on the reading room floor',()=>{
  const {s,a,b,pose}=setup()
  a.pose=pose(-26,-28)
  for(const [count,left,pitch,z] of [[6,-3.308,1.418,5.09],[5,-2.674,1.395,3.603]]){
    for(let i=0;i<count;i++){
      const x=left+i*pitch
      b.pose={...pose(x,z),room:'032',sitting:true,y:.46,yaw:-1.57}
      const at=teammateLanding(s,a,b,1000)
      expect(at,String([x,z])).toMatchObject({room:'032',sitting:false,y:0})
    }
  }
})

test('a jump to a visitor in the cloister garden avoids the rear trunk', () => {
  const {a,b,s,pose}=setup()
  a.pose=pose(-26,-28)
  b.pose={...pose(209.9,127.2),yaw:-1.57}
  const spot=teammateLanding(s,a,b,1000)
  expect(spot).toBeDefined()
  expect(Math.hypot(spot.x-211.5,spot.z-127.2)).toBeGreaterThan(.46)
  expect(staticBlock(211.5,127.2)).toBe(true)
})

test('the room keeps the same students indoors at night as each visitor does', () => {
  // 2 am in Pasadena.
  const world = createWorld(Date.UTC(2026, 11, 20, 10))
  const m = world.motion
  const counted = routes.filter((r) => studentPosition(m, r.id, 100)).map((r) => r.id)
  expect(counted.length).toBeGreaterThan(2)
  expect(counted.length).toBeLessThan(routes.length / 4)
  // A visitor is handed the hour with the rest of the motion and agrees.
  const shown = routes.filter((r) => {
    const path = r.paths[m.period]
    return studentAt(r, path, path.moved, m.period, 100, undefined, m.hour)
  })
  expect(shown.map((r) => r.id)).toEqual(counted)
})

test('each new hour reaches the room, so the crowd changes with it', () => {
  // A second short of 8 am: the same daily period, but more people about.
  const world = createWorld(Date.UTC(2026, 11, 20, 15, 59, 59))
  const s = { world, players: [], carts: [] }
  advanceMotion(s, 0)
  const before = routes.filter((r) => studentPosition(world.motion, r.id, 0)).length
  expect(advanceMotion(s, 2000)).toBe(true)
  expect(world.motion.hour).toBe(8)
  expect(routes.filter((r) => studentPosition(world.motion, r.id, 2000)).length).toBeGreaterThan(before)
})

test('a knocked down companion stays with their friend until the room clears the fall', () => {
  const { s, m, a, move, pose } = setup()
  // Walking east along the Mall, well off their own route, when the bike arrives.
  const buddy = companion(2, { x: -24, z: -28 }, 0)
  Object.assign(buddy, { line: [{ x: -21, z: -28 }], speed: 1.5 })
  m.students[0] = { buddy }
  move(a, pose(-26, -28, 2), 0)
  expect(move(a, pose(-24.8, -28, 2), 100).changed).toBe(true)
  const { task } = m.students[0]
  expect(task.kind).toBe('fall')
  // They stop walking at once, not at the next tick.
  expect(buddy.line).toEqual([])
  expect(buddy.x).toBeCloseTo(task.x)
  // A client's clock reaches the end of the fall before the room says so.
  for (const t of [task.until, task.until + 40]) {
    const shown = studentPosition(structuredClone(m), 0, t),
      at = buddyAt(buddy, t)
    expect(Math.hypot(shown.x - at.x, shown.z - at.z)).toBeLessThan(0.2)
  }
})

test('a visitor on a bike can keep talking to a student, until they board a cart', () => {
  const { s, m, a, pose } = setup()
  const at = studentPosition(m, 0, 0)
  a.pose = pose(at.x + 1, at.z, 2)
  expect(talkTo(s, a, 0, 0)).toBe(true)
  advanceMotion(s, 50)
  expect(m.students[0].task?.kind).toBe('talk')
  s.carts.push({ driver: a.id, x: at.x + 1, z: at.z, yaw: 0 })
  advanceMotion(s, 100)
  expect(m.students[0].task).toBeUndefined()
})

test('a cannon helper walks forwards on the way back to their footway', () => {
  const { m } = setup()
  const from = studentPosition(m, 0, 0)
  m.students[0] = {
    task: {
      kind: 'help',
      period: m.period,
      via: { x: from.x + 3, z: from.z },
      x: from.x + 3,
      z: from.z + 4,
      yaw: 0,
      time: 0,
      arriveAt: 3500,
      until: 12000,
    },
  }
  let last = studentPosition(m, 0, 0)
  for (let t = 50; t < 12000; t += 50) {
    const at = studentPosition(m, 0, t)
    // The legs cycle with the distance walked, so it only ever grows.
    expect(at.step).toBeGreaterThanOrEqual(last.step)
    expect(at.step - last.step).toBeLessThan(0.2)
    last = at
  }
})

test('a cannon helper finishes the task with their legs where the route has them', () => {
  const { m } = setup()
  const from = studentPosition(m, 0, 0)
  const help = (via, to) => ({
    task: {
      kind: 'help', period: m.period, via, ...to,
      yaw: 0, time: 0, arriveAt: 3500, until: 12000,
    },
  })
  const legs = (at) => [Math.sin(stridePhase * at.step), Math.cos(stridePhase * at.step)]
  m.students[0] = help({ x: from.x + 3, z: from.z }, { x: from.x + 3, z: from.z + 4 })
  const last = legs(studentPosition(m, 0, 11999.999))
  const next = legs(studentPosition(m, 0, 12000))
  expect(last[0]).toBeCloseTo(next[0], 3)
  expect(last[1]).toBeCloseTo(next[1], 3)
  // Already at the gun, there is no walk to count.
  m.students[0] = help({ x: from.x, z: from.z }, { x: from.x, z: from.z })
  expect(studentPosition(m, 0, 11000).step).toBe(from.step)
})

test('a flight does not come down inside something solid', () => {
  const { a, b, move, pose } = setup()
  const over = (x, z) => ({ ...pose(x, z, 1), y: ground(x, z) + 39 })
  expect(staticBlock(-18, 17)).toBe(true)
  expect(staticBlock(-18, 15)).toBe(false)
  expect(move(a, over(-18, 17), 0, true).pose).toBeTruthy()
  for (const mode of [0, 2]) expect(move(a, pose(-18, 17, mode), 300).pose).toBeNull()
  // Coming down beside it, from over the roof or the open, is still a landing.
  expect(move(a, pose(-18, 15), 400).pose).toBeTruthy()
  expect(move(a, over(-18, 15), 500).pose).toBeTruthy()
  expect(move(a, pose(-18, 15), 700).pose).toBeTruthy()
  // So is coming down on an upper walk, over ground that is solid underneath.
  expect(staticBlock(53.5, -287.6)).toBe(true)
  expect(move(b, over(53.5, -287.6), 0, true).pose).toBeTruthy()
  const upper = { ...pose(53.5, -287.6), y: ground.westDeck.base + 4.13 }
  expect(move(b, upper, 300).pose).toEqual(upper)
})

test('a walker who leaves the cannon deck sideways is not put back inside the gun', () => {
  const { s, a, move, pose } = setup()
  const gun = (u, v) => {
    const c = Math.cos(cannonAngle), n = Math.sin(cannonAngle)
    const at = pose(cannonX + v * n + u * c, cannonZ + v * c - u * n)
    const deck = cannonHeight(s, at, 0)
    return deck === undefined ? at : { ...at, y: cannonBase + deck }
  }
  // A step the screen allows: the straight line to it clips a solid cell.
  const up = gun(-0.285, 1.719), off = gun(-0.53, 2.048)
  expect(cannonHeight(s, up, 0)).toBeDefined()
  expect(cannonHeight(s, off, 0)).toBeUndefined()
  expect(staticBlock(off.x, off.z)).toBe(false)
  expect(walkStep(s, { id: 9, pose: up, credit: 0.5 }, off, 300, 5.5)).toBe(true)
  expect(move(a, up, 0, true).pose).toEqual(up)
  expect(move(a, off, 300).pose).toEqual(off)
})

test('stepping off the cannon does not leave anyone inside something solid', () => {
  const { s, a, move, pose } = setup()
  // `u` to the side of the gun and `v` back along it.
  const gun = (u, v) => {
    const c = Math.cos(cannonAngle), n = Math.sin(cannonAngle)
    const at = pose(cannonX + v * n + u * c, cannonZ + v * c - u * n)
    const deck = cannonHeight(s, at, 0)
    return deck === undefined ? at : { ...at, y: cannonBase + deck }
  }
  const on = gun(0, 0), beside = gun(-0.6, 0)
  expect(cannonHeight(s, on, 0)).toBeDefined()
  expect(cannonHeight(s, beside, 0)).toBeUndefined()
  for (const at of [on, beside]) expect(staticBlock(at.x, at.z)).toBe(true)
  expect(move(a, on, 0, true).pose).toEqual(on)
  expect(move(a, beside, 300).pose).toBeNull()
  expect(walkStep(s, { id: 9, pose: on, credit: 0.5 }, beside, 300, 5.5)).toBe(false)
  // Further back the way off is open ground.
  const end = gun(0, 2), clear = gun(-1, 2)
  expect(cannonHeight(s, clear, 0)).toBeUndefined()
  expect(staticBlock(clear.x, clear.z)).toBe(false)
  expect(walkStep(s, { id: 9, pose: end, credit: 0.5 }, clear, 300, 5.5)).toBe(true)
  expect(move(a, end, 600, true).pose).toEqual(end)
  expect(move(a, clear, 900).pose).toEqual(clear)
})

test.each([0, .4, .7])('a slow cart stops on its own screen before the room refuses it, %s m aside', (aside) => {
  const { s, a, b, pose, move } = setup()
  s.carts.push({ driver: a.id, x: -28, z: -28, yaw: Math.PI / 2 })
  // A driver is seated where the cart is. The room refuses them a jump.
  let from = (a.pose = pose(-28, -28, 2))
  a.lastMove = 0
  move(b, pose(-23, -28 + aside), 0, true)
  let t = 0
  for (; t < 60; t++) {
    const to = pose(from.x + .1, -28, 2)
    if (cartCrowded(from, to, [b.pose])) break
    expect(move(a, to, (t + 1) * 100).pose).toMatchObject(to)
    from = to
  }
  // It came right up to them, and backing away stays open.
  expect(-23 - from.x).toBeLessThan(cartHalfLength + .45)
  expect(cartCrowded(from, pose(from.x - .1, -28, 2), [b.pose])).toBe(false)
  const main = readFileSync('src/main.js', 'utf8')
  expect(main).toContain('if(fleet.active)return cartStopped(x,z,p)')
  expect(main).toContain('return cartCrowded(from, ')
})

// Sweeping a very long line costs far more than the message, and no ordinary
// step is over 12 m, so it goes straight to the budgeted path instead.
test('a merged sample too far to be a step is not swept', () => {
  const s = { carts: [], world: createWorld(100000) }
  const old = { room: '', mode: 0, x: -11, z: 103, y: ground(-11, 103) }
  const p = { id: 'a', pose: old }
  expect(cutsCorner(s, p, { ...old, z: 101 })).toBe(false)
  expect(cutsCorner(s, p, { ...old, z: 83 })).toBe(true)
})

