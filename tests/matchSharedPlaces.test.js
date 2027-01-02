// shared.js: choosing a side, a place nobody asked for, and a dropped link.
import { describe, expect, test } from 'vitest'
import { packFrame } from '../src/match/wire.js'
import { button } from './matchDomRig.js'
import { state } from './matchOnlineRig.js'
import { record, rig, sat } from './matchSharedRig.js'

const mine = () => record({ roster: [sat('7', 1, 0)] })

/** Draw the room match once, as index.js does for someone playing. */
function drawn(r) {
  r.shared.frame(packFrame(state(), 1))
  return r.shared.host.view(r.world.now)
}

describe('choosing a side', () => {
  test('the invitation offers either colour as well as a balanced Join', () => {
    const r = rig()
    r.sync(record())
    r.run(0.1)
    r.press('Join Navy')
    expect(r.world.sent.at(-1)).toEqual({ type: 'match', action: 'join', team: 1 })
    r.press('Join Orange')
    expect(r.world.sent.at(-1)).toMatchObject({ team: 0 })
    r.press('Join')
    expect(r.world.sent.at(-1)).toMatchObject({ team: -1 })
  })

  test('not when one side has no room', () => {
    const r = rig()
    r.sync(record({ format: 2, roster: [sat('3', 1, 0)] }))
    r.run(0.1)
    expect(button(r.root, 'Join Orange')).toBeUndefined()
    expect(button(r.root, 'Join Navy')).toBeUndefined()
    expect(button(r.root, 'Join')).toBeTruthy()
  })

  test('the lobby lets me change to the other side while it has room', () => {
    const r = rig()
    r.sync(record({ phase: 'lobby', roster: [sat('3', 1, 0), sat('7', 4, 1)] }))
    r.run(0.1)
    r.press('Switch to Orange')
    expect(r.world.sent.at(-1)).toEqual({ type: 'match', action: 'join', team: 0 })
    r.sync(record({ phase: 'lobby', roster: [sat('3', 1, 0), sat('7', 2, 0)] }))
    r.run(0.1)
    expect(button(r.root, 'Switch to Navy')).toBeTruthy()
    r.sync(record({ phase: 'lobby', format: 2, roster: [sat('3', 1, 0), sat('7', 3, 1)] }))
    r.run(0.1)
    expect(button(r.root, 'Switch to Orange')).toBeUndefined()
  })
})

describe('a place nobody asked for', () => {
  test('is given up by someone playing solo', () => {
    const r = rig()
    r.world.solo = true
    r.sync(mine())
    expect(r.actions()).toEqual(['watch', 'leave'])
    expect(r.shared.role()).toBeNull()
    r.run(0.1)
    expect(r.text()).toContain('You left the pitch')
    expect(r.world.left).toBe(0)
  })

  test('is given up, unmoved, by someone who has gone elsewhere', () => {
    const r = rig()
    r.stand(0, 200)
    r.sync(mine())
    drawn(r)
    expect(r.world.placed).toEqual([])
    expect(r.actions()).toEqual(['watch', 'leave'])
    expect(r.shared.role()).toBeNull()
  })

  test('one just asked for is taken from anywhere', () => {
    const r = rig()
    r.stand(0, 200)
    r.sync(record())
    r.run(0.1)
    r.press('Join')
    r.sync(mine())
    drawn(r)
    expect(r.world.placed).toHaveLength(1)
    expect(r.actions()).toEqual(['watch', 'join'])
  })

  test('so is the place kept for whoever asks for a rematch', () => {
    const r = rig()
    r.stand(0, 200)
    r.sync(record({ phase: 'done' }))
    r.shared.rematch()
    r.sync(mine())
    drawn(r)
    expect(r.world.placed).toHaveLength(1)
  })
})

describe('a dropped link', () => {
  const dropped = () => {
    const r = rig()
    r.stand(0, 0)
    r.sync(mine())
    r.shared.clear(true)
    return r
  }

  test('holds my place until the room gives it back', () => {
    const r = dropped()
    r.run(10)
    expect(r.shared.holding()).toBe(true)
    r.sync(record())
    r.run(0.5)
    expect(r.shared.holding()).toBe(true)
    expect(r.card()).toBeUndefined()
    r.sync(mine())
    expect(r.shared.holding()).toBe(false)
    expect(r.shared.role()).toBe('play')
  })

  test('stops holding when the place does not come back', () => {
    const r = dropped()
    r.sync(record())
    r.run(4)
    expect(r.shared.holding()).toBe(false)
    expect(r.text()).toContain('You left the pitch')
  })

  test('stops at once when the match has gone or changed', () => {
    for (const after of [null, record({ id: 'm2' })]) {
      const r = dropped()
      r.sync(after)
      expect(r.shared.holding()).toBe(false)
    }
  })

  test('is not held for a watcher, or a link that ends for good', () => {
    const watcher = rig()
    watcher.sync(record())
    watcher.run(0.1)
    watcher.press('Watch')
    watcher.shared.clear(true)
    expect(watcher.shared.holding()).toBe(false)
    const gone = dropped()
    gone.shared.clear()
    expect(gone.shared.holding()).toBe(false)
  })

  test('Leave while dropped is told to the room when it is back', () => {
    const r = dropped()
    r.world.linked = false
    r.shared.leave()
    expect(r.shared.holding()).toBe(false)
    expect(r.actions()).toEqual(['watch'])
    r.world.linked = true
    r.sync(record())
    expect(r.actions()).toEqual(['watch', 'watch', 'leave'])
    r.sync(mine())
    expect(r.shared.role()).toBeNull()
  })

  test('Leave is told at once if the link is back and the place is still coming', () => {
    const r = dropped()
    r.sync(record())
    r.shared.leave()
    expect(r.actions()).toEqual(['watch', 'watch', 'leave'])
    expect(r.shared.holding()).toBe(false)
  })

  test('a hold that has run out does not get in the way of Stop watching', () => {
    const r = dropped()
    r.sync(record())
    r.run(4)
    r.press('Watch')
    r.shared.leave()
    expect(r.shared.role()).toBeNull()
  })

  test('a second drop starts the wait again', () => {
    const r = dropped()
    r.sync(record())
    r.run(2)
    r.shared.clear(true)
    r.sync(record())
    r.run(2)
    expect(r.shared.holding()).toBe(true)
  })
})
