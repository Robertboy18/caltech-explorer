// Hosted walking tours, as the room decides them.
import { expect, test } from 'vitest'
import { lobby, enter, leave, handle, snapshot, prune, persist, restore, grace } from '../rooms/state'
import { tourTick } from '../rooms/tours'
import { parseInvite, validCommand } from '../src/together/protocol'
import { caltechWalk } from '../src/gameplay/tours/preset'
import stops from '../src/gameplay/tours/stops.json'

const now = 100000
const pose = (x, z, extra) => ({ x, y: 1, z, yaw: 0, pitch: 0, mode: 0, room: '', ...extra })
function setup(players = 3) {
  const { key } = parseInvite(crypto.randomUUID() + '.' + crypto.randomUUID())
  const s = lobby(key, now)
  const people = Array.from({ length: players }, () => enter(s, key, null, now))
  people.forEach((p, i) => (p.pose = pose(-11 + i, 103)))
  const send = (p, msg, time = now) => handle(s, p, { type: 'tour', ...msg }, time)
  return { s, key, people, send }
}
function started() {
  const room = setup()
  const [host, guest, other] = room.people
  room.send(host, { action: 'create', preset: 'caltech' })
  room.send(guest, { action: 'join' })
  return { ...room, host, guest, other }
}
const at = (key, extra) => pose(stops[key].at[0][0] + 1, stops[key].at[0][1], extra)

test('only the host starts a tour, and leads it from the first stop', () => {
  const { s, people, send } = setup()
  const [host, guest] = people
  expect(send(guest, { action: 'create', preset: 'caltech' })).toBeUndefined()
  expect(s.tour ?? null).toBeNull()
  expect(send(host, { action: 'create', preset: 'caltech' })).toEqual({ save: true })
  expect(snapshot(s).tour).toMatchObject({
    leader: host.id,
    stops: caltechWalk,
    index: 0,
    paused: false,
    members: [host.id],
    here: [],
  })
  expect(send(host, { action: 'create', preset: 'caltech' })).toBeUndefined()
})

test('a tour of chosen stops takes only stops the room knows', () => {
  const { s, people, send } = setup()
  expect(send(people[0], { action: 'create', stops: ['hall', 'nowhere'] })).toBeUndefined()
  expect(s.tour ?? null).toBeNull()
  send(people[0], { action: 'create', stops: ['hall', 'red-door'] })
  expect(s.tour.stops).toEqual(['hall', 'red-door'])
})

test('others join and leave, and only the leader moves the group', () => {
  const { s, host, guest, other, send } = started()
  expect(s.tour.members).toEqual([host.id, guest.id])
  expect(send(guest, { action: 'join' })).toBeUndefined()
  expect(send(guest, { action: 'next' })).toBeUndefined()
  expect(send(other, { action: 'next' })).toBeUndefined()
  send(host, { action: 'next' })
  expect(s.tour.index).toBe(1)
  send(host, { action: 'back' })
  expect(s.tour.index).toBe(0)
  expect(send(host, { action: 'back' })).toBeUndefined()
  send(guest, { action: 'leave' })
  expect(s.tour.members).toEqual([host.id])
  expect(send(guest, { action: 'leave' })).toBeUndefined()
})

test('a paused tour holds its place, and the last stop has no next', () => {
  const { s, host, send } = started()
  send(host, { action: 'pause' })
  expect(s.tour.paused).toBe(true)
  expect(send(host, { action: 'next' })).toBeUndefined()
  send(host, { action: 'resume' })
  expect(s.tour.paused).toBe(false)
  for (let i = 1; i < caltechWalk.length; i++) send(host, { action: 'next' }, now + i * 100)
  expect(s.tour.index).toBe(caltechWalk.length - 1)
  expect(send(host, { action: 'next' }, now + 5000)).toBeUndefined()
})

test('the leader can hand the tour to a member, and the host can always end it', () => {
  const { s, host, guest, other, send } = started()
  expect(send(host, { action: 'lead', id: other.id })).toBeUndefined()
  send(host, { action: 'lead', id: guest.id })
  expect(s.tour.leader).toBe(guest.id)
  expect(send(host, { action: 'next' })).toBeUndefined()
  expect(send(other, { action: 'end' })).toBeUndefined()
  send(host, { action: 'end' })
  expect(s.tour).toBeNull()
})

test('both Wilson 315 viewpoints work while old and current tabs share a tour', () => {
  const { s, people: [host, guest, third], send } = setup()
  send(host, { action: 'create', stops: ['building-122', 'hall'] })
  send(guest, { action: 'join' })
  send(third, { action: 'join' })
  host.pose = pose(-268.94, -294.11)
  guest.pose = pose(-299.09, -296.25, { mode: 2 })
  third.pose = pose(-284, -295)
  expect(tourTick(s)).toBe(true)
  expect(s.tour.here).toEqual([host.id, guest.id])
  guest.pose = pose(-299.09, -296.25, { mode: 1 })
  expect(tourTick(s)).toBe(true)
  expect(s.tour.here).toEqual([host.id])
})

test('arrivals are who is at the stop on foot or wheels now, or inside it', () => {
  const { s, host, guest, send } = started()
  send(host, { action: 'create', stops: ['red-door'] })
  send(host, { action: 'end' })
  send(host, { action: 'create', stops: ['red-door', 'hall'] })
  send(guest, { action: 'join' })
  expect(tourTick(s)).toBe(false)
  host.pose = at('red-door')
  expect(tourTick(s)).toBe(true)
  expect(s.tour.here).toEqual([host.id])
  expect(tourTick(s)).toBe(false)
  guest.pose = at('red-door', { mode: 1 })
  expect(tourTick(s)).toBe(false)
  guest.pose = pose(0, 0, { room: stops['red-door'].code })
  expect(tourTick(s)).toBe(true)
  expect(s.tour.here).toEqual([host.id, guest.id])
  host.pose = pose(-11, 103)
  expect(tourTick(s)).toBe(true)
  expect(s.tour.here).toEqual([guest.id])
  send(host, { action: 'next' })
  expect(s.tour.here).toEqual([])
})

