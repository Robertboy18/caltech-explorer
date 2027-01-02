// A shared match over a slow and uneven network: the server core and two
// screens running online.js, both people moving and contesting the ball.
import { afterAll, describe, expect, test } from 'vitest'
import { network } from './matchNetRig.js'
import { court } from '../src/match/court.js'

const played = 180_000
const field = court(0, 3)
const inPlay = (b) => Math.abs(b.u) <= field.halfLength && Math.abs(b.v) <= field.halfWidth
const apart = (a, b) => Math.hypot(a.u - b.u, a.v - b.v)
const ballOf = (b) => ({ u: b.u, v: b.v })
const percentile = (sorted, share) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))]

/**
 * How far a shown ball was from anything the room's ball did around then:
 * what had arrived, and what my own press is about to do there.
 */
function offTruth(net, { t, ball }, delay) {
  let least = Infinity
  for (const h of net.history)
    if (h.t >= t - delay - 500 && h.t <= t + delay + 300) least = Math.min(least, apart(ball, h.match.ball))
  return least
}

/**
 * Follow one screen's kicks from the press: whether the room accepts each, and
 * the way the ball is drawn until anything else happens to it. An accepted one
 * must never travel back along its own way.
 */
function kickWatch(c) {
  let seen = 0, pressed = null, told = 0, kicks = []

  function follow(kick, t) {
    const frame = c.latest
    // Each answer arrives in a frame of its own, so only its own number counts.
    if (!kick.acked && frame.nak[kick.slot] === kick.n) return { ...kick, refused: true, moving: false }
    const acked = kick.acked || frame.ack[kick.slot] === kick.n
    const epoch = kick.epoch ?? (acked ? frame.epoch : null)
    const other = acked && (frame.epoch !== epoch || frame.owner >= 0)
    // Past a line it is the net's or the whistle's, not the kick's any more.
    const moving = kick.moving && !other && frame.phase === 'live' && t - kick.t < 900 &&
      inPlay(kick.path.at(-1))
    const path = moving ? [...kick.path, ballOf(c.view.ball)] : kick.path
    return { ...kick, acked, epoch, moving, path }
  }

  return {
    get all() {
      return kicks
    },
    get done() {
      return kicks.filter((k) => k.acked && !k.refused && k.path.length > 12)
    },
    frame(t) {
      const newest = c.view.events.at(-1)?.n ?? 0
      const kick = pressed
      pressed = null
      if (c.kicks.length > seen) {
        seen = c.kicks.length
        pressed = c.kicks.at(-1)
        told = newest
      }
      // Only those struck at once: a waiting press does not move the ball.
      const struck = kick && kick.kind !== 'tackle' && c.view.events.some((e) =>
        e.n > told && e.slot === kick.slot && e.kind === kick.kind)
      if (struck)
        kicks = [...kicks.map((k) => ({ ...k, moving: false })),
          { ...kick, path: [ballOf(c.view.ball)], acked: false, epoch: null, moving: true }]
      kicks = kicks.map((k) => (k.refused ? k : follow(k, t)))
    },
  }
}

// What can turn a struck ball round.
const turns = [
  'block', 'save', 'catch', 'trap', 'steal', 'tackle', 'post', 'goal', 'kickoff', 'shot', 'pass', 'lob', 'throw',
  // The referee moves the ball too.
  'freekick', 'penalty', 'throwin', 'corner', 'goalkick', 'drop',
]

/**
 * Whether the room's ball met something while this kick was being watched, or
 * just before the press, too late for that screen to have heard of it. That
 * includes coming to the kicker's own foot before the room had the press.
 */
function deflected(net, kick, latency) {
  const unseen = kick.t - latency
  const then = net.history.findLast((h) => h.t <= unseen)
  const before = then?.match.events.at(-1)?.n ?? 0
  return net.history.some((h) => h.t > unseen && h.t < kick.t + 1200 &&
    h.match.events.some((e) =>
      e.n > before && turns.includes(e.kind) && (e.slot !== kick.slot || e.kind === 'trap')))
}

/**
 * The most a path ran backwards along the way it set out. A step more across
 * than back is a correction of line, not a turning back.
 */
