// The match state and who is in it. THE DATA CONTRACT FOR ALL OF src/match.
//
// Rules for every module
// - State is plain JSON. No classes, functions, Maps, undefined or Infinity.
// - Exported functions never change an argument. A step takes a state and
//   returns one: the same object if nothing changed, else a shallow copy with
//   only the changed parts replaced (see edit.js).
// - Court coordinates: u toward the goals, v across, h up (the ball's centre),
//   metres from the centre spot. du, dv, dh are m/s. fu, fv is a unit facing.
// - Times are absolute ticks of state.tick. A timer named cool, stun, until and
//   so on is running while tick < value; 0 means not set. Durations: TIMES.
// - sides[team] is the sign of u of the goal that team ATTACKS; its own goal is
//   at -sides[team]. They swap at half time.
// - Slots: team 0 is 0..side-1, team 1 is side..2*side-1. The first of each is
//   the keeper. players[i].slot === i.
// - A player is CPU controlled when human === null, reserved or not.
//
// Order of one tick (sim.js), and who does what
//   1. tick + 1; before = state.ball
//   2. human bodies are copied from the input onto their players
//   3. cpu(s)            cpu.js: CPU decisions and movement, calls keeper(s, slot)
//      contacts(s)       fouls.js: a tackle reaching the ball or a body
//   4. possession(s)     control.js: trap, steal, tackle, body block, missed slides
//   5. fireBuffered(s)   kicks.js: presses waiting for the ball
//   6. ball: if owner >= 0 and not hands, ball = ownedBall(ball,
//      players[owner], DT, court) (control.js); a held ball is placed by
//      keeper.js; a loose one goes through stepBall (ball.js, walls =
//      opts.walls) while live or in a goal, emitting 'bounce' and 'post'
//   7. runRestart(s)     restarts.js: ready, auto-take, keep-out, reassign
//   8. referee(s, before)  referee.js: rulings, phases, clock
// Every field added after version 1 shipped may be missing from a saved state,
// and is read as empty.
// court is court(s.pitch, s.format). A touch made by act() between ticks
// carries the tick before the step that rules on it.

import { LEVELS, TIMES, V } from './config.js'
import { court } from './court.js'
import { inherit } from './cards.js'
import { ballRadius } from '../gameplay/soccer.js'

/**
 * @typedef {object} Body  what a host knows of a human this tick
 * @property {number} u  @property {number} v
 * @property {number} du  @property {number} dv
 * @property {number} fu  @property {number} fv
 */

/**
 * @typedef {object} Input  one tick of input. A human slot with no body stands
 *   still where it was. Bodies for CPU slots are ignored.
 * @property {Object<number, Body>} [bodies]  keyed by slot
 */

/**
 * @typedef {object} Action  one request from a player, see act.js
 * @property {'shot'|'pass'|'lob'|'tackle'|'slide'|'call'} kind  KINDS. In a
 *   throw-in shot and pass both throw.
 * @property {number} fu  aim: movement direction on release, else facing
 * @property {number} fv
 * @property {number} power  0..1, how long the kick was charged
 * @property {number} n  positive, rising per player; echoed in ack or nak
 * @property {number} at  the tick the player saw when pressing
 */

/**
 * @typedef {object} Frame  one entry of the lag history a host keeps for
 *   act(), at most TIMES.history of them, newest last
 * @property {number} tick  @property {number} epoch  @property {number} owner
 * @property {Ball} ball
 * @property {[number, number][]} [players]  where each slot was, [u, v]
 */

/** @typedef {{u:number, v:number, h:number, du:number, dv:number, dh:number}} Ball */

