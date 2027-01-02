// What travels between a room and its screens: match frames going out, and a
// player's act coming in. Distances and speeds are rounded to the centimetre.
import { KINDS, PHASES } from './config.js'
import { faceFromYaw } from './court.js'

/** What a player in a frame is doing: bits of its flags. */
export const FLAGS = Object.freeze({
  stunned: 1, off: 2, tackle: 4, slide: 8, dive: 16, calling: 32, holding: 64, booked: 128, reserved: 256,
})

const eventsSent = 6
const sides = [2, 3, 5]
const ballKeys = ['u', 'v', 'h', 'du', 'dv', 'dh']
const poseKeys = ['u', 'v', 'du', 'dv', 'fu', 'fv']
// The widest yaw a client may send.
const widestYaw = 7

// Adding zero turns -0, which JSON cannot carry, into 0.
const cm = (x) => (Number.isFinite(x) ? Math.round(x * 100) / 100 + 0 : 0)
const spot = (o) => ({ ...o, u: cm(o.u), v: cm(o.v) })

/** The FLAGS bits of one player of a match state. */
export function flagsOf(s, p) {
  const running = (until) => s.tick < until
  const lunging = p.lunge && running(p.lunge.until) ? p.lunge.kind : null
  const on = {
    stunned: running(p.stun), off: running(p.offUntil),
    tackle: lunging === 'tackle', slide: lunging === 'slide',
    dive: Boolean(p.dive) && running(p.dive.until), calling: running(p.callUntil),
    holding: s.hands && s.owner === p.slot, booked: p.yellow > 0,
    reserved: Boolean(p.reserved) && running(p.reserved.until),
  }
  return Object.entries(FLAGS).reduce((bits, [name, bit]) => (on[name] ? bits | bit : bits), 0)
}

/**
 * The room's message for one match.
 * @param {import('./state.js').MatchState} s  not changed
 * @param {number} n  the frame's number
 */
export function packFrame(s, n) {
  const bins = s.players.filter((p) => p.bin > 0).map((p) => [p.slot, p.bin])
  return {
    type: 'match', id: s.id, n, tick: s.tick, phase: s.phase, until: s.until, period: s.period,
    played: s.played, added: s.added, score: [...s.score],
    ball: ballKeys.map((k) => cm(s.ball[k])), owner: s.owner, epoch: s.epoch,
    players: s.players.map((p) => [...poseKeys.map((k) => cm(p[k])), flagsOf(s, p), p.human]),
    restart: s.restart && spot(s.restart),
    events: s.events.slice(-eventsSent).map((e) => ({ ...spot(e), power: cm(e.power) })),
    ack: { ...s.ack }, nak: { ...s.nak },
    // Only once there is one, and screens that do not know it pass it over.
    ...(s.shootout && { shootout: { taken: s.shootout.taken.map((kicks) => [...kicks]) } }),
    // The play each sent off player has still to sit out.
    ...(bins.length && { bins }),
  }
}

const whole = (x) => Number.isInteger(x) && x >= 0
const isRecord = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)

const isTally = (x) => isRecord(x) && Array.isArray(x.taken) && x.taken.length === 2 &&
  x.taken.every((kicks) => Array.isArray(kicks) && kicks.every((k) => typeof k === 'boolean'))

// Slot to ticks of sin bin, ignoring anything that is not a pair of them.
const binsFrom = (bins) => new Map((Array.isArray(bins) ? bins : [])
  .filter((b) => Array.isArray(b) && whole(b[0]) && whole(b[1]) && b[1] > 0))

const isPlayer = (row) => Array.isArray(row) && row.length === poseKeys.length + 2 &&
  row.slice(0, poseKeys.length + 1).every(Number.isFinite) &&
  (row.at(-1) === null || typeof row.at(-1) === 'string')

const isFrame = (m) => isRecord(m) && m.type === 'match' && typeof m.id === 'string' &&
  [m.n, m.tick, m.until, m.period, m.played, m.added, m.epoch].every(whole) &&
  PHASES.includes(m.phase) && Number.isInteger(m.owner) &&
  Array.isArray(m.score) && m.score.length === 2 && m.score.every(whole) &&
  Array.isArray(m.ball) && m.ball.length === ballKeys.length && m.ball.every(Number.isFinite) &&
  Array.isArray(m.players) && sides.includes(m.players.length / 2) && m.players.every(isPlayer) &&
  (m.restart === null || isRecord(m.restart)) &&
  Array.isArray(m.events) && m.events.every(isRecord) && isRecord(m.ack) && isRecord(m.nak)

function playerFrom(row, slot, side, bin) {
  const pose = Object.fromEntries(poseKeys.map((k, i) => [k, row[i]]))
  return {
    ...(bin && { bin }),
    slot, team: slot < side ? 0 : 1, role: slot % side ? 'field' : 'keeper',
    ...pose, flags: row[poseKeys.length], human: row[poseKeys.length + 1],
  }
}

/**
 * A screen's picture of a frame, else null if it is not one. Sides and whether
 * the ball is in a keeper's hands are worked out rather than sent.
 * @returns {null|object} id, n, tick, phase, until, period, played, added,
 *   sides, score, ball, owner, hands, epoch, players, restart, events, ack, nak,
 *   and shootout {taken} once the kicks have begun. A player in the sin bin has
 *   bin, the ticks of play still to sit out
 */
export function unpackFrame(msg) {
  if (!isFrame(msg)) return null
  const { id, n, tick, phase, until, period, played, added, score, owner, epoch, restart, events, ack, nak } = msg
  const side = msg.players.length / 2
  const bins = binsFrom(msg.bins)
  const players = msg.players.map((row, slot) => playerFrom(row, slot, side, bins.get(slot)))
  return {
    id, n, tick, phase, until, period, played, added, score: [...score], owner, epoch,
    // The ends swap at every new period.
    sides: period % 2 ? [1, -1] : [-1, 1],
    ball: Object.fromEntries(ballKeys.map((k, i) => [k, msg.ball[i]])),
    hands: Boolean(players[owner]?.flags & FLAGS.holding),
    players, restart, events, ack, nak,
    ...(isTally(msg.shootout) && { shootout: { taken: msg.shootout.taken.map((kicks) => [...kicks]) } }),
  }
}

/** Whether a message is an act the room may hand to act(). */
export function validAct(m) {
  return isRecord(m) && m.type === 'match' && m.action === 'act' && KINDS.includes(m.kind) &&
    Number.isSafeInteger(m.n) && m.n > 0 && Number.isFinite(m.at) && m.at >= 0 &&
    Number.isFinite(m.yaw) && Math.abs(m.yaw) <= widestYaw &&
    Number.isFinite(m.power) && m.power >= 0 && m.power <= 1
}

/** The Action of a message that validAct passed. */
export function actionOf(pitch, { kind, n, at, yaw, power }) {
  const [fu, fv] = faceFromYaw(pitch, yaw)
  return { kind, fu, fv, power, n, at }
}
