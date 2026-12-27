// online.js: the ball it predicts for me gives way as soon as the room's shows
// that it cannot be so.
import { describe, expect, test } from 'vitest'
import { rig, state, still } from './matchOnlineRig.js'
import { yawFromFace } from '../src/match/court.js'

const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
const ball = (more) => ({ ...still, ...more })
const shot = { n: 1, kind: 'shot', slot: 4, team: 1, u: 0, v: 0, power: 1 }

/** Me in slot 1, settled, then standing where asked. */
function seated(more, at) {
  const r = rig()
  r.send(state(more))
  r.run(50)
  r.stand(...at)
  r.run(100)
  return r
}

describe('a ball I have taken before the room has said so', () => {
  const taken = () => {
    const r = seated({ ball: ball({ u: 0, v: 0 }) }, [-3, 0])
    r.stand(-0.5, 0)
    expect(r.run(50).owner).toBe(1)
    return r
  }

  test('is let go as soon as the room shows someone else has struck it', () => {
    const r = taken()
    const theirs = ball({ u: -8, v: 3, du: -15, dv: 3 })
    r.send(state({ epoch: 2, ball: theirs, events: [shot] }))
    const view = r.run(1000 / 60)
    expect(view.owner).toBe(-1)
    expect(apart(view.ball, theirs)).toBeLessThan(1.5)
  })

  test('is let go when the room\u2019s ball is far off and leaving', () => {
    const r = taken()
    r.send(state({ ball: ball({ u: -8, v: 3, du: -10, dv: 2 }) }))
    expect(r.run(1000 / 60).owner).toBe(-1)
  })

  test('is let go sooner once the room has had time to see me reach it', () => {
    const away = ball({ u: 2.5, v: 0, du: 5 })
    const early = taken()
    early.send(state({ ball: away }), { late: 100 })
    expect(early.run(1000 / 60).owner).toBe(1)
    const later = taken()
    later.run(250)
    later.send(state({ ball: away }))
    expect(later.run(1000 / 60).owner).toBe(-1)
  })

  test('is kept while the room\u2019s ball is only behind, still coming', () => {
    const r = taken()
    r.send(state({ ball: ball({ u: 5, v: 0, du: -8 }) }))
    expect(r.run(1000 / 60).owner).toBe(1)
  })
})

describe('a kick of mine the room has not answered', () => {
  // I strike it toward the near touchline, along +v.
  const struck = (more = { owner: 1 }) => {
    const r = seated({ ...more, ball: ball({ u: -5.4, v: 3 }) }, [-6, 3])
    expect(r.host.act({ kind: 'pass', yaw: yawFromFace(0, 0, 1), power: 0 })).toBe(true)
    expect(r.run(50).ball.v).toBeGreaterThan(3.3)
    return r
  }
  const follows = (r, room) => {
    const view = r.run(400)
    expect(apart(view.ball, room)).toBeLessThan(3)
  }

  test('is given up when another has struck it away', () => {
    const r = struck()
    const theirs = ball({ u: 4, v: -6, du: 6, dv: -4 })
    r.send(state({ epoch: 2, ball: theirs, events: [shot] }))
    const view = r.run(1000 / 60)
    expect(view.ball.v).toBeLessThan(3)
  })

  test('is given up when another is carrying it elsewhere', () => {
    const r = struck()
    const room = ball({ u: 6, v: -6 })
    r.send(state({ owner: 5, ball: room }))
    follows(r, room)
  })

  test('is given up the moment play has stopped', () => {
    const r = struck()
    const room = ball({ u: 18.4, v: 0 })
    r.send(state({ phase: 'goal', until: 9999, ball: room }))
    follows(r, room)
  })

  test('stands while the room\u2019s older ball is still on its way to me', () => {
    const r = struck({ owner: -1 })
    r.send(state({ ball: ball({ u: -0.4, v: 3, du: -12 }) }))
    const view = r.run(100)
    expect(view.ball.v).toBeGreaterThan(4)
  })

  test('stands while the room still has it at my feet', () => {
    const r = struck()
    r.send(state({ owner: 1, ball: ball({ u: -5.4, v: 3 }) }))
    expect(r.run(100).ball.v).toBeGreaterThan(4)
  })
})

describe('a restart', () => {
  test('moves the ball to its spot only when the screen calls it', () => {
    const r = seated({ ball: ball({ u: 17, v: 3 }) }, [-6, 3])
    r.run(300)
    const restart = {
      kind: 'goalkick', team: 1, u: 9, v: -4, taker: 3, readyAt: 1, latest: 3, deadline: 9999,
    }
    r.send(state({ phase: 'restart', restart, ball: ball({ u: 9, v: -4 }) }))
    const early = r.run(1000 / 60)
    expect(early.phase).toBe('live')
    expect(early.ball.u).toBeCloseTo(17, 1)
    const late = r.run(300)
    expect(late.phase).toBe('restart')
    expect(late.ball.u).toBeCloseTo(9, 1)
  })
})