/**
 * @typedef {object} Player
 * @property {number} slot
 * @property {0|1} team
 * @property {'keeper'|'field'} role
 * @property {string|null} human  id of the person playing it
 * @property {{id:string, until:number}|null} reserved  held for a dropped person
 * @property {number} u  @property {number} v
 * @property {number} du  @property {number} dv
 * @property {number} fu  @property {number} fv
 * @property {number} cool  no kick before this tick
 * @property {number} tackleCool  no tackle before this tick
 * @property {number} stun  stunned until
 * @property {number} noClaim  cannot gain the ball until (after losing it)
 * @property {number} noKick  cannot strike it until (after being robbed)
 * @property {null|{kind:'tackle'|'slide', start:number, until:number,
 *   fu:number, fv:number, hit:boolean, sprint?:boolean, clean?:boolean,
 *   shift?:Object<number, [number, number]>}} lunge
 *   a tackle in progress: sprint, begun at a sprint; clean, ball reached first;
 *   shift, how far opponents had moved on from where the tackler saw them
 * @property {null|{start:number, until:number, u:number, v:number,
 *   h:number}} dive  keeper diving for the point u, v, h
 * @property {null|{action:Action, until:number}} buffered  a kick pressed early
 * @property {number} callUntil  calling for the ball until
 * @property {number} yellow  cards so far
 * @property {number} offUntil  in the sin bin, out of play, until
 * @property {number} [bin]  ticks of play still to sit out (cards.js)
 * @property {string|null} [binOf]  the person whose sin bin that is
 * @property {object|null} think  plain data owned by cpu.js and keeper.js
 */

/**
 * @typedef {object} Restart
 * @property {'kickoff'|'throwin'|'corner'|'goalkick'|'freekick'|'penalty'|'drop'} kind
 * @property {0|1} team  who takes it
 * @property {number} u  where the ball is put
 * @property {number} v
 * @property {number} taker  slot, -1 before one is chosen
 * @property {number} readyAt  the taker may kick from this tick
 * @property {number} deadline  taken automatically at this tick
 * @property {boolean} person  whether the taker timed was a person
 * @property {number} latest  no change of taker puts the deadline past this
 * @property {boolean} indirect
 * @property {number} [fouled]  a penalty: the slot fouled
 * @property {boolean} [shootout]  a shootout kick
 */

/**
 * @typedef {object} MatchEvent
 * @property {number} n  rises by one for every event
 * @property {string} kind  one of EVENTS
 * @property {number} slot  -1 for none
 * @property {number} team  -1 for none
 * @property {number} u  @property {number} v
 * @property {number} power  kicks: 0..1; bounce, post: speed in m/s;
 *   card: 1 yellow, 2 red; else 0
 *   foul: slot the offender, u v the contact. advantage: slot the one fouled.
 *   offside: slot the offender and u the line, to be drawn for TIMES.offsideLine.
 *   goal and whistle also end a shootout kick, scored or missed
 */

/**
 * @typedef {object} MatchState
 * @property {number} v  config V
 * @property {string} id
 * @property {number} tick
 * @property {number} seed  see draw() in edit.js
 * @property {0|1} pitch
 * @property {2|3|5|'full'} format
 * @property {0|1|2} level  index into LEVELS
 * @property {{minutes:number, offside:boolean, decider:boolean,
 *   walls:boolean, halves:1|2, levels?:[number, number]}} opts  minutes is per
 *   half; levels sets each team's CPU level instead of level
 * @property {'lobby'|'countdown'|'restart'|'live'|'goal'|'halftime'|
 *   'shootout'|'fulltime'} phase
 * @property {number} until  end of a timed phase, else 0
 * @property {number} period  1 and 2; 3 and 4 are extra time (2 and 3 after a
 *   single half)
 * @property {number} played  ticks of this period played
 * @property {number} added  ticks of added time owed this period
 * @property {[number, number]} sides
 * @property {[number, number]} score  by team
 * @property {{team:0|1, slot:number, own:boolean, minute:number}[]} goals
 *   team is who it counts for; slot put it in, the other side's if own
 * @property {Ball} ball  also kept up to date while owned
 * @property {number} owner  slot with possession, -1 for loose
 * @property {number} ownedAt  tick possession was gained
 * @property {boolean} hands  the owner is a keeper holding it
 * @property {{slot:number, since:number}|null} contest  an opponent at the ball
 * @property {{slot:number, since:number}|null} rush  a person carrying it
 *   faster than anyone can run, since when
 * @property {number} epoch  rises on every possession change, restart and whistle
 * @property {{slot:number, team:0|1, kind:string, tick:number}[]} touches
 *   last three, newest last; kind is one of TOUCHES
 * @property {Restart|null} restart  set while phase is 'restart'
 * @property {{kind:string, team:0|1, slot:number, indirect:boolean}|null} taken
 *   the restart just struck, until someone else touches the ball
 * @property {number[]} offside  slots flagged at the last team touch
 * @property {number|null} [offsideAt]  u of the line it was judged by
 * @property {{slot:number, u:number, v:number, at:number}|null} [offence]  an
 *   offside offence waiting for the referee, within a tick
 * @property {{offender:number, fouled:number, team:0|1, u:number,
 *   v:number}|null} [foul]  a foul waiting for the referee, within a tick
 * @property {{slot:number, card:'yellow'|'red', by?:string}[]} [pending]  cards
 *   waiting for a stoppage, by being the person who fouled
 * @property {Object<string, number>} [cards]  each carded person's yellows
 * @property {null|{team:0|1, u:number, v:number, offender:number,
 *   fouled:number, since:number, until:number}} advantage  team was fouled
 * @property {null|{taken:[boolean[], boolean[]], kick:null|{team:0|1,
 *   slot:number, tick:number}}} [shootout]  see shootout.js
 * @property {Player[]} players
 * @property {MatchEvent[]} events  last twelve, newest last
 * @property {Object<number, number>} ack  slot to the last action n accepted
 * @property {Object<number, number>} nak  slot to the last action n refused
 */

