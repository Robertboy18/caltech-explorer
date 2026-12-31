import { test, expect, vi, beforeEach, afterEach } from 'vitest'
import { lobby, enter, leave, prune, grace, hold } from '../rooms/state'
import { nicknames } from '../src/together/protocol'

const now = 100000
function setup() {
  const key = crypto.randomUUID()
  const s = lobby(key, now)
  const host = enter(s, key, null, now, true)
  return { s, key, host }
}

test('a phone left in a pocket for ten minutes returns to the same seat', () => {
  const { s, key } = setup()
  const guest = enter(s, key, null, now)
  leave(s, guest, now)
  const later = now + 10 * 60000
  prune(s, later)
  expect(enter(s, key, guest.token, later)?.id).toBe(guest.id)
})

test('held seats are given up only when the room is otherwise full', () => {
  const { s, key } = setup()
  const guests = []
  while (s.players.length < nicknames.length) guests.push(enter(s, key, null, now))
  leave(s, guests[0], now)
  leave(s, guests[1], now + 1000)
  // Just dropped: the seat is still promised to them.
  expect(enter(s, key, null, now + grace - 1)).toBeUndefined()
  const fresh = enter(s, key, null, now + grace + 2000)
  expect(fresh).toBeTruthy()
  // The longest away went first, and nobody present was touched.
  expect(s.players.map((p) => p.id)).not.toContain(guests[0].id)
  expect(s.players.map((p) => p.id)).toContain(guests[1].id)
  expect(s.players).toHaveLength(nicknames.length)
})

test('host controls pass to someone present once the host has been gone a while', () => {
  const { s, key, host } = setup()
  const guest = enter(s, key, null, now)
  leave(s, host, now)
  prune(s, now + grace - 1)
  expect(s.host).toBe(host.id)
  prune(s, now + grace)
  expect(s.host).toBe(guest.id)
  enter(s, key, host.token, now + grace + 1000)
  expect(s.host).toBe(host.id)
  expect(hold).toBeGreaterThanOrEqual(30 * 60000)
})

test('a room everyone left hands control to whoever comes back first', () => {
  for (const returning of [true, false]) {
    const { s, key, host } = setup()
    const guest = enter(s, key, null, now)
    leave(s, host, now)
    leave(s, guest, now + 10)
    const later = now + grace + 5000
    const back = enter(s, key, returning ? guest.token : null, later)
    expect(s.host, returning ? 'returning guest' : 'new visitor').toBe(back.id)
  }
})

