// Hide-and-seek, as the room referees it.
import { beforeEach, expect, test, vi } from 'vitest'

const sight = vi.hoisted(() => ({ sees: () => true }))
vi.mock('../src/rules/hideSight.js', () => ({
  sightOf: () => (area, from, to) => sight.sees(from, to, area),
}))
// An open stretch of the Linde area, wherever the surveyed points end up.
vi.mock('../rooms/hideSpots.json', () => ({
  default: {
    areas: {
      linde: { base: [-150.25, 178.5, 0], gather: [-160.75, 186.25, 0], spots: [] },
      // A start point inside a building still has to put people on open ground.
      houses: { base: [235, 125, 0], gather: [238, 125, 0], spots: [] },
      catalina: { base: [-330, -230, 0], gather: [-336, -237, 0], spots: [] },
    },
  },
}))

import { lobby, enter, leave, handle, snapshot, persist, restore, attachment, hold } from '../rooms/state.js'
import { hideTick } from '../rooms/hide.js'
import { levelled } from '../rooms/hideView.js'
import { walkStep } from '../rooms/motion.js'
import { arrivalLevel, cannonBase } from '../rooms/playfield.js'
import { cannonHeight } from '../rooms/objects.js'
import { cannonX, cannonZ, cannonAngle } from '../src/gameplay/roomRules.js'
import { catalinaWalk, stairLane, stairRun } from '../src/world/catalina/catalinaAccess.js'
import { levelHeight } from '../src/world/catalina/catalinaPlan.js'
import { walkways } from '../rooms/walkways.js'
import { ground, staticBlock } from '../rooms/playfield.js'
import { areaFor, inArea, times, scoreRound } from '../src/rules/hide.js'
import { parkingSpots } from '../src/gameplay/cartStops.js'

const now = 100000
const linde = areaFor('linde')

beforeEach(() => {
  sight.sees = () => true
})

const at = (x, z, extra = {}) => ({
  room: '', mode: 0, x, z, y: ground(x, z), yaw: 0, pitch: 0, sitting: false, ...extra,
})

function rig(count = 3) {
  const s = lobby(crypto.randomUUID(), now)
  const people = Array.from({ length: count }, (_, i) => enter(s, s.key, null, now, !i))
  let t = 0
  let seq = 0
  const wall = () => now + t
  const say = (p, msg) => handle(s, p, msg, wall())
  const hide = (p, action, extra) => say(p, { type: 'hide', action, ...extra })
  const wait = (ms) => (t += ms)
  const tick = (ms = 0) => hideTick(s, (t += ms))
  // One movement sample, 100 ms after the last.
  const move = (p, pose, extra) => {
    wait(100)
    return say(p, { type: 'move', seq: ++seq, pose, ...extra })
  }
  // Steps at `speed` to and fro across the open stretch. Says how often the
  // room put the walker back.
  const heading = new Map()
  const walk = (p, speed, ms, extra) => {
    let corrected = 0
    for (let i = 0; i < ms / 100; i++) {
      let way = heading.get(p) ?? -1
      const next = p.pose.x + (way * speed) / 10
      if (next < -169 || next > -141) heading.set(p, (way = -way))
      const x = p.pose.x + (way * speed) / 10
      const result = move(p, { ...p.pose, x, y: ground(x, p.pose.z), ...extra })
      if (result?.event?.type === 'correct') corrected++
    }
    return corrected
  }
  const start = (area = 'linde') => {
    hide(people[0], 'create', { area })
    for (const p of people.slice(1)) hide(p, 'join')
    return hide(people[0], 'start')
  }
  const seek = (area) => {
    start(area)
    return tick(times.hiding)
  }
  // Put a seeker and a hider face to face, three metres apart.
  const face = (seeker, hider, x = -155, z = 190) => {
    seeker.pose = at(x, z)
    hider.pose = at(x, z - 3)
    seeker.trail = hider.trail = []
  }
  const tag = (p) => hide(p, 'tag')
  return { s, people, say, hide, wait, tick, move, walk, start, seek, face, tag, wall, time: () => t }
}
const mailed = (result, event) =>
  (result?.mail ?? []).filter(([, m]) => m.event === event)

