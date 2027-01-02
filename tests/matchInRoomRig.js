// matchPlay in a room, on the wiring rig with a fake room behind it.
import { packFrame } from '../src/match/wire.js'
import { summary } from '../src/match/state.js'
import { fakeRoot } from './matchDomRig.js'
import { game } from './matchPlayWiringRig.js'

export function inRoom() {
  const root = fakeRoot()
  const sent = []
  let now = 1000, jumps = 0, n = 0
  const social = {
    football: 1, playerId: 7, send: (m) => (sent.push(m), true), now: () => now,
    drawn: () => undefined, jump: () => jumps++,
  }
  // main.js hands the match no room while the link is down.
  let linked = true
  const g = game({ room: () => (linked ? social : undefined), parts: { root } })
  const record = (s) => ({ ...summary(s), organiser: '7', startsAt: 0 })
  /** The room sends its world and a frame, and a few screen frames pass. */
  const room = (s) => {
    linked = true
    now += 100
    g.match.sync({ football: s && record(s) }, 7, [{ id: 7, slot: 0 }])
    if (s) g.match.frame(packFrame({ ...s, tick: Math.floor(now * 0.06) }, ++n))
    for (let i = 0; i < 14; i++) {
      now += 16
      g.frame()
    }
  }
  return { ...g, root, sent, room, drop: () => (linked = false), jumps: () => jumps }
}