// Outfield places at a kickoff: how far into their own half, and how far
// across, as fractions of the half length and half width.
const places = {
  1: [[0.4, 0]],
  2: [[0.35, -0.45], [0.35, 0.45]],
  4: [[0.6, -0.3], [0.6, 0.3], [0.3, -0.6], [0.3, 0.6]],
}
// How far in front of the goal line a keeper stands.
const keeperOut = 1

/** Where one team lines up when it attacks toward dir, keeper first. */
export function formation(field, dir) {
  // Adding zero turns -0 into 0.
  const stand = (u, v) => ({ u: -dir * u + 0, v: dir * v + 0, fu: dir, fv: 0 })
  return [
    stand(field.halfLength - keeperOut, 0),
    ...places[field.side - 1].map(([u, v]) => stand(u * field.halfLength, v * field.halfWidth)),
  ]
}

/** The lining-up place of a slot: {u, v, fu, fv}. */
export function spotOf(s, slot) {
  const field = court(s.pitch, s.format)
  return formation(field, s.sides[s.players[slot].team])[slot % field.side]
}

const newPlayer = (field, slot, sides) => {
  const team = slot < field.side ? 0 : 1
  return {
    slot, team, role: slot % field.side ? 'field' : 'keeper', human: null, reserved: null,
    ...formation(field, sides[team])[slot % field.side], du: 0, dv: 0,
    cool: 0, tackleCool: 0, stun: 0, noClaim: 0, noKick: 0, lunge: null, dive: null,
    buffered: null, callUntil: 0, yellow: 0, offUntil: 0, bin: 0, think: null,
  }
}

function check({ level, minutes, halves, seed, tick }) {
  if (!LEVELS[level]) throw Error('Unknown level: ' + level)
  if (halves !== 1 && halves !== 2) throw Error('Halves must be 1 or 2')
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10) throw Error('Minutes must be 1 to 10')
  if (!Number.isInteger(seed)) throw Error('Seed must be an integer')
  if (!Number.isInteger(tick) || tick < 0) throw Error('Tick must be a whole number')
}

/** A new match in the lobby. Offside defaults on from 5 a side. */
export function createMatch({
  id = 'solo', seed = 1, tick = 0, pitch = 0, format = 3, level = 0, minutes = 3,
  offside, decider = false, walls = false, halves = 2,
} = {}) {
  const field = court(pitch, format)
  check({ level, minutes, halves, seed, tick })
  const sides = [1, -1]
  return {
    v: V, id, tick, seed: seed >>> 0, pitch, format, level,
    opts: {
      minutes, offside: field.side >= 3 && Boolean(offside ?? field.side >= 5),
      decider: Boolean(decider), walls: Boolean(walls), halves,
    },
    phase: 'lobby', until: 0, period: 1, played: 0, added: 0, sides, score: [0, 0], goals: [],
    ball: { u: 0, v: 0, h: ballRadius, du: 0, dv: 0, dh: 0 },
    owner: -1, ownedAt: 0, hands: false, contest: null, rush: null, epoch: 0, touches: [],
    restart: null, taken: null, offside: [], offsideAt: null, offence: null, foul: null, pending: [],
    advantage: null, shootout: null,
    players: Array.from({ length: field.side * 2 }, (_, slot) => newPlayer(field, slot, sides)),
    events: [], ack: {}, nak: {},
  }
}