test('one player opens a round, others join, and only its opener or the room host starts it', () => {
  const { s, people, hide, wait } = rig(4)
  const [host, a, b, c] = people
  expect(hide(a, 'create', { area: 'nowhere' })).toBeUndefined()
  expect(hide(a, 'create', { area: 'linde' })).toMatchObject({ save: true })
  expect(snapshot(s).hide).toMatchObject({
    area: 'linde', host: a.id, phase: 'lobby', players: [a.id], seekers: [], found: {}, out: {}, scores: {},
  })
  expect(snapshot(s).hide.until).toBe(times.lobby)
  hide(b, 'create', { area: 'linde' })
  expect(snapshot(s).hide.host).toBe(a.id)
  hide(b, 'join')
  hide(c, 'join')
  hide(c, 'leave')
  expect(s.hide.players).toEqual([a.id, b.id])
  expect(hide(b, 'start')?.save).toBeUndefined()
  expect(hide(b, 'cancel')?.save).toBeUndefined()
  expect(s.hide.phase).toBe('lobby')
  expect(hide(host, 'start')).toMatchObject({ save: true })
  expect(s.hide.phase).toBe('hiding')
  wait(1)
  // Nobody joins once hiding has begun.
  hide(c, 'join')
  expect(s.hide.players).toEqual([a.id, b.id])
})

test('a muted player cannot open a round, nor open one after another', () => {
  const { s, people, hide, wait } = rig(2)
  const [, a] = people
  a.quiet = true
  expect(hide(a, 'create', { area: 'linde' })?.save).toBeUndefined()
  a.quiet = false
  hide(a, 'create', { area: 'linde' })
  hide(a, 'cancel')
  expect(s.hide).toBeNull()
  hide(a, 'create', { area: 'linde' })
  expect(s.hide).toBeNull()
  wait(10000)
  hide(a, 'create', { area: 'linde' })
  expect(s.hide.phase).toBe('lobby')
})

test('a lobby starts itself with two and is called off with one', () => {
  const alone = rig(2)
  alone.hide(alone.people[0], 'create', { area: 'linde' })
  expect(alone.hide(alone.people[0], 'start')?.save).toBeUndefined()
  expect(alone.tick(times.lobby - 1).changed).toBe(false)
  expect(alone.tick(1).changed).toBe(true)
  expect(alone.s.hide).toBeNull()

  const pair = rig(2)
  pair.hide(pair.people[0], 'create', { area: 'linde' })
  pair.hide(pair.people[1], 'join')
  const begun = pair.tick(times.lobby)
  expect(pair.s.hide).toMatchObject({ phase: 'hiding', seekers: [1], first: [1] })
  expect(mailed(begun, 'place').map(([to]) => to)).toEqual([[1], [2]])
})

test.each(['linde', 'houses'])('the start places everyone on open ground in %s, apart from each other', (area) => {
  const { people, start } = rig(8)
  const begun = start(area)
  const placed = mailed(begun, 'place')
  expect(placed).toHaveLength(8)
  for (const [[id], { pose }] of placed) {
    const p = people.find((v) => v.id === id)
    expect(p.pose).toMatchObject({ x: pose.x, z: pose.z, room: '', mode: 0 })
    expect(Object.keys(pose)).toEqual(expect.arrayContaining(['x', 'y', 'z', 'yaw']))
    expect(pose.y).toBeCloseTo(ground(pose.x, pose.z), 1)
    expect(staticBlock(pose.x, pose.z)).toBe(false)
    expect(inArea(areaFor(area), pose.x, pose.z)).toBe(true)
  }
  for (const a of people)
    for (const b of people)
      if (a !== b) expect(Math.hypot(a.pose.x - b.pose.x, a.pose.z - b.pose.z)).toBeGreaterThan(0.75)
})

test('nobody is put inside a cart parked at a start point', () => {
  const { s, people, start } = rig(4)
  Object.assign(s.carts[0], { x: -150.25, z: 178.5 })
  Object.assign(s.carts[1], { x: -160.75, z: 186.25 })
  start()
  for (const p of people)
    for (const c of s.carts) expect(Math.hypot(p.pose.x - c.x, p.pose.z - c.z)).toBeGreaterThan(2)
})

test('two seek in a party of six, and whoever has sought least goes next', () => {
  const { s, people, start, hide, wait, tick } = rig(3)
  const seekers = []
  for (let round = 0; round < 4; round++) {
    start()
    seekers.push(...s.hide.seekers)
    hide(people[0], 'cancel')
    wait(10000)
    tick()
  }
  expect(seekers).toEqual([1, 2, 3, 1])
  const six = rig(6)
  six.start()
  expect(six.s.hide.seekers).toEqual([1, 2])
  expect(six.s.hide.first).toEqual([1, 2])
})

