// shared.js on a fake room, player and #hud element.
import { sharedMatch } from '../src/matchPlay/shared.js'
import { court } from '../src/match/court.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { button, byId, click, fakeRoot } from './matchDomRig.js'

export const field = court(0, 3)
export const record = (more = {}) => ({
  v: 1, id: 'm1', phase: 'playing', pitch: 0, format: 3, level: 0,
  opts: { minutes: 3, offside: false, decider: false, walls: false, halves: 2 },
  score: [0, 0], period: 1, roster: [{ slot: 1, team: 0, id: '3' }], result: null, organiser: '3',
  startsAt: 20_000, ...more,
})
const roster = [{ id: 3, slot: 0 }, { id: 7, slot: 1, alias: 'Ada' }]
export const sat = (id, slot = 4, team = 1) => ({ slot, team, id })

export function rig({ football = 1 } = {}) {
  const root = fakeRoot()
  const world = { now: 1000, sent: [], placed: [], canPlay: true, solo: false, left: 0, unlocked: 0 }
  const p = { x: 0, z: 0, yaw: 0 }
  const social = {
    football, send: (m) => (world.sent.push(m), true), now: () => world.now, drawn: () => undefined,
  }
  // main.js hands over no room while the link is down.
  world.linked = true
  const shared = sharedMatch({
    room: () => (world.linked ? social : undefined),
    root,
    p,
    pose: () => (world.canPlay ? { ...p } : null),
    canPlay: () => world.canPlay,
    place: (at) => {
      world.placed.push(at)
      Object.assign(p, at)
    },
    soloActive: () => world.solo,
    leaveSolo: () => (world.solo = false, world.left++),
    unlock: () => world.unlocked++,
  })
  const stand = (u, v) => {
    const [x, z] = toWorld(0, u, v)
    Object.assign(p, { x, z })
  }
  const sync = (rec, me = 7) => shared.sync({ football: rec }, me, roster)
  const run = (seconds) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) {
      world.now += 1000 / 60
      shared.tick(1 / 60)
    }
  }
  const card = () => byId(root, 'matchInvite')
  const text = () => card()?.textContent ?? ''
  const press = (label) => click(button(root, label))
  const actions = () => world.sent.map((m) => m.action)
  stand(0, field.halfWidth + 60)
  return { shared, world, p, root, social, stand, sync, run, card, text, press, actions }
}