let sockets
class Socket extends EventTarget {
  static OPEN = 1
  static CONNECTING = 0
  readyState = 0
  bufferedAmount = 0
  sent = []
  constructor(url, protocols) {
    super()
    this.action = protocols[1]
    this.token = protocols[3]
    sockets.push(this)
  }
  send(data) {
    this.sent.push(data)
  }
  joined(extra = {}) {
    this.readyState = 1
    this.onmessage({
      data: JSON.stringify({ type: 'joined', id: 2, token: crypto.randomUUID(), ...extra }),
    })
  }
  close(code) {
    this.readyState = 3
    this.onclose?.({ code })
  }
}
const stored = new Map()
beforeEach(() => {
  sockets = []
  stored.clear()
  vi.useFakeTimers()
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('document', new EventTarget())
  vi.stubGlobal('navigator', { onLine: true })
  vi.stubGlobal('location', { href: 'http://localhost/' })
  vi.stubGlobal('localStorage', {
    getItem: (k) => stored.get(k) ?? null,
    setItem: (k, v) => stored.set(k, v),
    removeItem: (k) => stored.delete(k),
  })
  vi.stubGlobal('WebSocket', Socket)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function open(create) {
  const { connect } = await import('../src/together/connection.js')
  const invite = { room: crypto.randomUUID(), key: crypto.randomUUID() }
  const ended = []
  const wire = connect(
    invite,
    create,
    () => {},
    () => {},
    (reason) => ended.push(reason),
  )
  return { wire, invite, ended }
}
const next = () => vi.advanceTimersByTime(6000)

test('an expired place rejoins with the same invitation instead of giving up', async () => {
  const { ended } = await open(false)
  sockets[0].joined()
  sockets[0].close(1006)
  next()
  expect(sockets[1].action).toBe('return')
  sockets[1].close(4011)
  next()
  expect(sockets[2].action).toBe('join')
  expect(sockets[2].token).toBeUndefined()
  sockets[2].joined()
  expect(ended).toEqual([])
})

test('a creator who loses their place comes back as owner, never creating again', async () => {
  const { ended } = await open(true)
  const ownerKey = crypto.randomUUID()
  sockets[0].joined({ ownerKey })
  sockets[0].close(1006)
  next()
  sockets[1].close(4011)
  next()
  expect(sockets[2].action).toBe('owner')
  expect(sockets[2].token).toBe(ownerKey)
  expect(ended).toEqual([])
})

test('an hour of sleep rejoins fresh rather than reporting an expired place', async () => {
  const { ended } = await open(false)
  sockets[0].joined()
  sockets[0].close(1006)
  vi.setSystemTime(Date.now() + 60 * 60000)
  next()
  expect(sockets.at(-1).action).toBe('join')
  expect(ended).toEqual([])
})

test('a guest can rejoin the last world without finding the invitation again', async () => {
  const { lastVisit } = await import('../src/together/owned.js')
  const { invite, wire } = await open(false)
  sockets[0].joined()
  wire.leave()
  expect(lastVisit()).toEqual(invite)
})

test('a removed or deleted world is not offered again', async () => {
  const { lastVisit } = await import('../src/together/owned.js')
  await open(false)
  sockets[0].joined()
  sockets[0].close(4007)
  expect(lastVisit()).toBeUndefined()
})

test('removing a second tab of your own keeps the owner key saved here', async () => {
  const { remember } = await import('../src/together/owned.js')
  const { invite } = await open(false)
  remember(invite, crypto.randomUUID())
  sockets[0].joined()
  sockets[0].close(4007)
  expect(localStorage.getItem('caltech.privateWorld.' + invite.room)).not.toBeNull()
})

test('a rejoin that fails once keeps trying', async () => {
  const { ended } = await open(false)
  sockets[0].joined()
  sockets[0].close(1006)
  next()
  sockets[1].close(4011)
  next()
  sockets[2].close(1006)
  next()
  sockets[3].close(4009)
  next()
  expect(sockets[4].action).toBe('join')
  sockets[4].joined()
  expect(ended).toEqual([])
})

test('every feature the room announces reaches the screens', async () => {
  const { connect } = await import('../src/together/connection.js')
  const messages = []
  connect({room:crypto.randomUUID(),key:crypto.randomUUID()},false,
    msg=>messages.push(msg),()=>{},()=>{})
  // The features rooms/worker.js names when it admits a visitor.
  const features = {football:1, tours:1, phones:1, headings:1, races:1, hideseek:1}
  sockets[0].joined(features)
  expect(messages.at(-1)).toMatchObject(features)
})

test.each([true,false])('extra rooms require a matching server announcement (%s)',async supported=>{
  const { connect } = await import('../src/together/connection.js')
  const messages = []
  const wire = connect({room:crypto.randomUUID(),key:crypto.randomUUID()},false,
    msg=>messages.push(msg),()=>{},()=>{})
  sockets[0].joined(supported ? {buildingSpaces:true} : {})
  expect(messages.at(-1).buildingSpaces).toBe(supported)
  expect(messages.at(-1)).not.toHaveProperty('token')
})

test.each([
  [{}, false],
  [{buildingSpaces:true}, false],
  [{librarySpaces:true}, false],
  [{buildingSpaces:true,librarySpaces:'true'}, false],
  [{buildingSpaces:true,librarySpaces:true}, true],
])('new libraries require an explicit survey capability alongside the original spaces (%j)',async (caps,supported)=>{
  const {connect}=await import('../src/together/connection.js')
  const messages=[]
  connect({room:crypto.randomUUID(),key:crypto.randomUUID()},false,
    msg=>messages.push(msg),()=>{},()=>{})
  sockets[0].joined(caps)
  expect(messages.at(-1).librarySpaces).toBe(supported)
  expect(messages.at(-1)).not.toHaveProperty('token')
})

test.each([
  [{buildingSpaces:true, librarySpaces:true}, false],
  [{buildingSpaces:true, extendedVisits:1}, false],
  [{extendedVisits:true}, false],
  [{buildingSpaces:true, extendedVisits:true}, true],
])('the matching survey is required for extended visits (%j)',async (caps,supported)=>{
  const {connect}=await import('../src/together/connection.js')
  const messages=[]
  connect({room:crypto.randomUUID(),key:crypto.randomUUID()},false,
    msg=>messages.push(msg),()=>{},()=>{})
  sockets[0].joined(caps)
  expect(messages.at(-1).extendedVisits).toBe(supported)
})

test.each([
  [{buildingSpaces:true,techHub:true,librarySpaces:true,castGallery:true},false],
  [{lloydDining:true},false],
  [{buildingSpaces:true,lloydDining:1},false],
  [{buildingSpaces:true,lloydDining:true},true],
])('a separate dining survey is required at Lloyd (%j)',async (caps,supported)=>{
  const {connect}=await import('../src/together/connection.js')
  const messages=[]
  connect({room:crypto.randomUUID(),key:crypto.randomUUID()},false,
    msg=>messages.push(msg),()=>{},()=>{})
  sockets[0].joined(caps)
  expect(messages.at(-1).lloydDining).toBe(supported)
})

test.each([
  [{buildingSpaces:true, techHub:true, librarySpaces:true},false],
  [{castGallery:true},false],
  [{buildingSpaces:true,castGallery:'true'},false],
  [{buildingSpaces:true,castGallery:true},true],
])('only a matching space survey enables CAST (%j)',async (caps,supported)=>{
  const {connect}=await import('../src/together/connection.js')
  const messages=[]
  connect({room:crypto.randomUUID(),key:crypto.randomUUID()},false,
    msg=>messages.push(msg),()=>{},()=>{})
  sockets[0].joined(caps)
  expect(messages.at(-1).castGallery).toBe(supported)
})

test.each([
  [{buildingSpaces:true, librarySpaces:true, extendedVisits:true}, false],
  [{buildingSpaces:true, techHub:'yes'}, false],
  [{techHub:true}, false],
  [{buildingSpaces:true, techHub:true}, true],
])('the TechHub needs its own shared survey (%j)',async (caps,supported)=>{
  const {connect}=await import('../src/together/connection.js')
  const messages=[]
  connect({room:crypto.randomUUID(),key:crypto.randomUUID()},false,
    msg=>messages.push(msg),()=>{},()=>{})
  sockets[0].joined(caps)
  expect(messages.at(-1).techHub).toBe(supported)
})

test.each([
  [{buildingSpaces:true,techHub:true}, false],
  [{buildingSpaces:true,eastBridge:'yes'}, false],
  [{eastBridge:true}, false],
  [{buildingSpaces:true,eastBridge:true}, true],
])('East Bridge needs an explicit survey for its main room (%j)',async (caps,supported)=>{
  const {connect}=await import('../src/together/connection.js')
  const messages=[]
  connect({room:crypto.randomUUID(),key:crypto.randomUUID()},false,
    msg=>messages.push(msg),()=>{},()=>{})
  sockets[0].joined(caps)
  expect(messages.at(-1).eastBridge).toBe(supported)
})
