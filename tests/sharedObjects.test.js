import { afterEach, expect, test, vi } from 'vitest'
import { lobby, snapshot, persist, restore, enter, handle, leave, prune } from '../rooms/state'
import { tickObjects, objectAction, releaseObjects } from '../rooms/objects'
import { benchSpots, cannonBase } from '../rooms/playfield'
import { cannonAngle, cannonX, cannonZ, brewTime, returnTime, helperDelay } from '../src/gameplay/roomRules'
import { muzzle, fallTime, liftTime } from '../src/gameplay/cannonTip'
import { flemingCannon, cannonTick, cannonDown, cannonPose } from '../src/world/fleming/fleming'
import { createContacts } from '../src/gameplay/contacts'
import { roomObjects, useRoomObjects } from '../src/interiors/roomObjects'
import { objects } from '../src/together/objects'
import { cafe } from '../src/gameplay/cafe'
import { cafeView } from '../src/interiors/cafeView'
import { counterService } from '../src/gameplay/counterService'
import { Group } from 'three'
import seats from '../rooms/seatPositions.json'

afterEach(() => useRoomObjects(undefined))
const at = (room, x, z, y = 0) => ({ room, x, z, y, pitch: 0, yaw: 0, mode: 0 })
function position(v, u = 0) {
  const c = Math.cos(cannonAngle),
    s = Math.sin(cannonAngle)
  return at('', cannonX + s * v + c * u, cannonZ + c * v - s * u, cannonBase)
}
function setup() {
  const room = lobby(crypto.randomUUID(), 0)
  const a = enter(room, room.key, null, 0)
  const b = enter(room, room.key, null, 0)
  const act = (p, action, now = 0, params = {}) => objectAction(room, p, { action, ...params }, now)
  return { room, a, b, act, o: room.world.objects }
}

test('tip once from the muzzle, restore a tipped gun and let the second visitor lift it', () => {
  const { room, a, b, act, o } = setup()
  const move = (p, pose, now) => handle(room, p, { type: 'move', pose }, now)
  move(a, position(2.5), 0)
  expect(act(a, 'tip')).toBe(false)
  for (let i = 1; i <= 20; i++) move(a, position(2.5 - i * 0.2), 100 * i)
  expect(a.pose.y).toBeGreaterThan(cannonBase + 2)
  expect(act(a, 'tip', 2000)).toBe(true)
  expect(act(a, 'tip', 2000)).toBe(false)
  expect(snapshot(room, 2150).world.objects.cannon).toEqual({
    phase: 'falling',
    start: 2000,
    owner: a.id,
  })
  const rest = 2000 + fallTime * 1000
  tickObjects(room, rest)
  expect(o.cannon.phase).toBe('down')
  const replay = restore(structuredClone(persist(room)), [], rest)
  expect(replay.world.objects.cannon.phase).toBe('down')
  b.pose = position(-1, 3.6)
  expect(act(b, 'lift', rest, { side: 1 })).toBe(false)
  b.pose = position(-1.15, 1.1)
  expect(act(b, 'lift', rest, { side: 1 })).toBe(true)
  expect(act(b, 'lift', rest, { side: 1 })).toBe(false)
  expect(o.cannon.owner).toBe(b.id)
  tickObjects(room, rest + liftTime * 1000)
  expect(o.cannon.phase).toBe('up')
})
test('a single student makes the lift when nobody is on the barrel', () => {
  const { room, o } = setup()
  const now = helperDelay * 1000
  o.cannon = { phase: 'down', start: 0 }
  expect(tickObjects(room, now)).toBe(true)
  const { id, arriveAt } = o.cannon.helper
  expect(room.world.motion.students[id].task.kind).toBe('help')
  expect(tickObjects(room, now + 1)).toBe(false)
  tickObjects(room, arriveAt)
  expect(o.cannon.phase).toBe('rising')
  tickObjects(room, arriveAt + liftTime * 1000)
  expect(o.cannon.phase).toBe('up')
})