test('a leader who leaves hands on; an empty tour ends', () => {
  const { s, host, guest, other, send } = started()
  send(other, { action: 'join' })
  send(host, { action: 'lead', id: guest.id })
  leave(s, guest, now, true)
  expect(s.tour.leader).toBe(host.id)
  expect(s.tour.members).toEqual([host.id, other.id])
  leave(s, host, now, true)
  expect(s.tour.leader).toBe(other.id)
  leave(s, other, now, true)
  expect(s.tour).toBeNull()
})

test('a dropped leader keeps the tour through the grace, then it moves on', () => {
  const { s, host, guest } = started()
  leave(s, host, now)
  expect(s.tour.leader).toBe(host.id)
  prune(s, now + grace - 1)
  expect(s.tour.leader).toBe(host.id)
  prune(s, now + grace + 1)
  expect(s.tour.leader).toBe(guest.id)
  expect(s.tour.members).toContain(host.id)
})

test('a saved room keeps its tour and forgets members who are gone', () => {
  const { s, host, guest, send } = started()
  send(host, { action: 'next' })
  const saved = JSON.parse(JSON.stringify(persist(s, now)))
  expect(saved.schema).toBe(2)
  saved.players = saved.players.filter((p) => p.id !== guest.id)
  const back = restore(saved, [], now + 1000)
  expect(back.tour).toMatchObject({ index: 1, members: [host.id], leader: host.id })
})

test('the room takes only well-formed tour commands', () => {
  const good = [
    { action: 'create', preset: 'caltech' },
    { action: 'create', stops: ['hall'] },
    { action: 'join' },
    { action: 'leave' },
    { action: 'next' },
    { action: 'back' },
    { action: 'pause' },
    { action: 'resume' },
    { action: 'end' },
    { action: 'lead', id: 2 },
  ]
  const bad = [
    { action: 'create' },
    { action: 'create', preset: 'other' },
    { action: 'create', preset: 'caltech', stops: ['hall'] },
    { action: 'create', stops: [] },
    { action: 'create', stops: Array(21).fill('hall') },
    { action: 'create', stops: ['Hall!'] },
    { action: 'create', stops: 'hall' },
    { action: 'lead' },
    { action: 'lead', id: -1 },
    { action: 'teleport' },
  ]
  for (const msg of good) expect(validCommand({ type: 'tour', ...msg }), JSON.stringify(msg)).toBe(true)
  for (const msg of bad) expect(validCommand({ type: 'tour', ...msg }), JSON.stringify(msg)).toBe(false)
})

test('someone counted stays counted until well clear, so the edge cannot flicker', () => {
  const { s, host, send } = started()
  send(host, { action: 'next' })
  const [x, z] = stops[s.tour.stops[1]].at[0]
  host.pose = pose(x + 7.9, z)
  expect(tourTick(s)).toBe(true)
  host.pose = pose(x + 9, z)
  expect(tourTick(s)).toBe(false)
  expect(s.tour.here).toEqual([host.id])
  host.pose = pose(x + 12, z)
  expect(tourTick(s)).toBe(true)
  host.pose = pose(x + 9, z)
  expect(tourTick(s)).toBe(false)
})

test('a stop whose rooms have their own names still counts people inside', () => {
  const { s, host, guest, send } = started()
  send(host, { action: 'end' })
  send(host, { action: 'create', stops: ['ramo', 'athenaeum'] })
  send(guest, { action: 'join' })
  host.pose = pose(0, 0, { room: 'ramo' })
  guest.pose = pose(0, 0, { room: '077' })
  tourTick(s)
  expect(s.tour.here).toEqual([host.id])
  send(host, { action: 'next' })
  host.pose = pose(0, 0, { room: 'einstein' })
  guest.pose = pose(0, 0, { room: '061-1' })
  tourTick(s)
  expect(s.tour.here).toEqual([host.id, guest.id])
})

test('an owner who reopens does not leave a tour led by their old place', () => {
  const { key } = parseInvite(crypto.randomUUID() + '.' + crypto.randomUUID())
  const s = lobby(key, now)
  const owner = enter(s, key, null, now, true)
  handle(s, owner, { type: 'tour', action: 'create', preset: 'caltech' }, now)
  leave(s, owner, now)
  enter(s, key, null, now + grace + 1, true)
  expect(s.tour).toBeNull()
})

test('the first one back takes over from a guide who stayed away', () => {
  const { s, key, host, guest } = started()
  leave(s, guest, now)
  leave(s, host, now)
  prune(s, now + grace + 1)
  enter(s, key, guest.token, now + grace + 2)
  expect(s.tour.leader).toBe(guest.id)
})

test('joining after the guide has long gone takes over the tour', () => {
  const { s, key, people, send } = setup()
  const [, guide] = people
  s.host = guide.id
  send(guide, { action: 'create', preset: 'caltech' })
  leave(s, guide, now)
  const late = enter(s, key, null, now + grace + 1000)
  send(late, { action: 'join' }, now + grace + 2000)
  expect(s.tour.leader).toBe(late.id)
})

test('the Keck interior does not count as arriving at Tolman-Bacher House', () => {
  const { s, people, send } = setup()
  const [host] = people
  send(host, { action: 'create', stops: ['building-tolman'] })
  host.pose = pose(0, 0, { room: '127' })
  tourTick(s)
  expect(s.tour.here).toEqual([])
})