test('in a round everyone only walks: no vehicles, flight, rooms, seats or a claimed jump', () => {
  const { people, seek, move } = rig(2)
  const [, hider] = people
  seek()
  const from = { ...hider.pose }
  for (const bad of [
    { mode: 1, y: from.y + 30 },
    { mode: 2 },
    { room: '053', x: 0, z: 0, y: 0 },
    { sitting: true },
  ]) {
    const result = move(hider, { ...from, ...bad })
    expect(result.event).toMatchObject({ type: 'correct', pose: from })
    expect(result.to).toEqual([hider.id])
    expect(hider.pose).toEqual(from)
  }
  const jumped = move(hider, at(from.x - 9, from.z), { jump: true })
  expect(jumped.event.type).toBe('correct')
  expect(hider.pose).toEqual(from)
  // A short step called a jump is only a step.
  const step = move(hider, at(from.x - 0.4, from.z), { jump: true })
  expect(step.event).toMatchObject({ type: 'move', jump: false })
})

test('speed is capped by role, and the seeker stands still while the others hide', () => {
  const { people, start, tick, move, walk } = rig(2)
  const [seeker, hider] = people
  start()
  const post = { ...seeker.pose }
  expect(move(seeker, at(post.x - 1, post.z)).event.type).toBe('correct')
  // Creeping adds up to nothing.
  for (let i = 0; i < 20; i++) move(seeker, at(seeker.pose.x - 0.1, seeker.pose.z))
  expect(Math.hypot(seeker.pose.x - post.x, seeker.pose.z - post.z)).toBeLessThan(0.2)
  expect(move(seeker, { ...seeker.pose, yaw: 1 }).event.type).toBe('move')
  expect(seeker.pose.yaw).toBe(1)
  expect(walk(hider, 5, 1000)).toBe(0)
  tick(times.hiding)
  expect(walk(hider, 5, 6000)).toBe(0)
  expect(walk(hider, 8, 4000)).toBeGreaterThan(3)
  expect(walk(seeker, 10, 6000)).toBe(0)
  expect(walk(seeker, 16, 4000)).toBeGreaterThan(3)
})

test('messages bunched by a stalled link still count, but a crouch is slow', () => {
  const { people, seek, say, wait, walk } = rig(2)
  const [, hider] = people
  seek()
  walk(hider, 5, 500)
  wait(600)
  for (let i = 0; i < 6; i++) {
    const pose = { ...hider.pose, x: hider.pose.x - 0.5 }
    expect(say(hider, { type: 'move', seq: 1000 + i, pose }).event.type).toBe('move')
  }
  expect(walk(hider, 2.5, 2000, { crouch: true })).toBe(0)
  expect(walk(hider, 5, 2000, { crouch: true })).toBeGreaterThan(3)
})

test('a claimed height stays near the ground, and the circle holds', () => {
  const { people, seek, move } = rig(2)
  const [, hider] = people
  seek()
  const { x, z } = hider.pose
  move(hider, { ...hider.pose, y: ground(x, z) + 30 })
  expect(hider.pose.y - ground(x, z)).toBeLessThan(1.2)
  move(hider, { ...hider.pose, y: ground(x, z) - 30 })
  expect(ground(x, z) - hider.pose.y).toBeLessThan(1.2)
  // An honest height on a step is left alone.
  move(hider, { ...hider.pose, y: ground(x, z) + 0.3 })
  expect(hider.pose.y).toBeCloseTo(ground(x, z) + 0.3, 1)
  hider.pose = at(linde.x, linde.z + linde.r + 1.2)
  hider.credit = 1
  expect(move(hider, at(linde.x, hider.pose.z + 0.45)).event.type).toBe('correct')
  expect(move(hider, at(linde.x, hider.pose.z - 0.45)).event.type).toBe('move')
})

test('a tag finds what is in reach and in sight; a miss costs a wait', () => {
  const { s, people, seek, face, tag, wait } = rig(3)
  const [seeker, hider, other] = people
  seek()
  face(seeker, hider)
  other.pose = at(-168, 196)
  expect(tag(hider)?.mail ?? []).toEqual([])
  // Behind a wall.
  sight.sees = () => false
  expect(mailed(tag(seeker), 'miss')).toEqual([[[seeker.id], { type: 'hide', event: 'miss' }]])
  sight.sees = () => true
  // Too soon to try again.
  wait(times.missWait - 1)
  expect(tag(seeker)?.mail ?? []).toEqual([])
  expect(s.hide.found).toEqual({})
  wait(1)
  seeker.pose = { ...seeker.pose, yaw: Math.PI }
  expect(mailed(tag(seeker), 'miss')).toHaveLength(1)
  wait(times.missWait)
  seeker.pose = { ...seeker.pose, yaw: 0 }
  const result = tag(seeker)
  expect(result.save).toBe(true)
  expect(mailed(result, 'found')).toEqual([
    [[seeker.id, hider.id, other.id], { type: 'hide', event: 'found', id: hider.id, by: seeker.id }],
  ])
  expect(s.hide.found[hider.id]).toMatchObject({ by: seeker.id })
  // Three is a small game: the found watch.
  expect(s.hide.seekers).toEqual([seeker.id])
})

