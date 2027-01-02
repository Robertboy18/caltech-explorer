import { newMatch } from '../src/gameplay/soccer.js'
import { test, expect, vi } from 'vitest'
import {
  lobby,
  enter,
  leave,
  handle,
  snapshot,
  persist,
  restore,
  attachment,
  prune,
  hold,
} from '../rooms/state.js'
import * as life from '../rooms/lifetime.js'
import * as admission from '../rooms/admission.js'
import * as protocol from '../src/together/protocol.js'
import { readFileSync } from 'node:fs'

function pair() {
  const key = crypto.randomUUID()
  const s = lobby(key, 100)
  const a = enter(s, key, null, 100, true)
  const b = enter(s, key, null, 101)
  return { key, s, a, b }
}
test('the Pages jobs publish separate static and hosted builds', () => {
  const workflow = readFileSync('.github/workflows/check.yml', 'utf8')
  expect(workflow).toContain('name: simulator-hosted')
  expect(workflow.split('  github-pages:')[1]).not.toContain('simulator-hosted')
  expect(workflow).toContain('verify-solo')
})
test('the stored format loads previous snapshots and rejects a newer format without mutating it', () => {
  const { s } = pair()
  const copy = structuredClone(persist(s, 200))
  expect(copy.schema).toBe(2)
  delete copy.schema
  expect(restore(copy, [], 300).world).toEqual(s.world)
  // A room saved before there was soccer gets its balls, so screens sync them.
  const early = structuredClone(copy)
  delete early.world.soccer
  expect(restore(early, [], 350).world.soccer).toEqual(newMatch())
  const incompatible = { ...copy, schema: 9 }
  expect(restore(incompatible, [], 400)).toBeUndefined()
  expect(incompatible.schema).toBe(9)
})
test('the idle deletion deadline survives wakeups and is cancelled on re-entry', () => {
  const { s, key, a, b } = pair()
  leave(s, a, 200, true)
  leave(s, b, 300)
  const deadline = 300 + 30 * 86400000
  expect(s.expiresAt).toBe(deadline)
  const copy = restore(structuredClone(persist(s, 310)), [], 50000)
  expect(copy.expiresAt).toBe(deadline)
  expect(life.expired(copy, deadline - 1)).toBe(false)
  expect(life.expired(copy, deadline)).toBe(true)
  expect(enter(copy, key, null, deadline - 1)).toBeTruthy()
  expect(copy.expiresAt).toBeUndefined()
})
test('dropped connections retain identity across restore while held, never a duplicate', () => {
  const { s, key, a, b } = pair()
  handle(s, b, { type: 'rename', name: 'Kai' }, 220)
  leave(s, b, 300)
  const copy = restore(structuredClone(persist(s, 310)), [attachment(a)], 350)
  expect(enter(copy, key, b.token, 45299)?.alias).toBe('Kai')
  expect(enter(copy, key, b.token, 45299)).toBeUndefined()
  leave(copy, copy.players[1], 50000)
  prune(copy, 50000 + hold)
  expect(enter(copy, key, b.token, 50000 + hold)).toBeUndefined()
  expect(copy.players.length).toBe(1)
})
test('a lifecycle broadcast advances the resync cursor and skips stale snapshots', () => {
  const { s } = pair()
  const first = snapshot(s, 200)
  const next = life.nextRevision(s)
  expect(next).toBe(first.revision + 1)
  expect(protocol.staleSnapshot(first, { revision: next })).toBe(true)
  expect(protocol.staleSnapshot(first, null)).toBe(false)
})
test('a repeated switch command is applied once even after attachment restore', () => {
  const { s, a, b } = pair()
  handle(s, a, { type: 'start', game: 'lights' }, 150)
  const msg = { type: 'press', index: 0, command: 5 }
  handle(s, b, msg, 200)
  const expected = structuredClone(s.game)
  const copy = restore(structuredClone(persist(s, 210)), [attachment(a), attachment(b)], 220)
  handle(copy, copy.players[1], msg, 240)
  expect(copy.game).toEqual(expected)
  handle(copy, copy.players[1], { ...msg, command: 4 }, 250)
  expect(copy.game).toEqual(expected)
})
test('join bursts are bounded independently from creation and gradually recover', () => {
  const gate = {}
  for (let i = 0; i < 16; i++) expect(admission.admitJoin(gate, 100)).toBe(true)
  expect(admission.admitJoin(gate, 100)).toBe(false)
  expect(admission.admitJoin(gate, 1100)).toBe(true)
})
test('command validation counts UTF-8 bytes and rejects wrong optional types before mutation', () => {
  expect(protocol.frameFits('é'.repeat(512))).toBe(true)
  expect(protocol.frameFits('é'.repeat(513))).toBe(false)
  expect(protocol.frameFits(new Uint8Array(1))).toBe(false)
  expect(protocol.validCommand({ type: 'move', seq: 1, pose: {} })).toBe(false)
  expect(protocol.validCommand({ type: 'judge', yes: 'no' })).toBe(false)
  expect(protocol.validCommand({ type: 'resync', command: 1 })).toBe(true)
})
test('room outcomes have distinct descriptions for all supported close codes', () => {
  for (const [code, word] of [
    [4003, 'invitation'],
    [4005, 'locked'],
    [4006, 'full'],
    [4007, 'removed'],
    [4008, 'update'],
    [4009, 'busy'],
    [4011, 'expired'],
  ])
    expect(protocol.closeMessage(code).toLowerCase()).toContain(word)
})
test('reconnect stays available beyond five attempts and reports an offline status', async () => {
  const sockets = []
  class Socket extends EventTarget {
    static OPEN = 1
    constructor() {
      super()
      sockets.push(this)
    }
    send() {}
    close(code) {
      this.onclose({ code })
    }
  }
  vi.useFakeTimers()
  const events = new EventTarget(),
    changes = [],
    ends = []
  try {
    vi.stubGlobal('window', events)
    vi.stubGlobal('location', { href: 'http://localhost/' })
    vi.stubGlobal('document', new EventTarget())
    vi.stubGlobal('navigator', { onLine: true })
    vi.stubGlobal('WebSocket', Socket)
    const { connect } = await import('../src/together/connection.js')
    const wire = connect(
      { room: crypto.randomUUID(), key: crypto.randomUUID() },
      false,
      () => {},
      (v) => changes.push(v),
      (v) => ends.push(v),
    )
    sockets[0].onmessage({
      data: JSON.stringify({ type: 'joined', token: crypto.randomUUID(), id: 1 }),
    })
    navigator.onLine = false
    sockets[0].close(4010)
    expect(changes.at(-1)).toMatch(/offline/i)
    navigator.onLine = true
    events.dispatchEvent(new Event('online'))
    for (let i = 0; i < 6; i++) {
      await vi.advanceTimersToNextTimerAsync()
      sockets.at(-1).close(1006)
    }
    expect(ends).toEqual([])
    // Well past the old 45 seconds it is still trying, not giving up.
    const tried = sockets.length
    await vi.advanceTimersByTimeAsync(46000)
    expect(ends).toEqual([])
    expect(sockets.length).toBeGreaterThan(tried)
    wire.leave()
  } finally {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  }
})

