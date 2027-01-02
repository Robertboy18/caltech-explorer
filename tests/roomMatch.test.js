// The room's match commands, through handle(): start, join, acts and leaving.
import { describe, expect, test } from 'vitest'
import { lobby, enter, leave, handle, attachment, snapshot, hold } from '../rooms/state.js'
import { tickMatch, refusesBall } from '../rooms/match.js'
import { validCommand } from '../src/together/protocol.js'
import { unpackFrame } from '../src/match/wire.js'
import { toWorld } from '../src/gameplay/soccer.js'

const wall = 1_000_000
const settings = { field: 0, format: 3, level: 0, minutes: 3, offside: 0, decider: 0, walls: 0 }

function room(count = 2) {
  const s = lobby(crypto.randomUUID(), wall)
  const people = Array.from({ length: count }, () => enter(s, s.key, null, wall))
  const send = (p, action, more = {}, ms = 0) =>
    handle(s, p, { type: 'match', action, ...more }, wall + ms)
  const create = (p, more = {}, ms = 0) => send(p, 'create', { ...settings, ...more }, ms)
  const run = (from, to) => {
    const frames = []
    for (let t = from; t <= to; t += 50) {
      const { frame } = tickMatch(s, t)
      if (frame) frames.push(frame)
    }
    return frames
  }
  return { s, people, send, create, run }
}
const football = (s) => s.world.football
const stand = (p, u, v, pitch = 0) => {
  const [x, z] = toWorld(pitch, u, v)
  p.pose = { room: '', x, z, y: 1, yaw: 0, pitch: 0, mode: 0 }
}
const slotOfPlayer = (s, p) => s.match.players.findIndex((q) => q.human === String(p.id))

describe('starting', () => {
  test('a new room has no match and says so in the snapshot', () => {
    const { s } = room()
    expect(football(s)).toBeNull()
    expect(snapshot(s).world.football).toBeNull()
  })

  test('any member opens a 20 s lobby and is seated as organiser', () => {
    const { s, people, create } = room(3)
    const [, b] = people
    expect(create(b, {}, 100)).toEqual({ world: true })
    expect(football(s)).toMatchObject({
      v: 1, phase: 'lobby', pitch: 0, format: 3, level: 0, organiser: String(b.id),
      startsAt: 20100, score: [0, 0], period: 1, result: null,
      opts: { minutes: 3, offside: false, decider: false, walls: false },
      roster: [{ slot: 1, team: 0, id: String(b.id) }],
    })
    expect(snapshot(s).world.football).toEqual(football(s))
    expect(JSON.stringify(snapshot(s))).not.toContain('"joining"')
  })

  test('alone in the room the match starts at once', () => {
    const { s, people, create } = room(1)
    create(people[0], {}, 500)
    expect(football(s)).toMatchObject({ phase: 'playing', startsAt: 500 })
    expect(s.match.phase).toBe('countdown')
  })

  test('the lobby starts by itself after 20 s', () => {
    const { s, people, create, run } = room(2)
    create(people[0])
    run(0, 19900)
    expect(s.match.phase).toBe('lobby')
    run(19950, 20100)
    expect(football(s).phase).toBe('playing')
    expect(s.match.phase).toBe('countdown')
  })

  test('only the organiser starts now; the organiser or host ends it, keeping the key', () => {
    const { s, people, send, create } = room(3)
    const [host, b, c] = people
    create(b)
    expect(send(c, 'start')).toEqual({})
    expect(send(c, 'end')).toEqual({})
    expect(football(s).phase).toBe('lobby')
    expect(send(b, 'start', {}, 2000)).toEqual({ world: true })
    expect(football(s)).toMatchObject({ phase: 'playing', startsAt: 2000 })
    expect(send(host, 'end')).toEqual({ world: true })
    expect(s.world).toHaveProperty('football', null)
    expect(s.match).toBeNull()
  })

  test('one match per room, one create per 10 s, none for muted players', () => {
    const { s, people, send, create } = room(2)
    const [a, b] = people
    create(a)
    expect(create(b).event.text).toMatch(/already/)
    send(a, 'end')
    expect(create(a, {}, 5000).event.text).toMatch(/moment/)
    expect(create(a, {}, 10001)).toEqual({ world: true })
    send(a, 'end', {}, 10002)
    b.quiet = true
    const refused = create(b, {}, 30000)
    expect(refused.event.text).toMatch(/muted/i)
    expect(refused.to).toEqual([b.id])
    expect(football(s)).toBeNull()
  })

  test('a fallen player may leave or watch but not start or join', () => {
    const { s, people, send, create } = room(2)
    const [a, b] = people
    create(a)
    s.world.motion.falls[b.id] = { time: 0 }
    s.world.motion.falls[a.id] = { time: 0 }
    expect(send(b, 'join', { team: -1 })).toBeUndefined()
    expect(send(b, 'watch')).toBeTruthy()
    expect(send(a, 'leave')).toEqual({ world: true })
    expect(football(s).roster).toEqual([])
  })
})