test('a tag counts where the hider was a moment ago, not long ago', () => {
  const { s, people, seek, face, tag, move, wait } = rig(3)
  const [seeker, hider, other] = people
  seek()
  other.pose = at(-168, 196)
  face(seeker, hider, -155, 190)
  hider.pose = at(-155, 190 - 4.8)
  move(hider, at(-155, 190 - 5.25))
  tag(seeker)
  expect(s.hide.found[hider.id]).toBeDefined()

  face(seeker, other, -155, 190)
  other.pose = at(-155, 190 - 4.8)
  move(other, at(-155, 190 - 5.25))
  wait(500)
  tag(seeker)
  expect(s.hide.found[other.id]).toBeUndefined()
})

test('in a larger game the found join the seekers, and the round ends with scores then clears', () => {
  const { s, people, seek, face, tag, tick, wait, time } = rig(4)
  const [seeker, ...hiders] = people
  seek()
  const seekFrom = time()
  const found = {}
  let finder = seeker
  for (const [i, hider] of hiders.entries()) {
    wait(12000)
    face(finder, hider, -155, 190 - i)
    tag(finder)
    found[hider.id] = { by: finder.id, at: time() }
    finder = hider
  }
  expect(s.hide.seekers).toEqual([1, 2, 3, 4])
  expect(s.hide.first).toEqual([1])
  expect(tick().changed).toBe(true)
  expect(s.hide).toMatchObject({ phase: 'reveal', until: time() + times.reveal })
  expect(s.hide.scores).toEqual(
    scoreRound({ players: [1, 2, 3, 4], first: [1], found, seekFrom, end: time() }),
  )
  tick(times.reveal)
  expect(s.hide).toMatchObject({ phase: 'ended', until: time() + times.shown })
  tick(times.shown)
  expect(s.hide).toBeNull()
})

test('time runs out: a quarter after a minute, then whistles; the unfound score', () => {
  const { s, people, start, tick, time } = rig(3)
  const [seeker, hider, other] = people
  start()
  expect(tick(times.hiding - 1).changed).toBe(false)
  expect(tick(1).changed).toBe(true)
  expect(s.hide).toMatchObject({ phase: 'seeking', until: time() + times.seeking })
  seeker.pose = at(linde.x, linde.z)
  hider.pose = other.pose = at(linde.x - 10, linde.z - 10)
  expect(tick(times.quarterHint - 1).mail).toEqual([])
  expect(tick(1).mail).toEqual([[[seeker.id], { type: 'hide', event: 'hint', quarter: 'north-west' }]])
  expect(tick(times.whistleFrom - times.quarterHint - 1).mail).toEqual([])
  const first = tick(1).mail
  expect(first).toEqual([
    [[seeker.id], { type: 'hide', event: 'whistle', bearing: -Math.PI / 4, near: true }],
  ])
  expect(tick(times.whistleEvery - 1).mail).toEqual([])
  hider.pose = other.pose = at(linde.x + 40, linde.z)
  expect(tick(1).mail[0][1]).toEqual({ type: 'hide', event: 'whistle', bearing: Math.PI / 2, near: false })
  tick(times.seeking)
  expect(s.hide.phase).toBe('reveal')
  expect(s.hide.scores).toMatchObject({ [seeker.id]: 0, [hider.id]: 28, [other.id]: 28 })
})

test('leaving, a kick and a dropped link end a part in the round', () => {
  const a = rig(4)
  a.seek()
  const [seeker, one, two, three] = a.people
  a.hide(one, 'leave')
  expect(a.s.hide.out).toEqual({ [one.id]: 'left' })
  a.say(seeker, { type: 'kick', id: two.id })
  expect(a.s.hide.out[two.id]).toBe('left')
  leave(a.s, three, a.wall())
  a.tick()
  expect(a.s.hide.out[three.id]).toBeUndefined()
  a.tick(times.away - 1)
  expect(a.s.hide.phase).toBe('seeking')
  a.tick(1)
  expect(a.s.hide.out[three.id]).toBe('away')
  expect(a.s.hide.phase).toBe('reveal')
})

test('a link that comes back in time keeps its part and is told where it stands', () => {
  const { s, people, seek, wait, tick, wall } = rig(3)
  const [, hider] = people
  seek()
  const where = { ...hider.pose }
  const token = hider.token
  leave(s, hider, wall())
  tick()
  wait(times.away - 1000)
  expect(enter(s, s.key, token, wall())).toBe(hider)
  tick(2000)
  expect(s.hide.out).toEqual({})
  expect(hider.pose).toEqual(where)
})

