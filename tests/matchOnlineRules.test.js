// What a room screen predicts for itself while a shootout kick is in the air:
// nothing, as only the keeper may touch it.
import { describe, expect, test } from 'vitest'
import { rig, state, still } from './matchOnlineRig.js'

const inFlight = (more = {}) => state({
  ball: { ...still, u: 0.6, v: 0 }, shootout: { taken: [[], []], kick: null }, ...more,
})

function standing(s) {
  const g = rig()
  g.send(s)
  g.stand(0, 0)
  g.run(300)
  g.stand(0, 0)
  g.send(s)
  return g
}

describe('a shootout kick in flight', () => {
  test('is not trapped by someone it passes', () => {
    expect(standing(inFlight()).run(100).owner).toBe(-1)
    // The same ball in open play is.
    expect(standing(inFlight({ shootout: null })).run(100).owner).toBe(1)
  })

  test('is not struck or tackled on this screen', () => {
    const g = standing(inFlight())
    const before = g.run(50).ball
    g.host.act({ kind: 'shot', yaw: 0, power: 1 })
    g.host.act({ kind: 'tackle', yaw: 0 })
    const after = g.run(100)
    expect(after.ball.u).toBeCloseTo(before.u, 1)
    expect(after.events.map((e) => e.kind)).toEqual([])
    expect(after.players[1].lunge).toBeFalsy()
  })
})