describe('joining', () => {
  test('team -1 balances the teams by people, and a colour can be chosen', () => {
    const { s, people, send, create } = room(4)
    const [a, b, c, d] = people
    create(a)
    send(b, 'join', { team: -1 })
    send(c, 'join', { team: 1 })
    send(d, 'join', { team: -1 })
    expect(football(s).roster.map((r) => [r.team, r.id])).toEqual([
      [0, String(a.id)], [0, String(d.id)], [1, String(b.id)], [1, String(c.id)],
    ])
  })

  test('changing colour moves the player, joining twice does nothing', () => {
    const { s, people, send, create } = room(2)
    const [a, b] = people
    create(a)
    send(b, 'join', { team: 1 })
    expect(send(b, 'join', { team: -1 })).toEqual({})
    expect(send(b, 'join', { team: 0 })).toEqual({ world: true })
    expect(football(s).roster.map((r) => r.team)).toEqual([0, 0])
    expect(s.match.players.filter((p) => p.human === String(b.id))).toHaveLength(1)
  })

  test('more people than slots upgrades the lobby to 5 a side, keeping seats', () => {
    const { s, people, send, create } = room(6)
    create(people[0])
    for (const p of people.slice(1, 4)) send(p, 'join', { team: -1 })
    expect(football(s).format).toBe(3)
    send(people[4], 'join', { team: -1 })
    expect(football(s).format).toBe(5)
    expect(s.match.players).toHaveLength(10)
    expect(football(s).roster).toHaveLength(5)
    expect(football(s).organiser).toBe(String(people[0].id))
    expect(football(s).roster.filter((r) => r.team === 0)).toHaveLength(3)
  })

  test('once playing, a full match refuses with a notice', () => {
    const { s, people, send, create } = room(5)
    create(people[0])
    for (const p of people.slice(1, 4)) send(p, 'join', { team: -1 })
    send(people[0], 'start')
    expect(send(people[4], 'join', { team: -1 }).event.text).toMatch(/watch/i)
    expect(football(s).format).toBe(3)
  })

  test('there is nothing to join without a match', () => {
    const { people, send } = room(1)
    expect(send(people[0], 'join', { team: -1 }).event.text).toMatch(/no match/i)
  })
})

describe('frames and watching', () => {
  test('nothing is packed until someone watches', () => {
    const { people, send, create, run } = room(2)
    create(people[0])
    expect(run(0, 500)).toEqual([])
    send(people[1], 'watch', {}, 500)
    expect(people[1].watch).toBe(true)
    expect(attachment(people[1]).watch).toBe(true)
    const frames = run(550, 700)
    expect(frames).toHaveLength(1)
    expect(unpackFrame(frames[0])).toMatchObject({ phase: 'lobby', players: expect.any(Array) })
  })

  test('the lobby sends on roster changes only, play at 10 Hz with rising numbers', () => {
    const { people, send, create, run } = room(2)
    const [a, b] = people
    create(a)
    send(a, 'watch')
    expect(run(0, 2000)).toHaveLength(1)
    send(b, 'join', { team: -1 }, 2000)
    const joined = run(2050, 2200)
    expect(joined).toHaveLength(1)
    expect(joined[0].players.map((row) => row.at(-1))).toContain(String(b.id))
    send(a, 'start', {}, 2200)
    const frames = run(2250, 4250)
    expect(frames.length).toBeGreaterThanOrEqual(16)
    expect(frames.length).toBeLessThanOrEqual(24)
    for (const [i, f] of frames.entries()) if (i) expect(f.n).toBeGreaterThan(frames[i - 1].n)
  })

  test('a dropped socket stops watching until it asks again', () => {
    const { s, people, send } = room(2)
    send(people[1], 'watch')
    leave(s, people[1], wall + 10)
    expect(people[1].watch).toBeUndefined()
  })
})