test('a seeker gone before the seek calls the round off; all hiders gone ends it', () => {
  const a = rig(3)
  a.start()
  a.hide(a.people[0], 'leave')
  a.tick()
  expect(a.s.hide).toBeNull()

  const b = rig(2)
  b.seek()
  b.say(b.people[0], { type: 'kick', id: b.people[1].id })
  b.tick()
  expect(b.s.hide.phase).toBe('reveal')
})

test('the lobby passes on when its opener leaves the room', () => {
  const { s, people, hide, wall } = rig(3)
  const [, a, b] = people
  hide(a, 'create', { area: 'linde' })
  hide(b, 'join')
  leave(s, a, wall(), true)
  expect(s.hide).toMatchObject({ host: b.id, players: [b.id], phase: 'lobby' })
})

test('players in a round cannot use the rest of the room', () => {
  const { s, people, seek, say, wait } = rig(3)
  const [seeker, hider, watcher] = people
  seek()
  const bystander = enter(s, s.key, null, now)
  bystander.pose = at(hider.pose.x + 1, hider.pose.z)
  const refused = [
    { type: 'board', index: 0, seat: 'driver' },
    { type: 'object', action: 'sit', serial: 1, x: 0, z: 0 },
    { type: 'activity', action: 'lights' },
    { type: 'ball', pitch: 0, vx: 1, vy: 0, vz: 1 },
    { type: 'talk', student: 1 },
    { type: 'buddy', student: 1 },
    { type: 'chat', phrase: 0 },
    { type: 'emote', index: 0 },
    { type: 'tour', action: 'create', preset: 'caltech' },
    { type: 'race', action: 'create', course: 'dash' },
    { type: 'match', action: 'create', field: 0, format: 2, level: 0, minutes: 2, offside: 0, decider: 0, walls: 0 },
    { type: 'rename', name: 'By the hedge' },
    { type: 'meet', on: true },
    { type: 'environment', action: 'era', year: 1957 },
    { type: 'start', game: 'lights' },
    { type: 'heading', to: 'ramo' },
  ]
  const world = JSON.stringify(s.world)
  for (const p of [seeker, hider, watcher])
    for (const msg of refused) {
      wait(100)
      const result = say(p, msg)
      expect([msg.type, result?.save, result?.world]).toEqual([msg.type, undefined, undefined])
      if (result?.event) expect(result).toMatchObject({ event: { type: 'notice' }, to: [p.id] })
    }
  expect(JSON.stringify(s.world)).toBe(world)
  expect(s).toMatchObject({ meeting: null, game: null })
  expect([s.tour, s.race, s.match]).toEqual([undefined, undefined, undefined])
  expect(people.map((p) => p.alias)).toEqual([undefined, undefined, undefined])
})

test('nobody outside reaches a player by teleport, text, chat or emote', () => {
  const { s, people, seek, say, wait } = rig(2)
  const [host, hider] = people
  // Two more who sit the round out.
  const outsider = enter(s, s.key, null, now)
  const friend = enter(s, s.key, null, now)
  seek()
  say(outsider, { type: 'phone', action: 'invite', id: hider.id })
  say(hider, { type: 'phone', action: 'accept', id: outsider.id })
  for (const p of [host, hider, outsider, friend]) p.pose = at(-168, 196)

  const jump = say(outsider, { type: 'teleport', id: hider.id, seq: 500 })
  expect(jump.event).toEqual({ type: 'teleportError', seq: 500 })
  const back = say(hider, { type: 'teleport', id: outsider.id, seq: 501 })
  expect(back.event).toEqual({ type: 'teleportError', seq: 501 })
  const text = say(outsider, { type: 'phone', action: 'text', id: hider.id, text: 'over here' })
  expect(text).toMatchObject({ event: { type: 'notice' }, to: [outsider.id] })
  expect(say(outsider, { type: 'chat', phrase: 0 }).to).toEqual([outsider.id, friend.id])
  wait(3000)
  expect(say(friend, { type: 'emote', index: 0 }).to).toEqual([outsider.id, friend.id])
  // The host is playing, so free text has nobody to be checked by.
  wait(3000)
  const chat = say(friend, { type: 'chat', text: 'hello there' })
  expect(chat).toMatchObject({ event: { type: 'notice' }, to: [friend.id] })
  expect(friend.pending).toBeFalsy()
})

