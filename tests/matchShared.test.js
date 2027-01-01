// shared.js: what a room member sees and does about the room's match.
import { describe, expect, test } from 'vitest'
import { packFrame } from '../src/match/wire.js'
import { toPitch } from '../src/gameplay/soccer.js'
import { button, byId, click } from './matchDomRig.js'
import { state } from './matchOnlineRig.js'
import { field, record, rig, sat } from './matchSharedRig.js'

describe('subscribing', () => {
  test('watches once there is a match, and again after a reconnect', () => {
    const r = rig()
    r.sync(null)
    expect(r.actions()).toEqual([])
    r.sync(record())
    r.sync(record())
    r.run(1)
    expect(r.actions()).toEqual(['watch'])
    r.shared.clear()
    r.sync(record())
    expect(r.actions()).toEqual(['watch', 'watch'])
  })

  test('a room without matches offers no invitation', () => {
    const r = rig({ football: 0 })
    expect(r.shared.canInvite()).toBe(false)
    const current = rig()
    expect(current.shared.canInvite()).toBe(true)
    current.shared.invite({ pitch: 1, format: 5, level: 2, minutes: 4, walls: true })
    expect(current.world.sent).toEqual([{
      type: 'match', action: 'create', field: 1, format: 5, level: 2, minutes: 4,
      offside: 1, decider: 0, walls: 1,
    }])
  })
})

describe('the invitation card', () => {
  test('every member sees who started what, and can dismiss it', () => {
    const r = rig()
    r.sync(record({ organiser: '7', roster: [sat('7', 1, 0)] }), 3)
    r.run(0.1)
    expect(r.text()).toContain('Ada started 3 a side on North Field')
    expect(button(r.root, 'Join')).toBeTruthy()
    expect(button(r.root, 'Watch')).toBeTruthy()
    r.press('\u00d7')
    r.run(0.1)
    expect(r.card()).toBeUndefined()
    r.sync(record({ organiser: '7', roster: [sat('7', 1, 0)] }), 3)
    r.run(0.1)
    expect(r.card()).toBeUndefined()
  })

  test('a waved-away invitation can be asked for again', () => {
    const r = rig()
    r.sync(record({ organiser: '7', roster: [sat('7', 1, 0)] }), 3)
    r.run(0.1)
    r.press('\u00d7')
    r.run(0.1)
    r.shared.reveal()
    r.run(0.1)
    expect(button(r.root, 'Join')).toBeTruthy()
    expect(r.shared.role()).toBeNull()
  })

  test('Join sends join, from anywhere, and leaves a solo match', () => {
    const r = rig()
    r.world.canPlay = false
    r.world.solo = true
    r.sync(record())
    r.run(0.1)
    r.press('Join')
    expect(r.world.sent.at(-1)).toEqual({ type: 'match', action: 'join', team: -1 })
    expect(r.world.left).toBe(1)
    expect(r.world.unlocked).toBe(1)
  })

  test('a full match offers only watching', () => {
    const r = rig()
    const four = [sat('1', 1, 0), sat('2', 2, 0), sat('3', 4), sat('4', 5)]
    r.sync(record({ roster: four }))
    r.stand(0, 0)
    r.run(8)
    expect(r.text()).toContain('full')
    expect(button(r.root, 'Join')).toBeUndefined()
    expect(r.actions()).toEqual(['watch'])
    // A lobby of three a side still has room to grow.
    r.sync(record({ phase: 'lobby', roster: four }))
    r.run(0.1)
    expect(button(r.root, 'Join')).toBeTruthy()
  })

  test('goes when the match is over', () => {
    const r = rig()
    r.sync(record())
    r.run(0.1)
    r.sync(record({ phase: 'done' }))
    r.run(0.1)
    expect(r.card()).toBeUndefined()
    r.sync(null)
    r.run(0.1)
    expect(r.card()).toBeUndefined()
  })
})