test('a spectator gets the same cannon rest, lift and solo reset without local simulation', () => {
  const contacts = createContacts()
  flemingCannon(
    { contacts, box() {}, shape() {}, quad() {} },
    Object.assign(() => 0, { contacts }),
  )
  const { room, o, b } = setup()
  let elapsed = 8000
  const context = {
    rooms: { location: () => null, invalidate: vi.fn() },
    p: {},
    now: () => elapsed,
    invalidate: vi.fn(),
  }
  const controller = objects(context)
  o.cannon = { phase: 'down', start: 2000 }
  controller.sync(room.world, b.id, room.players)
  cannonTick(0.01, null)
  expect(cannonDown()).toBe(6)
  o.cannon = { phase: 'rising', start: elapsed, owner: b.id, reach: 1.68 }
  elapsed += 1500
  cannonTick(0.01, null)
  expect(cannonPose().hold).toBeGreaterThan(0)
  expect(roomObjects.lifting(b.id)).toBe(true)
  controller.clear()
  expect(cannonDown()).toBeUndefined()
  expect(cannonPose()).toBeNull()
})

test('seating is exclusive, rejects invented chair positions and separates floors', () => {
  const { a, b, room, act, o } = setup()
  const [x, z, y] = benchSpots[0]
  a.pose = b.pose = at('', x + 0.85, z, y - 0.5)
  expect(act(a, 'sit', 0, { serial: 1, x: x + 0.2, z })).toBe(false)
  expect(act(a, 'sit', 0, { serial: 1, x, z })).toBe(true)
  expect(act(b, 'sit', 0, { serial: 2, x, z })).toBe(false)
  expect(act(a, 'stand')).toBe(true)
  expect(act(b, 'sit', 0, { serial: 3, x, z })).toBe(true)
  releaseObjects(room, b, 10)
  expect(o.seats).toEqual({})
  const [u, v] = seats['043-b'][0].map((n) => n / 1000)
  a.pose = at('043-b', u, v + 0.75)
  expect(act(a, 'sit', 0, { serial: 4, x: u, z: v })).toBe(true)
  a.pose = at('043-2', u, v + 0.75)
  tickObjects(room, 50)
  expect(o.seats).toEqual({})
})

test('Red Door queues orders, shows outstanding cups to all and only serves their owners', () => {
  const { a, b, room, act, o } = setup()
  const here = at('051', 3.53, -4.07)
  a.pose = here
  b.pose = at('052', here.x, here.z)
  expect(act(b, 'order', 0, { pastry: true })).toBe(false)
  b.pose = here
  expect(act(a, 'order', 0, { pastry: true })).toBe(true)
  expect(act(a, 'order', 1, { pastry: false })).toBe(false)
  expect(act(b, 'order', 10, { pastry: false })).toBe(true)
  expect(o.orders[1].start).toBe(brewTime + returnTime)
  let elapsed = brewTime + returnTime + 1000
  const context = {
    rooms: { location: () => null, invalidate: vi.fn() },
    p: {},
    now: () => elapsed,
    invalidate: vi.fn(),
  }
  const controller = objects(context)
  controller.sync(room.world, b.id, room.players)
  const market = cafe([])
  expect(market.label(0)).toContain('Making espresso')
  expect(market.service(0).waiting[0].pastry).toBe(true)
  const model = new Group()
  const render = counterService(model)
  render(market.service(0))
  expect(model.children.filter((m) => m.name === 'Pastry bag' && m.visible)).toHaveLength(1)
  b.pose = a.pose = at('051', 1.11, 1.5)
  expect(act(b, 'collect', elapsed, { ticket: 1 })).toBe(false)
  expect(act(b, 'collect', elapsed, { ticket: 2 })).toBe(false)
  expect(act(a, 'collect', elapsed, { ticket: 1 })).toBe(true)
  render(market.service(0))
  expect(model.children.filter((m) => m.name === 'Pastry bag' && m.visible)).toHaveLength(0)
  elapsed += brewTime
  expect(act(b, 'collect', elapsed, { ticket: 2 })).toBe(true)
  controller.clear()
  expect(market.service(0)).toBeNull()
})
test('a reconnect keeps an order but an expired player and an explicit leave release it', () => {
  const { a, b, room, act, o } = setup()
  a.pose = b.pose = at('051', 3.53, -4.07)
  expect(act(a, 'order', 0, { pastry: true })).toBe(true)
  expect(act(b, 'order', 10, { pastry: false })).toBe(true)
  leave(room, a, 20)
  tickObjects(room, 500)
  expect(enter(room, room.key, a.token, 1000)).toBe(a)
  expect(o.orders[0]).toMatchObject({ owner: a.id, pastry: true, collected: false })
  leave(room, b, 1100, true)
  expect(o.orders).toHaveLength(1)
  leave(room, a, 1200)
  const expired = a.until + 1
  prune(room, expired)
  tickObjects(room, expired + brewTime + returnTime)
  expect(o.orders).toEqual([])
})
test('an order already in motion finishes brewing when its owner leaves', () => {
  const { a, room, act, o } = setup()
  a.pose = at('051', 3.53, -4.07)
  expect(act(a, 'order', 0, { pastry: true })).toBe(true)
  leave(room, a, 500, true)
  expect(o.orders[0]).toMatchObject({ owner: a.id, collected: true })
  tickObjects(room, brewTime + returnTime)
  expect(o.orders).toEqual([])
})
test('Ramo projection and Fairchild elevator commands require the right station', () => {
  const { a, b, act, o } = setup()
  a.pose = at('ramo', 0, 6)
  expect(act(a, 'project', 0, { on: true })).toBe(false)
  a.pose = at('ramo', 0, -2.72)
  expect(act(a, 'project', 0, { on: true })).toBe(true)
  expect(o.projector).toBe(true)
  a.pose = at('043-1', 0, 0)
  expect(act(a, 'elevator', 0, { to: 2 })).toBe(false)
  a.pose = b.pose = at('043-1', -3.48, 11.16)
  expect(act(a, 'elevator', 0, { to: 2 })).toBe(true)
  expect(act(b, 'elevator', 0, { to: 0 })).toBe(false)
  expect(act(b, 'elevator', o.elevator.end, { to: 0 })).toBe(true)
})