test('a cyclist outside the round neither knocks down a player nor feels one', () => {
  const { s, people, seek, say, wait } = rig(2)
  const [, hider] = people
  seek()
  const rider = enter(s, s.key, null, now)
  const { x, z } = hider.pose
  rider.pose = at(x + 4, z, { mode: 2, yaw: -Math.PI / 2 })
  // Fast enough to topple anyone on foot.
  for (let i = 1; i <= 10; i++) {
    wait(100)
    const px = x + 4 - i * 0.8
    const result = say(rider, { type: 'move', seq: i, pose: at(px, z, { mode: 2, yaw: -Math.PI / 2 }) })
    expect(result.event.type).toBe('move')
  }
  expect(s.world.motion.falls).toEqual({})
  // Nor is a newcomer nudged aside, which would show where someone is.
  const newcomer = enter(s, s.key, null, now)
  say(newcomer, { type: 'move', seq: 1, pose: at(x, z), jump: true })
  expect(newcomer.pose).toMatchObject({ x, z })
})

test('the start takes people out of carts, seats, buddies, tours, races and texts in review', () => {
  const { s, people, start } = rig(3)
  const [host, a, b] = people
  const [cx, cz] = parkingSpots[0]
  Object.assign(s.carts[0], { driver: a.id, passenger: b.id })
  a.pose = b.pose = at(cx, cz, { mode: 2 })
  s.world.objects.seats[a.id] = { room: '', x: 0, z: 0, y: 0, serial: 1, at: 0 }
  s.world.motion.falls[b.id] = { x: cx, z: cz, dx: 1, dz: 0, time: 0, run: 0 }
  s.world.motion.students[3] = {
    buddy: { owner: a.id, home: { x: 0, z: 0 }, x: 0, z: 0, yaw: 0, step: 0, time: 0, start: 0, line: [], speed: 0 },
  }
  s.world.activities.hunt = { id: b.id, start: 0, spot: 0, carrying: false }
  s.tour = { id: 1, leader: a.id, stops: ['ramo'], index: 0, paused: false, members: [a.id], here: [a.id] }
  s.race = { id: 1, course: 'dash', host: host.id, entrants: [host.id], go: null, gate: {}, time: {}, out: {} }
  b.pending = { serial: crypto.randomUUID(), text: 'behind the bins', expires: now + 30000 }
  start()
  expect(s.carts[0]).toMatchObject({ driver: null, passenger: null })
  expect(s.world.objects.seats).toEqual({})
  expect(s.world.motion.falls).toEqual({})
  expect(s.world.motion.students[3].buddy.owner).toBeNull()
  expect(s.world.activities.hunt).toBeNull()
  expect([s.tour, s.race]).toEqual([null, null])
  expect(b.pending).toBeFalsy()
  expect(people.map((p) => p.exiting)).toEqual([undefined, undefined, undefined])
})

test('positions of the hidden are left out of every snapshot not entitled to them', () => {
  const { s, people, start, tick, say, hide } = rig(3)
  const [seeker, hider, other] = people
  const outsider = enter(s, s.key, null, now)
  const view = (viewer, who) => snapshot(s, now, viewer?.id).players.find((p) => p.id === who.id)
  start()
  const hidden = { alias: undefined, away: true, pose: null, hidden: true }
  for (const viewer of [undefined, outsider, seeker]) {
    expect(view(viewer, hider)).toMatchObject(hidden)
    expect(view(viewer, other)).toMatchObject(hidden)
  }
  expect(view(hider, other).pose).toEqual(other.pose)
  expect(view(hider, hider).pose).toEqual(hider.pose)
  expect(view(outsider, seeker).pose).toEqual(seeker.pose)
  tick(times.hiding)
  // Even in plain view, a hider is only shown once the room has said so.
  expect(view(seeker, hider)).toMatchObject(hidden)
  hide(hider, 'leave')
  expect(view(seeker, hider).pose).toEqual(hider.pose)
  tick(times.seeking)
  expect(s.hide.phase).toBe('reveal')
  for (const viewer of [undefined, outsider, seeker]) expect(view(viewer, other).pose).toEqual(other.pose)
  expect(snapshot(s).hide).toEqual(
    Object.fromEntries(
      ['id', 'area', 'host', 'phase', 'until', 'players', 'seekers', 'first', 'found', 'out', 'scores'].map(
        (k) => [k, s.hide[k]],
      ),
    ),
  )
})

test('a room restored mid-round keeps the round and the hidden positions to itself', () => {
  const { s, people, seek, wall, time } = rig(3)
  const [seeker, hider, other] = people
  seek()
  const where = { ...other.pose }
  leave(s, other, wall())
  const saved = structuredClone(persist(s, wall()))
  const restored = restore(saved, [attachment(seeker), attachment(hider)], wall() + 1000)
  expect(restored.hide).toMatchObject({ phase: 'seeking', seekers: [seeker.id] })
  expect(restored.players.find((p) => p.id === other.id).pose).toEqual(where)
  const seen = snapshot(restored, wall() + 1000, seeker.id)
  expect(seen.players.filter((p) => p.hidden).map((p) => p.id)).toEqual([hider.id, other.id])
  hideTick(restored, time() + times.seeking)
  expect(restored.hide.phase).toBe('reveal')
  expect(hold).toBeGreaterThan(times.away)
})