describe('joining by standing near', () => {
  const near = () => {
    const r = rig()
    r.sync(record())
    r.stand(0, field.halfWidth + 10)
    return r
  }

  test('counts down from five, then joins', () => {
    const r = near()
    r.run(0.1)
    expect(r.text()).toContain('Joining in 5')
    r.run(3)
    expect(r.text()).toContain('Joining in 2')
    expect(r.actions()).toEqual(['watch'])
    r.run(2.2)
    r.run(2)
    expect(r.actions()).toEqual(['watch', 'join'])
  })

  test('Not now stops it, and stays stopped', () => {
    const r = near()
    r.run(1)
    r.press('Not now')
    r.run(8)
    expect(r.actions()).toEqual(['watch'])
    expect(button(r.root, 'Join')).toBeTruthy()
  })

  test('not from 21 m, in flight or indoors, or while playing solo; it starts over', () => {
    const r = rig()
    r.sync(record())
    r.stand(0, field.halfWidth + 21)
    r.run(8)
    r.stand(0, field.halfWidth + 19)
    r.world.canPlay = false
    r.run(8)
    r.world.canPlay = true
    r.world.solo = true
    r.run(8)
    expect(r.actions()).toEqual(['watch'])
    r.world.solo = false
    r.run(4)
    r.stand(0, field.halfWidth + 30)
    r.run(1)
    r.stand(0, field.halfWidth + 5)
    r.run(4)
    expect(r.actions()).toEqual(['watch'])
    r.run(1.2)
    expect(r.actions()).toEqual(['watch', 'join'])
  })
})

describe('roles', () => {
  test('a name on the roster plays; leaving stands down at once', () => {
    const r = rig()
    r.sync(record({ roster: [sat('7')] }))
    expect(r.shared.role()).toBe('play')
    r.shared.leave()
    expect(r.actions()).toEqual(['watch', 'leave'])
    expect(r.shared.role()).toBeNull()
    r.stand(0, 0)
    r.sync(record())
    r.run(8)
    // Having left, nothing pulls me back in.
    expect(r.actions()).toEqual(['watch', 'leave'])
    r.press('Join')
    r.sync(record({ roster: [sat('7')] }))
    expect(r.shared.role()).toBe('play')
  })

  test('someone the room has taken off is offered Rejoin on their old team', () => {
    const r = rig()
    r.sync(record({ roster: [sat('7')] }))
    r.sync(record())
    r.stand(0, 0)
    r.run(8)
    expect(r.shared.role()).toBeNull()
    expect(r.text()).toContain('You left the pitch')
    expect(r.actions()).toEqual(['watch'])
    r.press('Rejoin')
    expect(r.world.sent.at(-1)).toEqual({ type: 'match', action: 'join', team: 1 })
    // A team that has filled meanwhile: the next press takes either.
    expect(r.shared.notice('That team is full.')).toBe(true)
    r.run(0.1)
    r.press('Rejoin')
    expect(r.world.sent.at(-1)).toMatchObject({ team: -1 })
  })

  test('a watcher who joins and is then taken off is offered Rejoin, not watching', () => {
    const r = rig()
    r.sync(record())
    r.run(0.1)
    r.press('Watch')
    r.run(0.1)
    r.press('Join')
    r.sync(record({ roster: [sat('7')] }))
    expect(r.shared.role()).toBe('play')
    r.sync(record())
    r.run(0.1)
    expect(r.shared.role()).toBeNull()
    expect(r.text()).toContain('You left the pitch')
  })

  test('Watch brings someone far off to the touchline and stops the countdown', () => {
    const r = rig()
    r.world.canPlay = false
    r.sync(record())
    r.run(0.1)
    r.press('Watch')
    expect(r.shared.role()).toBe('watch')
    expect(r.world.placed).toHaveLength(1)
    const [u, v] = toPitch(0, r.world.placed[0].x, r.world.placed[0].z)
    expect(Math.abs(u)).toBeLessThan(1)
    expect(Math.abs(v)).toBeGreaterThan(field.halfWidth + 1)
    r.world.canPlay = true
    r.run(8)
    expect(r.actions()).toEqual(['watch'])
    r.press('Stop watching')
    expect(r.shared.role()).toBeNull()
  })

  test('the lobby shows the time left, with Start now and Cancel for the organiser', () => {
    const r = rig()
    r.world.now = 6000
    r.sync(record({ phase: 'lobby', organiser: '7', roster: [sat('7', 1, 0), sat('3')] }))
    r.run(0.1)
    expect(r.text()).toContain('Kick off in 14')
    expect(r.text()).toContain('Orange: Ada')
    r.press('Start now')
    r.press('Cancel')
    expect(r.actions()).toEqual(['watch', 'start', 'end'])
    r.sync(record({ phase: 'lobby', roster: [sat('7', 1, 0), sat('3')] }))
    r.run(0.1)
    expect(button(r.root, 'Start now')).toBeUndefined()
    r.press('Leave')
    expect(r.actions().at(-1)).toBe('leave')
  })
})

