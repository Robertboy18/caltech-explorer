// The solo host: src/match run on this screen, by real time, with the player's
// pose as the person's body.
//
// Hosts share one interface, which online.js will also offer:
//   kind                  'solo' or 'room'
//   view(now)             brings the match up to now; returns a ViewState
//   act({kind, yaw, power})  a press; yaw is the campus yaw it is aimed along.
//                         The host numbers and times it. true if accepted
//   join(team)            0 or 1; true if seated there
//   start()               leave the lobby (or take up a resumed match)
//   constrain(u, v)       where the person may stand during a restart: a taker
//                         only on the spot
//   leave()
// Solo only: pause(reason, on), paused, restart(), returnToPlace(), state().
import { KINDS, TICK } from '../match/config.js'
import { faceFromYaw, yawFromFace } from '../match/court.js'
import { assign, createMatch, freeSlot, slotOf, spotOf, vacate } from '../match/state.js'
import { start as kickOff } from '../match/referee.js'
import { keepOut, takerSpot } from '../match/restarts.js'
import { step } from '../match/sim.js'
import { act } from '../match/act.js'
import { toPitch, toWorld } from '../gameplay/soccer.js'
import { buildView } from './viewState.js'
import { clearMatch, saveMatch } from './save.js'

export const ME = 'you'
/** The most ticks one view() replays; time beyond that is dropped. */
export const CATCH_UP = 15
const saveEvery = 3000
// Faster than anyone runs is a jump to a new place, not a stride.
const jump = 15
// The reasons to stand still, the one worth telling first.
const reasons = ['menu', 'away', 'hidden']

/**
 * @typedef {object} Choice
 * @property {0|1} [pitch]  @property {2|3|5} [format]  @property {0|1|2} [level]
 * @property {number} [minutes]  per half, 1 to 10
 * @property {0|1} [team]  @property {boolean} [walls]
 */

function seated({ team = 0, ...options }, seed) {
  const s = createMatch({ ...options, seed, id: 'solo-' + (seed >>> 0) })
  return assign(s, freeSlot(s, team), ME)
}

const randomSeed = () => Math.floor(Math.random() * 2 ** 32)
const nextNumber = (s, slot) => Math.max(s.ack[slot] ?? 0, s.nak[slot] ?? 0)
// The screen shows a point between the last two ticks, so that motion is even
// at any refresh rate. A person is not held back, and nothing is smeared across
// a whistle or a change of possession.
function between(was, s, t) {
  if (was === s || was.epoch !== s.epoch) return s
  const mix = (a, b, keys) => ({ ...b, ...Object.fromEntries(keys.map((k) => [k, a[k] + (b[k] - a[k]) * t])) })
  return {
    ...s,
    ball: mix(was.ball, s.ball, ['u', 'v', 'h']),
    players: s.players.map((p, i) => (p.human === null ? mix(was.players[i], p, ['u', 'v']) : p)),
  }
}

const restartKey = ({ phase, restart: r }) =>
  phase === 'restart' && r ? `${r.kind}:${r.latest}:${r.taker}` : ''

/**
 * @param {object} options
 * @param {()=>({x:number, z:number, yaw:number}|null)} options.pose  the
 *   player, or null while they cannot play (they then stand still in the match)
 * @param {(at:{x:number, z:number, yaw:number})=>void} options.place  move the
 *   player: at the start, at kickoffs and to take a restart
 * @param {Choice} [options.choice]  for a new match
 * @param {object} [options.state]  a saved match to carry on with instead
 * @param {number} [options.seed]
 * @param {Storage} [options.storage]  sessionStorage
 * @param {Document} [options.doc]
 * @param {Window} [options.win]
 * @param {()=>number} [options.clock]  wall clock in ms, for the save
 */