test('sight is judged from the ground, whatever height a screen claims', () => {
  const x = -160, z = 150
  const floor = Math.max(ground(x, z), arrivalLevel(x, z) ?? -Infinity)
  const low = Math.min(ground(x, z), arrivalLevel(x, z) ?? Infinity)
  expect(levelled({ x, z, y: floor + 5, yaw: 0 }).y).toBeLessThanOrEqual(floor + 0.35 + 1e-9)
  expect(levelled({ x, z, y: low - 2, yaw: 0 }).y).toBeGreaterThanOrEqual(low - 0.35 - 1e-9)
  expect(levelled({ x, z, y: ground(x, z), yaw: 0 }).y).toBe(ground(x, z))
})

test('a player in a round can walk up the Fleming cannon', () => {
  const s = lobby(crypto.randomUUID(), 0)
  const spot = (v) => {
    const x = cannonX + v * Math.sin(cannonAngle), z = cannonZ + v * Math.cos(cannonAngle)
    const pose = { room: '', mode: 0, x, z, yaw: 0, pitch: 0, sitting: false, y: ground(x, z) }
    const deck = cannonHeight(s, pose, 0)
    return deck === undefined ? pose : { ...pose, y: cannonBase + deck }
  }
  const p = { id: 1, pose: spot(-3.4) }
  const refused = []
  let now = 0
  for (let v = -3.2; v <= 3.2; v += 0.2) {
    const next = spot(v)
    if (walkStep(s, p, next, (now += 100), 5.5)) p.pose = next
    else {
      refused.push(Math.round(v * 10) / 10)
      p.pose = next
      p.lastMove = now
    }
  }
  expect(refused).toEqual([])
})

test('a hider climbs a Catalina stair, and is then out of reach from the court below', () => {
  const r = rig(2)
  r.seek('catalina')
  const [seeker, hider] = r.people
  // The stair at the south court's gallery, and the walker's own footing on it.
  const t = walkways.towers.find((o) => Math.hypot(o.x + 343.34, o.z + 241.07) < 0.1)
  const world = (u, v) => [t.x + t.c * u - t.s * v, t.z + t.s * u + t.c * v]
  const lane = stairLane / 2, landing = stairRun + 0.4
  const route = [[-lane, -0.18], [-lane, landing], [lane, landing], [lane, -0.18]]
  let [x, z] = world(...route[0])
  let y = t.foot
  hider.pose = at(x, z, { y })
  const climb = (u, v) => {
    const [tx, tz] = world(u, v)
    const n = Math.ceil(Math.hypot(tx - x, tz - z) / 0.25)
    const [fx, fz] = [x, z]
    for (let i = 1; i <= n; i++) {
      x = fx + ((tx - fx) * i) / n
      z = fz + ((tz - fz) * i) / n
      y = catalinaWalk(walkways, x, z, y, { hits: () => false })
      expect(Number.isFinite(y)).toBe(true)
      const result = r.move(hider, { ...hider.pose, x, z, y })
      expect(result?.event?.type).not.toBe('correct')
      expect(Math.abs(hider.pose.y - y)).toBeLessThan(0.02)
    }
  }
  for (const [u, v] of route.slice(1)) climb(u, v)
  expect(hider.pose.y).toBeGreaterThan(6.5)
  // Sight is judged from where they stand, not from the court under them.
  expect(levelled(hider.pose)).toBe(hider.pose)
  seeker.pose = at(hider.pose.x, hider.pose.z + 3)
  hider.trail = []
  expect(mailed(r.tag(seeker), 'miss')).toHaveLength(1)
  expect(r.s.hide.found).toEqual({})
})

test('a height claimed beside a walkway is still brought down to the ground', () => {
  const r = rig(2)
  r.seek('catalina')
  const [, hider] = r.people
  hider.pose = at(-336, -236)
  r.move(hider, { ...hider.pose, x: -336.3, y: 6.82 })
  expect(hider.pose.x).toBe(-336.3)
  expect(hider.pose.y).toBeLessThan(4.7)
  expect(levelled({ x: -336, z: -236, y: 6.82, yaw: 0 }).y).toBeLessThan(4.7)
})

// The middle of the south court's gallery, over open ground.
function gallery(r) {
  const d = walkways.galleries.find((o) => Math.hypot(o.x + 343.34, o.z + 241.07) < 15)
  const along = (u) => {
    const x = d.x + d.c * u, z = d.z + d.s * u
    return { x, z, level: (n) => d.base + d.grade * u + n * levelHeight }
  }
  const [, hider] = r.people
  const put = (u, n) => {
    const spot = along(u)
    hider.pose = at(spot.x, spot.z, n ? { y: spot.level(n) } : {})
    hider.trail = []
  }
  const claim = (u, n) => {
    const spot = along(u)
    return r.move(hider, { ...hider.pose, x: spot.x, z: spot.z, y: n ? spot.level(n) : ground(spot.x, spot.z) })
  }
  return { d, along, put, claim, middle: d.length / 2 }
}