// A match in open play, with the ball at this person's feet.
function open(game, p, ms = 100) {
  const { s, run } = game
  run(0, ms)
  const slot = slotOfPlayer(s, p)
  s.match = {
    ...s.match, phase: 'live', restart: null, owner: slot, ownedAt: s.match.tick,
    players: s.match.players.map((q) => (q.slot === slot ? { ...q, u: 0, v: 0, fu: 1, fv: 0 } : q)),
    ball: { u: 0.6, v: 0, h: 0.17, du: 0, dv: 0, dh: 0 },
  }
  stand(p, 0, 0)
  return slot
}
const kick = (game, p, n, ms, more = {}) =>
  game.send(p, 'act', { kind: 'shot', n, at: game.s.match.tick, yaw: 0, power: 0.5, ...more }, ms)

describe('acts', () => {
  test('a kick is ruled on the server, acked, and writes nothing to the world', () => {
    const game = room(1)
    game.create(game.people[0])
    const slot = open(game, game.people[0])
    const before = JSON.stringify(game.s.world)
    expect(kick(game, game.people[0], 1, 100)).toEqual({})
    expect(game.s.match.ack[slot]).toBe(1)
    expect(game.s.match.owner).toBe(-1)
    expect(Math.hypot(game.s.match.ball.du, game.s.match.ball.dv)).toBeGreaterThan(10)
    expect(JSON.stringify(game.s.world)).toBe(before)
  })

  test('acts have their own burst of 8 at 5 a second and spare the other budget', () => {
    const game = room(1)
    const [p] = game.people
    game.create(p)
    const slot = open(game, p)
    const general = p.budget
    const answers = []
    for (let n = 1; n <= 12; n++) answers.push(kick(game, p, n, 100, { kind: 'call' }))
    expect(answers.filter(Boolean)).toHaveLength(8)
    expect(game.s.match.ack[slot]).toBe(8)
    expect(p.budget).toBe(general)
    expect(kick(game, p, 13, 300, { kind: 'call' })).toEqual({})
    expect(kick(game, p, 14, 300, { kind: 'call' })).toBeUndefined()
  })

  test('spectators, fallen players and fresh jumps cannot strike', () => {
    const game = room(2)
    const [a, b] = game.people
    game.create(a)
    game.send(a, 'start')
    const slot = open(game, a)
    expect(kick(game, b, 1, 100)).toBeUndefined()
    game.s.world.motion.falls[a.id] = { time: 0 }
    kick(game, a, 1, 100)
    expect(game.s.match.nak[slot]).toBe(1)
    delete game.s.world.motion.falls[a.id]
    a.jumpedAt = 0
    kick(game, a, 2, 1200)
    expect(game.s.match.nak[slot]).toBe(2)
    expect(game.s.match.owner).toBe(slot)
    kick(game, a, 3, 1600)
    expect(game.s.match.ack[slot]).toBe(3)
  })

  test('jumps and teleports are remembered, walking is not', () => {
    const { s, people } = room(1)
    const [p] = people
    const move = (seq, x, z, jump, ms) =>
      handle(s, p, { type: 'move', seq, jump, pose: { room: '', x, z, y: 90, yaw: 0, pitch: 0, mode: 1 } }, wall + ms)
    move(1, 0, 0, false, 100)
    expect(p.jumpedAt).toBe(100)
    move(2, 0.5, 0, false, 200)
    expect(p.jumpedAt).toBe(100)
    move(3, 40, 0, true, 300)
    expect(p.jumpedAt).toBe(300)
  })
})