describe('notices and frames', () => {
  test('a match notice is shown and passes; others are left alone', () => {
    const r = rig()
    expect(r.shared.notice('Name changes are limited. Try later.')).toBe(false)
    expect(r.shared.notice('A match is already running in this room.')).toBe(true)
    r.run(0.1)
    expect(byId(r.root, 'matchNote').textContent).toContain('already running')
    r.run(6)
    expect(byId(r.root, 'matchNote')).toBeUndefined()
  })

  test('a match that stops short says so to those who were in it', () => {
    const note = (before, after) => {
      const r = rig()
      r.sync(before)
      r.sync(after)
      r.run(0.1)
      return byId(r.root, 'matchNote')?.textContent
    }
    const mine = record({ roster: [sat('7')] })
    expect(note(mine, null)).toBe('The match has ended.')
    // Full time has had its own card, and others only lose an invitation.
    expect(note({ ...mine, phase: 'done' }, null)).toBeUndefined()
    expect(note(record(), null)).toBeUndefined()
    const dropped = rig()
    dropped.sync(mine)
    dropped.sync(record())
    dropped.sync(null)
    dropped.run(0.1)
    expect(byId(dropped.root, 'matchNote').textContent).toBe('The match has ended.')
  })

  test('a bystander near a match being played sees it; far off or in a lobby does not', () => {
    const r = rig()
    r.sync(record())
    r.shared.frame(packFrame(state(), 1))
    r.stand(0, field.halfWidth + 40)
    expect(r.shared.ambient(100)).toMatchObject({ me: -1 })
    r.stand(0, field.halfWidth + 400)
    expect(r.shared.ambient(120)).toBeNull()
    r.stand(0, field.halfWidth + 40)
    r.sync(record({ phase: 'lobby' }))
    expect(r.shared.ambient(140)).toBeNull()
  })
})

describe('a match this page is too old or too new for', () => {
  test('is offered only as an update, and nothing is sent for it', () => {
    const g = rig()
    g.stand(0, 0)
    g.sync(record({ v: 2 }))
    g.run(8)
    expect(g.text()).toContain('Update to join')
    expect(g.world.sent).toEqual([])
    expect(g.shared.role()).toBeNull()
    expect(g.shared.canInvite()).toBe(false)
    g.shared.join()
    expect(g.world.sent).toEqual([])
    g.press('\u00d7')
    g.run(0.1)
    expect(g.card()).toBeUndefined()
  })

  test('does not take a seat it already has', () => {
    const g = rig()
    g.sync(record({ v: 2, roster: [{ slot: 4, team: 1, id: '7' }] }))
    g.run(0.1)
    expect(g.shared.role()).toBeNull()
    expect(g.world.sent).toEqual([])
  })
})

describe('while a race is being run', () => {
  test('standing near a pitch does not pull the runner into the match', () => {
    const r = rig()
    let racing = true
    r.social.racing = () => racing
    r.sync(record())
    r.stand(0, field.halfWidth + 10)
    r.run(8)
    expect(r.actions()).toEqual(['watch'])
    expect(r.text()).not.toContain('Joining in')
    racing = false
    r.run(0.1)
    expect(r.text()).toContain('Joining in 5')
  })
})

describe('during hide-and-seek', () => {
  test('no match card is shown, nobody is pulled in, and watching does not move them', () => {
    const r = rig()
    let hiding = false
    r.social.hiding = () => hiding
    r.sync(record())
    r.stand(0, field.halfWidth + 60)
    r.run(0.1)
    // A press already on its way when the round takes hold.
    const watch = button(r.root, 'Watch')
    hiding = true
    click(watch)
    expect(r.world.placed).toEqual([])
    expect(r.shared.role()).toBeNull()
    r.stand(0, field.halfWidth + 10)
    r.run(8)
    expect(r.card()).toBeFalsy()
    expect(r.actions()).toEqual(['watch'])
    hiding = false
    r.run(0.1)
    expect(r.text()).toContain('Joining in 5')
  })
})