function reversal(path) {
  const [from, early] = [path[0], path[6]]
  const du = early.u - from.u, dv = early.v - from.v, length = Math.hypot(du, dv)
  if (length < 0.3) return 0
  let worst = 0
  for (let i = 1; i < path.length; i++) {
    const su = path[i].u - path[i - 1].u, sv = path[i].v - path[i - 1].v
    const back = -(su * du + sv * dv) / length
    if (back > Math.hypot(su, sv) / 2) worst = Math.max(worst, back)
  }
  return worst
}

function measure(latency, open) {
  const net = network({ latency, seed: latency, open })
  const delay = latency * 1.4
  const shown = [], stoppages = []
  const watches = net.clients.map(kickWatch)
  let stoppedSince = null
  net.wait(played, () => {
    const match = net.s.match
    if (!match) return
    stoppedSince = match.phase === 'restart' || match.phase === 'goal' ? stoppedSince ?? net.t : null
    net.clients.forEach((c, i) => {
      if (!c.view || c.view.phase === 'lobby') return
      watches[i].frame(net.t)
      if (c.view.phase === 'live') shown.push({ t: net.t, ball: ballOf(c.view.ball) })
      // Long enough after the whistle for all of it to have arrived, and not
      // while their own restart kick is on its way to the room.
      if (net.t - c.pressedAt > delay * 2 + 300 &&
        match.phase === 'restart' && c.latest.phase === 'restart' && c.view.phase === 'restart' &&
        stoppedSince !== null && net.t - stoppedSince > delay * 2 + 900) {
        // CPUs are drawn a link and 150 ms behind.
        const cpus = match.players.map((p, slot) => (p.human === null
          ? Math.min(...net.history.filter((h) => h.t > net.t - delay - 500)
            .map((h) => apart(c.view.players[slot], h.match.players[slot])))
          : 0))
        stoppages.push({
          ball: apart(c.view.ball, match.ball), cpu: Math.max(...cpus),
          score: c.view.score.join() === match.score.join(),
        })
      }
    })
  })
  const errors = shown.map((s) => offTruth(net, s, delay)).sort((a, b) => a - b)
  const accepted = watches.flatMap((w) => w.done)
  return { net, errors, stoppages, accepted, kicks: accepted.filter((k) => !deflected(net, k, latency)) }
}

// Accepted kicks whose way was followed, over every run.
let checked = 0
afterAll(() => expect(checked).toBeGreaterThan(30))

describe.each([
  [50, 'full'], [150, 'full'], [250, 'full'],
  [50, 'open'], [150, 'open'], [250, 'open'],
])('over %i ms each way, %s pitch', (latency, pitch) => {
  let found
  const result = () => (found ??= measure(latency, pitch === 'open'))

  test('both people are seated and contest the ball', () => {
    const { net, accepted } = result()
    expect(net.clients.map((c) => c.view.me >= 0)).toEqual([true, true])
    const teams = net.clients.map((c) => c.view.players[c.view.me].team)
    expect(new Set(teams).size).toBe(2)
    for (const c of net.clients) expect(c.kicks.length).toBeGreaterThan(10)
    expect(accepted.length).toBeGreaterThan(5)
  }, 120_000)

  test('a kick the room accepts never visibly turns back', () => {
    const { kicks } = result()
    // A slow link can leave a run with no kick that nothing else touched: the
    // sample is judged over every run, above.
    checked += kicks.length
    expect(Math.max(0, ...kicks.map((k) => reversal(k.path)))).toBeLessThan(0.06)
  }, 120_000)

  // Two people pressing at once cannot both be right until the room answers,
  // so the tail grows with the latency; most of the time the ball is true.
  test('the ball shown stays near what the room\u2019s ball did', () => {
    const { errors } = result()
    expect(errors.length).toBeGreaterThan(300)
    expect(percentile(errors, 0.5)).toBeLessThan(0.6)
    expect(percentile(errors, 0.9)).toBeLessThan(1 + latency / 100)
    expect(percentile(errors, 0.99)).toBeLessThan(4 + latency / 25)
  }, 120_000)

  test('after a stoppage both screens agree with the room', () => {
    const { stoppages } = result()
    expect(stoppages.length).toBeGreaterThan(0)
    expect(Math.max(...stoppages.map((s) => s.ball))).toBeLessThan(0.15)
    expect(Math.max(...stoppages.map((s) => s.cpu))).toBeLessThan(0.8)
    expect(stoppages.every((s) => s.score)).toBe(true)
  }, 120_000)
})