test('nearby observers see the same service through the windows and solo returns to idle', () => {
  const model = new Group()
  const serviceFrame = vi.fn(() => 42)
  const windowLight = vi.fn()
  const view = cafeView(new Group(), 0, () => ({
    model,
    scene: new Group(),
    windowLight,
    serviceFrame,
    reset: vi.fn(),
  }))
  view.enter()
  view.release()
  const near = { x: 130, z: 25 }
  view.update(near, 1)
  expect(serviceFrame).not.toHaveBeenCalled()
  useRoomObjects({})
  view.update({ x: 180, z: 39 }, 1)
  expect(serviceFrame).not.toHaveBeenCalled()
  view.update(near, 1)
  expect(view.service).toBe(42)
  useRoomObjects(undefined)
  view.update(near, 1)
  expect(view.service).toBeUndefined()
  expect(windowLight).toHaveBeenCalledTimes(2)
})

test('walking away before a seat acknowledgement cancels it; nearby players trigger doors', () => {
  const { a, b, room } = setup()
  const p = { x: 100, z: 100 }
  b.pose = at('', 5, 6)
  const action = vi.fn(() => true)
  const context = {
    rooms: { location: () => null, invalidate: vi.fn() },
    p,
    now: () => 1000,
    invalidate: vi.fn(),
    mode: () => 0,
    action,
  }
  const controller = objects(context)
  controller.sync(room.world, a.id, room.players)
  expect(roomObjects.doorDistance(5, 7)).toBe(1)
  b.pose.room = '051'
  expect(roomObjects.doorDistance(5, 7)).toBeGreaterThan(100)
  const sit = vi.fn()
  roomObjects.sit({ x: 100, z: 101 }, sit)
  p.x += 1
  room.world.objects.seats[a.id] = { serial: 1, x: 100, z: 101 }
  controller.sync(room.world, a.id, room.players)
  expect(sit).not.toHaveBeenCalled()
  expect(action).toHaveBeenLastCalledWith('object', { action: 'stand' })
  controller.clear()
})

test('walking away cancels boarding without cancelling the shared elevator', () => {
  const { a, room, o, act } = setup()
  let elapsed = 1000
  a.pose = at('043-1', -3.48, 11.16)
  const location = { current: { level: 1 }, here: { ...a.pose } }
  const controller = objects({
    rooms: { location: () => location, invalidate: vi.fn() },
    p: {},
    now: () => elapsed,
    invalidate: vi.fn(),
    action: (_type, msg) => act(a, msg.action, elapsed, msg),
  })
  controller.sync(room.world, a.id, room.players)
  const arrive = vi.fn()
  roomObjects.ride(2, arrive)
  expect(o.elevator.to).toBe(2)
  location.here.z = 8
  controller.tick()
  location.here.z = 11.16
  elapsed = o.elevator.end
  controller.tick()
  expect(arrive).not.toHaveBeenCalled()
  roomObjects.ride(0, arrive)
  elapsed = o.elevator.end
  controller.tick()
  expect(arrive).toHaveBeenCalledOnce()
  controller.clear()
})

