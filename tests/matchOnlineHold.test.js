// matchPlay in a room: a dropped link, a watcher who goes elsewhere, and the
// speed below which a stalled frame is still a run.
import { describe, expect, test } from 'vitest'
import { court } from '../src/match/court.js'
import { sprinted } from '../src/together/movement.js'
import { button, byId, click } from './matchDomRig.js'
import { inRoom } from './matchInRoomRig.js'
import { state } from './matchOnlineRig.js'

const field = court(0, 3)
const others = () => {
  const s = state()
  return { ...s, players: s.players.map((p) => (p.human === '7' ? { ...p, human: null } : p)) }
}

describe('a dropped link in a match', () => {
  const dropped = () => {
    const g = inRoom()
    g.stand(0, 0)
    g.room(state())
    g.drop()
    g.match.clear(true)
    for (let i = 0; i < 120; i++) g.frame()
    return g
  }

  test('keeps the match up and offers no other on the same pitch', () => {
    const g = dropped()
    expect(g.match.active).toBe(true)
    expect(g.match.offer()).toBeUndefined()
    expect(g.press('KeyG')[0]).toBe(true)
    expect(g.said('setup.open')).toEqual([])
    expect(g.said('view.hide')).toEqual([])
    expect(g.last('hud.update')[2].cue).toBe('Reconnecting to the room')
  })

  test('stands as it was last seen, though the room\u2019s clock is gone', () => {
    const g = inRoom()
    g.stand(0, 0)
    g.room(state())
    const before = g.last('view.draw')[1]
    g.drop()
    g.match.clear(true)
    for (let i = 0; i < 120; i++) g.frame()
    expect(g.last('view.draw')[1]).toMatchObject({ phase: 'live', tick: before.tick })
  })

  test('carries on once the place is back', () => {
    const g = dropped()
    g.room(others())
    expect(g.match.active).toBe(true)
    g.room(state())
    expect(g.match.active).toBe(true)
    expect(g.last('hud.update')[2].cue).not.toBe('Reconnecting to the room')
  })

  test('takes it down when the room has ended for me', () => {
    const g = dropped()
    g.match.clear()
    expect(g.match.active).toBe(false)
  })
})

test('a watcher who goes elsewhere has stopped watching', () => {
  const g = inRoom()
  g.stand(0, field.halfWidth + 30)
  g.room(others())
  click(button(g.root, 'Watch'))
  g.room(others())
  expect(g.match.active).toBe(true)
  g.stand(0, field.halfWidth + 400)
  g.room(others())
  expect(g.match.active).toBe(false)
  expect(byId(g.root, 'matchInvite')?.textContent ?? '').not.toContain('Watching')
})

test('someone flying over the court is not pulled down into a place they never asked for', () => {
  const g = inRoom()
  g.stand(0, 0)
  g.world.mode = 1
  g.room(state())
  expect(g.world.visits).toEqual([])
  expect(g.sent.at(-1)).toEqual({ type: 'match', action: 'leave' })
})

test('only a short stall passes for running', () => {
  expect(sprinted(0.8, 0.1)).toBe(true)
  expect(sprinted(7, 0.9)).toBe(true)
  expect(sprinted(20, 5)).toBe(false)
  expect(sprinted(2, 0.1)).toBe(false)
})