test.each([1, 2])('no walker claims their way from the court up to level %i', (n) => {
  const r = rig(2)
  r.seek('catalina')
  const [seeker, hider] = r.people
  const g = gallery(r)
  g.put(g.middle, 0)
  g.claim(g.middle + 0.3, n)
  expect(hider.pose.y).toBeLessThan(g.along(g.middle).level(0) + 1)
  // So a seeker beside them still has them.
  seeker.pose = at(hider.pose.x, hider.pose.z + 2)
  hider.trail = []
  r.tag(seeker)
  expect(r.s.hide.found[hider.id]).toBeDefined()
})

test('nor from one walkway to another, up or down, without the stair', () => {
  const r = rig(2)
  r.seek('catalina')
  const [, hider] = r.people
  const g = gallery(r)
  for (const [from, to] of [[1, 2], [2, 1], [1, 0]]) {
    g.put(g.middle, from)
    g.claim(g.middle + 0.5, to)
    expect(hider.pose.y, from + ' to ' + to).toBeCloseTo(g.along(g.middle + 0.5).level(from), 1)
  }
})

test('nobody steps off a walkway into the air', () => {
  const r = rig(2)
  r.seek('catalina')
  const [, hider] = r.people
  const g = gallery(r)
  const spot = g.along(g.middle)
  for (const y of [spot.level(1), ground(spot.x, spot.z)]) {
    g.put(g.middle, 1)
    const was = hider.pose
    // Two metres out from the rail, over the court.
    const result = r.move(hider, { ...was, x: was.x - g.d.s * 2, z: was.z + g.d.c * 2, y })
    expect(result.event.type).toBe('correct')
    expect(hider.pose).toBe(was)
  }
})

// What a walker's own screen makes of a route up or down a stair, sent as
// seldom as a sprint on a slow screen sends it: about once a metre.
test('the stairs take a walker up two floors and down again in long strides', () => {
  const area = areaFor('catalina')
  const lane = stairLane / 2, landing = stairRun + 0.5, ledge = -0.45
  const flight = [[-lane, ledge], [-lane, landing], [lane, landing], [lane, ledge]]
  const route = [[-lane, -0.18], ...flight.slice(1), ...flight]
  let climbed = 0
  for (const t of walkways.towers.filter((o) => inArea(area, o.x, o.z, -4))) {
    const world = ([u, v]) => [t.x + t.c * u - t.s * v, t.z + t.s * u + t.c * v]
    const steps = []
    let [x, z] = world(route[0]), y = t.foot
    for (const point of route.slice(1)) {
      const [tx, tz] = world(point)
      const n = Math.ceil(Math.hypot(tx - x, tz - z) / 0.1)
      const [fx, fz] = [x, z]
      for (let i = 1; i <= n; i++) {
        x = fx + ((tx - fx) * i) / n
        z = fz + ((tz - fz) * i) / n
        y = catalinaWalk(walkways, x, z, y, { hits: () => false })
        if (!Number.isFinite(y)) break
        steps.push({ x, y, z })
      }
      if (!Number.isFinite(y)) break
    }
    // Some landings are cut to fit their building and have no straight route.
    if (!Number.isFinite(y) || y < t.base + 2 * levelHeight - 0.5) continue
    climbed++
    for (const way of [steps, [...steps].reverse()]) {
      const r = rig(2)
      r.seek('catalina')
      const [, hider] = r.people
      hider.pose = at(way[0].x, way[0].z, { y: way[0].y })
      for (let i = 10; i < way.length + 9; i += 10) {
        const spot = way[Math.min(i, way.length - 1)]
        r.wait(200)
        const result = r.move(hider, { ...hider.pose, ...spot })
        expect(result.event.type, `${t.label} at ${i}`).toBe('move')
        expect(Math.abs(hider.pose.y - spot.y), `${t.label} at ${i}`).toBeLessThan(0.02)
      }
    }
  }
  expect(climbed).toBeGreaterThan(5)
})

test('a hider whose link has dropped cannot be tagged where they were', () => {
  const r = rig(3)
  r.seek()
  const [seeker, hider] = r.people
  r.face(seeker, hider)
  leave(r.s, hider, r.wall())
  expect(mailed(r.tag(seeker), 'miss')).toHaveLength(1)
  expect(r.s.hide.found).toEqual({})
})