export function soloHost({
  pose, place, choice = {}, state, seed = randomSeed(), storage,
  doc = globalThis.document, win = globalThis.window, clock = () => Date.now(),
}) {
  let s = state ?? seated(choice, seed)
  if (slotOf(s, ME) < 0) throw Error('No place in this match')
  // The state a tick before s, to draw between.
  let was = s
  // The last frame time, time not yet played, and where the person was.
  let last = null, owed = 0, at = null, savedAt = -Infinity, gone = false
  let numbered = nextNumber(s, slotOf(s, ME)), handled = restartKey(s)
  const pauses = new Set()
  const me = () => slotOf(s, ME)
  const paused = () => reasons.find((r) => pauses.has(r)) ?? null

  function save() {
    if (gone) return
    savedAt = clock()
    if (s.phase === 'lobby' || s.phase === 'fulltime') clearMatch(storage)
    else saveMatch(storage, s, savedAt)
  }

  function pause(reason, on) {
    if (on === pauses.has(reason)) return
    if (on) pauses.add(reason)
    else pauses.delete(reason)
    // Time spent standing still is never caught up.
    last = null
    owed = 0
    at = null
    was = s
  }

  // Coming back to the tab finds the menu up, not opponents already running.
  function hiding() {
    pause('hidden', doc.hidden)
    if (!doc.hidden) return
    if (s.phase !== 'fulltime') pause('menu', true)
    save()
  }
  doc?.addEventListener('visibilitychange', hiding)
  win?.addEventListener('pagehide', save)
  if (doc?.hidden) pause('hidden', true)

  /** The person's input from the player's pose, ms after the last one. */
  function sample(ms) {
    const where = pose()
    if (!where) {
      at = null
      return {}
    }
    const [u, v] = toPitch(s.pitch, where.x, where.z)
    let du = at?.du ?? 0, dv = at?.dv ?? 0
    if (at && ms > 0) {
      du = ((u - at.u) * 1000) / ms
      dv = ((v - at.v) * 1000) / ms
      if (Math.hypot(du, dv) > jump) du = dv = 0
    }
    at = { u, v, du, dv }
    const [fu, fv] = faceFromYaw(s.pitch, where.yaw)
    return { bodies: { [me()]: { u, v, du, dv, fu, fv } } }
  }

  function stand({ u, v, fu, fv }) {
    const [x, z] = toWorld(s.pitch, u, v)
    place({ x, z, yaw: yawFromFace(s.pitch, fu, fv) })
    at = { u, v, du: 0, dv: 0 }
  }

  // The sim moves a person only at a kickoff or to take a restart. The player
  // has to be moved with them, or the next body undoes it.
  function relocate() {
    const key = restartKey(s)
    if (key === handled) return false
    handled = key
    const mine = key && s.restart.taker === me()
    if (!key || (!mine && s.restart.kind !== 'kickoff') || !pose()) return false
    stand(mine ? takerSpot(s) : s.players[me()])
    return true
  }

  function play(now) {
    const ms = last === null ? 0 : Math.max(0, now - last)
    last = now
    owed += ms
    let due = Math.floor(owed / TICK + 1e-6)
    if (due > CATCH_UP) {
      due = CATCH_UP
      owed = 0
    } else owed -= due * TICK
    const before = s.phase
    let input = sample(ms)
    for (let i = 0; i < due; i++) {
      was = s
      s = step(s, input)
      if (relocate()) input = sample(0)
    }
    // Full time forgets the save at once, and once is enough.
    const over = s.phase === 'fulltime'
    if (over ? before !== s.phase : clock() - savedAt >= saveEvery) save()
  }

  function view() {
    if (pauses.size || gone) return buildView(s, { me: me(), paused: paused() })
    const shown = buildView(between(was, s, Math.min(1, Math.max(0, owed / TICK))), { me: me(), paused: null })
    // My body is drawn where I am now, so my ring and marker must be too.
    const where = pose()
    if (!where) return shown
    const [u, v] = toPitch(s.pitch, where.x, where.z)
    return { ...shown, players: shown.players.map((p) => (p.me ? { ...p, u, v } : p)) }
  }

  function start() {
    if (s.phase === 'lobby') {
      s = kickOff(s)
      stand(spotOf(s, me()))
      return true
    }
    // A resumed match: put the player back where they were in it.
    if (last !== null) return false
    stand(s.players[me()])
    return true
  }

  return {
    kind: 'solo',
    view(now) {
      if (!pauses.size && !gone) play(now)
      return view()
    },
    act({ kind, yaw, power = 0 } = {}) {
      if (pauses.size || gone || !KINDS.includes(kind) || !Number.isFinite(yaw)) return false
      const [fu, fv] = faceFromYaw(s.pitch, yaw)
      const charged = Math.max(0, Math.min(1, Number(power) || 0))
      numbered += 1
      const result = act(s, me(), { kind, fu, fv, power: charged, n: numbered, at: s.tick })
      s = result.state
      return result.ok
    },
    join(team) {
      if (s.phase !== 'lobby' || (team !== 0 && team !== 1)) return false
      const open = vacate(s, me())
      s = assign(open, freeSlot(open, team), ME)
      return true
    },
    start,
    restart() {
      const { pitch, format, level, opts } = s
      const { minutes, offside, decider, walls, halves } = opts
      const team = s.players[me()].team
      s = seated({ pitch, format, level, minutes, offside, decider, walls, halves, team }, randomSeed())
      pauses.clear()
      last = at = null
      owed = numbered = 0
      handled = ''
      start()
      save()
    },
    /** Put the player back where the match has them, after being away. */
    returnToPlace: () => stand(s.players[me()]),
    constrain(u, v) {
      if (s.phase === 'restart' && s.restart?.taker === me()) {
        const spot = takerSpot(s)
        return [spot.u, spot.v]
      }
      return keepOut(s, me(), u, v)
    },
    pause,
    get paused() {
      return paused()
    },
    state: () => s,
    leave() {
      gone = true
      doc?.removeEventListener('visibilitychange', hiding)
      win?.removeEventListener('pagehide', save)
      clearMatch(storage)
    },
  }
}