test('a mismatched hosted service advises a reload in either direction, never enables rooms', async () => {
  const { waitForRooms } = await import('../src/together/availability.js')
  try {
    for (const version of ['campus-room-v1', 'campus-room-v3']) {
      const mismatch = vi.fn()
      vi.stubGlobal('fetch', async () =>
        Response.json({ service: 'campus-rooms', protocol: version }),
      )
      expect(await waitForRooms('https://caltech.world', new EventTarget(), mismatch)).toBe(false)
      expect(mismatch).toHaveBeenCalledOnce()
    }
  } finally {
    vi.unstubAllGlobals()
  }
})
test('review TTL uses the receiving clock and cannot extend the server deadline', () => {
  const { s, a, b } = pair()
  const pose = { x: 1, y: 1, z: 1, mode: 0, room: '', pitch: 0, yaw: 0 }
  a.pose = b.pose = pose
  const request = handle(s, b, { type: 'chat', text: 'Hi' }, 200)
  expect(request.event.ttl).toBe(30000)
  expect(
    handle(s, a, { type: 'judge', id: b.id, yes: true, serial: request.event.serial }, 30200).event
      .type,
  ).toBe('notice')
})

test('the host pins an authoritative outdoor meeting point for visitors and late arrivals', () => {
  const { s, a, b, key } = pair()
  a.pose = { x: 12, z: 24, room: '', mode: 0 }
  expect(handle(s, b, { type: 'meet', on: true }, 150)).toBeUndefined()
  expect(handle(s, a, { type: 'meet', on: true }, 200)).toEqual({ save: true })
  a.pose.x = 45
  enter(s, key, null, 250)
  expect(snapshot(s).meeting).toEqual({ x: 12, z: 24, room: '' })
  handle(s, a, { type: 'meet', on: false }, 300)
  expect(snapshot(s).meeting).toBeNull()
  a.pose.room = '051'
  expect(handle(s, a, { type: 'meet', on: true }, 350)).toBeUndefined()
})
test('protocol accepts a meeting command only with an explicit boolean', () => {
  expect(protocol.validCommand({ type: 'meet', on: true })).toBe(true)
  expect(protocol.validCommand({ type: 'meet' })).toBe(false)
})

test('starting offline releases the client reference so an online retry is possible', async () => {
  try {
    vi.stubGlobal('window', new EventTarget())
    vi.stubGlobal('document', new EventTarget())
    vi.stubGlobal('navigator', { onLine: false })
    const { connect } = await import('../src/together/connection.js')
    let wire, reason
    wire = connect(
      {},
      true,
      () => {},
      () => {},
      (value) => {
        wire = null
        reason = value
      },
    )
    await Promise.resolve()
    expect(reason).toMatch(/offline/i)
    expect(wire).toBeNull()
  } finally {
    vi.unstubAllGlobals()
  }
})
test('hosted copy makes no deletion promise on older Workers', () => {
  expect(readFileSync('src/together/panel.js', 'utf8')).not.toContain(
    'Worlds stay online for 30 days',
  )
})