/** A deep copy sharing nothing with the original. */
export const cloneMatch = (s) => structuredClone(s)

const holds = (s, p) => Boolean(p.reserved) && s.tick < p.reserved.until

/** The slot a person plays, or has waiting for them, else -1. */
export const slotOf = (s, id) =>
  s.players.findIndex((p) => p.human === id || (holds(s, p) && p.reserved.id === id))

// The action numbers of whoever sat in a seat mean nothing to the next one.
function forgotten(s, slots) {
  const without = (record) =>
    Object.fromEntries(Object.entries(record).filter(([slot]) => !slots.includes(Number(slot))))
  return { ack: without(s.ack), nak: without(s.nak) }
}

const sits = (p, id) => p.human === id || p.reserved?.id === id

/**
 * Put a person in an outfield slot, leaving any other they had. Keepers, other
 * people's slots and bad arguments leave the state as it was.
 */
export function assign(s, slot, id) {
  const p = s.players[slot]
  if (!p || !id || p.role === 'keeper' || p.human !== null) return s
  if (holds(s, p) && p.reserved.id !== id) return s
  const empty = { human: null, reserved: null, buffered: null, callUntil: 0 }
  const players = s.players.map((q) => {
    if (q === p) return { ...q, ...empty, human: id, think: null }
    return sits(q, id) ? { ...q, ...empty } : q
  })
  const changed = s.players.filter((q) => q === p || sits(q, id)).map((q) => q.slot)
  return { ...s, ...forgotten(s, changed), players: inherit(s, players, slot, id) }
}

/** Hand a slot to the CPU, keeping it for its person for a while if reserve. */
export function vacate(s, slot, { reserve = false } = {}) {
  const p = s.players[slot]
  if (!p || (p.human === null && (reserve || !p.reserved))) return s
  const reserved = reserve ? { id: p.human, until: s.tick + TIMES.reserve } : null
  const players = s.players.map((q) =>
    q === p ? { ...q, human: null, reserved, buffered: null, callUntil: 0 } : q)
  return { ...s, ...forgotten(s, [slot]), players }
}

/** An open outfield slot, -1 if none. Team -1 means the one with fewer people. */
export function freeSlot(s, team = -1) {
  const people = (t) => s.players.filter((p) => p.team === t && p.human !== null).length
  const teams = team === -1 ? [0, 1].sort((a, b) => people(a) - people(b)) : [team]
  for (const t of teams) {
    const open = s.players.find((p) => p.team === t && p.role === 'field' && p.human === null && !holds(s, p))
    if (open) return open.slot
  }
  return -1
}

const winner = ([a, b]) => (a === b ? -1 : a > b ? 0 : 1)
const tally = (shootout) => shootout.taken.map((kicks) => kicks.filter(Boolean).length)

/** The sim's part of the room record world.football. */
export function summary(s) {
  const done = s.phase === 'fulltime'
  // Shootout goals are kept apart from the score, and settle who won.
  const kicks = s.shootout ? { shootout: tally(s.shootout) } : {}
  return {
    ...kicks,
    v: s.v, id: s.id, phase: done ? 'done' : s.phase === 'lobby' ? 'lobby' : 'playing',
    pitch: s.pitch, format: s.format, level: s.level, opts: { ...s.opts },
    score: [...s.score], period: s.period,
    roster: s.players.filter((p) => p.human !== null).map((p) => ({ slot: p.slot, team: p.team, id: p.human })),
    result: done
      ? {
        score: [...s.score], winner: winner(kicks.shootout ?? s.score),
        goals: s.goals.map((g) => ({ ...g })), ...kicks,
      }
      : null,
  }
}