test.each(['014-1','051-3'])('only one visitor gets a shared seat in %s',key=>{
  const {a,b,act} = setup()
  const [x,z] = seats[key][0].map(n=>n/1000)
  a.pose = b.pose = at(key,x,z+.5)
  expect(act(a,'sit',0,{serial:1,x,z})).toBe(true)
  expect(act(b,'sit',0,{serial:2,x,z})).toBe(false)
})

test('a late grant cannot seat a spectator on a tread they just left',async()=>{
  const {gymPlan}=await import('../src/world/braun/braunCourt')
  const { a,room }=setup(), action=vi.fn(()=>true)
  const current=gymPlan(), here={x:13.68,z:16.67}
  const controller=objects({
    rooms:{location:()=>({current,here}),invalidate:vi.fn()},
    p:{},now:()=>1000,invalidate:vi.fn(),action,
  })
  try{
    controller.sync(room.world,a.id,room.players)
    const [,take,seat]=current.seating.action(here)
    roomObjects.sit(seat,take)
    here.x=13.56
    expect(current.seating.action(here)[2]).not.toBe(seat)
    room.world.objects.seats[a.id]={serial:1,x:seat.x,z:seat.z,room:'003'}
    controller.sync(room.world,a.id,room.players)
    expect(current.seating.seat).toBeUndefined()
    expect(action).toHaveBeenLastCalledWith('object',{action:'stand'})
  } finally {
    controller.clear()
  }
})

test.each([
  ['014-1', 0, 0.35, -5.05, -1.44, -5.21],
  ['014-2', 20, 6.28, 4.35, 5, 3.58],
  ['014-6', 6, 4.95, -2.28, 3.18, -3.01],
  ['014-6', 10, 0.09, -1.2, 0.74, -1.85],
  ['043-1', 0, -1.91, -16.65, -3.05, -16.63],
  ['003', 46, 10.21, 17.42, 11.08, 16.55],
])('seat in %s at index %i can only be claimed from the approach', (key, index, xx, zz, u, v) => {
  const { a, b, act, o } = setup()
  const [x, z] = seats[key][index].map((n) => n / 1000)
  a.pose = at(key, xx, zz)
  b.pose = at(key, u, v)
  expect(Math.hypot(xx - x, zz - z)).toBeLessThan(0.98)
  expect(act(a, 'sit', 0, { serial: 1, x, z })).toBe(false)
  expect(o.seats[a.id]).toBeUndefined()
  expect(act(b, 'sit', 1, { serial: 1, x, z })).toBe(true)
  a.pose = b.pose
  expect(act(a, 'sit', 2, { serial: 2, x, z })).toBe(false)
  expect(act(b, 'stand', 3)).toBe(true)
  expect(act(a, 'sit', 4, { serial: 3, x, z })).toBe(true)
})

test('allow centimetre rounding at the booth edge, not a step past it', () => {
  const { a, act } = setup()
  const key = '043-1'
  const [x, z] = seats[key][0].map((n) => n / 1000)
  // The near limit of the booth is -16.874. An extra centimetre must fail.
  a.pose = at(key, -2.7, -16.88)
  expect(act(a, 'sit', 0, { serial: 1, x, z })).toBe(false)
  a.pose = at(key, -2.7, -16.87)
  expect(act(a, 'sit', 1, { serial: 2, x, z })).toBe(true)
})

test('the room validates full Red Door tickets and preserves the queue across restore', () => {
  const { a,b,room,act,o } = setup()
  const basket = ['combo:20','espresso']
  a.pose = at('051',4.8,-4.3)
  b.pose = at('051',.8,1)
  expect(act(b,'orderMenu',0,{basket})).toBe(false)
  for (const bad of [[],['combo:90'],['espresso:0'],['croissant',{}],Array(9).fill('espresso')])
    expect(act(a,'orderMenu',0,{basket:bad})).toBe(false)
  expect(act(a,'orderMenu',20,{basket})).toBe(true)
  expect(act(a,'order',30,{pastry:true})).toBe(false)
  expect(o.orders[0]).toMatchObject({owner:a.id,basket,pastry:true,drink:true})
  expect(restore(structuredClone(persist(room)),[a,b],100).world.objects.orders[0].basket).toEqual(basket)
  expect(act(b,'collect',6000,{ticket:1})).toBe(false)
  a.pose = b.pose
  expect(act(a,'collect',5000,{ticket:1})).toBe(false)
  expect(act(a,'collect',6000,{ticket:1})).toBe(true)
  expect(act(a,'collect',6010,{ticket:1})).toBe(false)
})