describe('the free ball', () => {
  const touch = (pitch) => ({ type: 'ball', pitch, vx: 0, vz: -5, vy: 0 })

  test('the match pitch refuses it while playing, the other stays free', () => {
    const { s, people, send, create } = room(2)
    const [a, old] = people
    const beside = (pitch) => stand(old, 0.5, 0, pitch)
    create(a)
    beside(0)
    expect(handle(s, old, touch(0), wall + 100)).toEqual({ world: true })
    send(a, 'start', {}, 200)
    expect(refusesBall(s.world, 0)).toBe(true)
    expect(handle(s, old, touch(0), wall + 300)).toBeUndefined()
    beside(1)
    expect(handle(s, old, touch(1), wall + 400)).toEqual({ world: true })
    send(a, 'end', {}, 500)
    beside(0)
    expect(refusesBall(s.world, 0)).toBe(false)
  })
})

describe('leaving', () => {
  test('leaving frees the slot and passes on the organiser to the longest seated', () => {
    const { s, people, send, create } = room(3)
    const [a, b, c] = people
    create(a)
    send(c, 'join', { team: -1 })
    send(b, 'join', { team: -1 })
    expect(send(a, 'leave')).toEqual({ world: true })
    expect(football(s).organiser).toBe(String(c.id))
    expect(football(s).roster.map((r) => r.id)).not.toContain(String(a.id))
    leave(s, c, wall + 100, true)
    expect(football(s).organiser).toBe(String(b.id))
  })

  test('a dropped socket keeps the slot 60 s and watching again reclaims it', () => {
    const { s, people, send, create } = room(2)
    const [a, b] = people
    create(a)
    send(b, 'join', { team: -1 })
    const slot = slotOfPlayer(s, b)
    leave(s, b, wall + 1000)
    expect(s.match.players[slot]).toMatchObject({ human: null, reserved: { id: String(b.id) } })
    expect(s.match.players[slot].reserved.until).toBe(60 + 3600)
    expect(football(s).roster).toHaveLength(1)
    const back = enter(s, s.key, b.token, wall + 2000)
    expect(send(back, 'watch', {}, 2000)).toEqual({ world: true })
    expect(s.match.players[slot]).toMatchObject({ human: String(b.id), reserved: null })
  })

  test('a room leave or a removal by the host frees the slot for good', () => {
    const { s, people, send, create } = room(2)
    const [a, b] = people
    create(b)
    handle(s, a, { type: 'kick', id: b.id }, wall + 100)
    expect(football(s).roster).toEqual([])
    expect(s.match.players.every((p) => !p.reserved)).toBe(true)
    expect(football(s).organiser).toBeNull()
    send(a, 'join', { team: -1 }, 200)
    expect(football(s).organiser).toBe(String(a.id))
  })

  test('a seat held too long is dropped with the player', () => {
    const { s, people, create } = room(2)
    const [a, b] = people
    create(b)
    leave(s, b, wall + 100)
    enter(s, s.key, null, wall + 200 + hold)
    expect(s.players).not.toContain(b)
    expect(s.match.players.every((p) => !p.reserved && p.human === null)).toBe(true)
    expect(a.id).toBeTruthy()
  })
})

describe('messages', () => {
  const ok = (m) => validCommand({ type: 'match', ...m })
  test('every action is checked for its enums, integers and ranges', () => {
    for (const action of ['watch', 'leave', 'start', 'end', 'rematch'])
      expect(ok({ action })).toBe(true)
    expect(ok({ action: 'create', ...settings })).toBe(true)
    for (const bad of [
      { field: 2 }, { format: 4 }, { format: 'full' }, { level: 3 }, { minutes: 0 },
      { minutes: 11 }, { minutes: 1.5 }, { offside: true }, { walls: 2 }, { decider: undefined },
    ]) expect(ok({ action: 'create', ...settings, ...bad })).toBe(false)
    for (const team of [-1, 0, 1]) expect(ok({ action: 'join', team })).toBe(true)
    expect(ok({ action: 'join', team: 2 })).toBe(false)
    const act = { action: 'act', kind: 'pass', n: 1, at: 10, yaw: -3, power: 1 }
    expect(ok(act)).toBe(true)
    for (const bad of [
      { kind: 'punch' }, { n: 0 }, { at: -1 }, { at: Infinity }, { yaw: 7.1 }, { power: 1.1 },
    ]) expect(ok({ ...act, ...bad })).toBe(false)
    expect(ok({ action: 'explode' })).toBe(false)
    expect(ok({ action: 'watch', command: 0 })).toBe(false)
  })
})
