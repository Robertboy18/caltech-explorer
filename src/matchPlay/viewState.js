// THE CONTRACT between the match hosts and everything that shows a match.
// view.js, figures.js, camera.js, hud.js, sound.js and controls.js are given a
// ViewState and nothing else: they never see the sim's state.
import { court } from '../match/court.js'
import { kickFor } from '../match/kicks.js'
import { flagsOf } from '../match/wire.js'

/**
 * @typedef {object} ViewPlayer
 * @property {number} slot  players[i].slot === i
 * @property {0|1} team  0 orange, 1 navy
 * @property {'keeper'|'field'} role
 * @property {number} u  court metres toward the goals, from the centre spot
 * @property {number} v  court metres across
 * @property {number} fu  unit facing
 * @property {number} fv
 * @property {number} speed  m/s
 * @property {string|null} human  id of the person playing it, null for a CPU.
 *   CPUs are drawn by figures.js; people already have bodies of their own
 * @property {boolean} me  this screen's person
 * @property {number} flags  FLAGS bits of match/wire.js: stunned, off, tackle,
 *   slide, dive, calling, holding, booked, reserved
 * @property {null|{u:number, v:number, h:number, t:number, since:number}} dive
 *   where a diving keeper is reaching, how far through the dive (0..1) and the
 *   ticks since it began. null in a room, whose frames only set the dive flag
 * @property {{kind:'tackle'|'slide', fu:number, fv:number}} [lunge]  a tackle
 *   under way, and where it heads. Absent in a room
 * @property {number} [bin]  ticks of play still to sit out after a red card
 */

/**
 * @typedef {object} ViewRestart
 * @property {'kickoff'|'throwin'|'corner'|'goalkick'|'freekick'|'penalty'|'drop'} kind
 * @property {0|1} team  who takes it
 * @property {number} u  where the ball is
 * @property {number} v
 * @property {number} taker  slot, -1 before one is chosen
 * @property {number} readyAt  tick from which it may be kicked
 * @property {number} deadline  tick at which it is taken automatically
 * @property {boolean} indirect
 * @property {number} seconds  whole seconds until the automatic take
 * @property {boolean} mine  this screen's person takes it
 */

/**
 * @typedef {object} ViewEvent  what just happened, for sounds and animation.
 *   Keep the last n handled. n starts again when ViewState.id changes, and a
 *   first view (or a resumed match) holds old events that must not be replayed.
 * @property {number} n  rises by one for every event
 * @property {string} kind  EVENTS in match/config.js
 * @property {number} slot  -1 for none
 * @property {number} team  -1 for none
 * @property {number} u  @property {number} v
 * @property {number} power  kicks: 0..1; bounce and post: speed in m/s; card: 1 yellow, 2 red
 */

/**
 * @typedef {object} ViewState  plain data, new every frame; do not change it
 * @property {string} id  of the match; changes when a new one is started
 * @property {boolean} walls  an arena: the ball stays in
 * @property {number} tick  the sim's clock, 60 a second. It stops while paused,
 *   so time animations that should stop with the match by it
 * @property {'lobby'|'countdown'|'restart'|'live'|'goal'|'halftime'|'shootout'|'fulltime'} phase
 * @property {number} until  tick a timed phase ends, else 0
 * @property {import('../match/court.js').Court} court  measures; court.pitch
 *   picks the pitch, and toWorld(court.pitch, u, v) of soccer.js gives [x, z]
 * @property {0|1|2} level
 * @property {[number, number]} score  by team
 * @property {number} period  1 and 2
 * @property {number} halves  1 or 2
 * @property {number} minutes  per half
 * @property {number} played  ticks of this period played
 * @property {number} added  ticks of added time owed this period
 * @property {[number, number]} sides  sign of u of the goal each team ATTACKS
 * @property {{team:0|1, slot:number, own:boolean, minute:number}[]} goals
 *   scorers so far; empty in a room
 * @property {ViewPlayer[]} players  2, 3 or 5 a side, team 0 first, keepers first
 * @property {{u:number, v:number, h:number, du:number, dv:number, dh:number}} ball
 *   h is the height of its centre above the ground
 * @property {number} owner  slot with the ball, -1 for loose
 * @property {boolean} hands  the owner is a keeper holding it
 * @property {ViewRestart|null} restart
 * @property {ViewEvent[]} events  the last twelve, newest last
 * @property {number} me  this screen's slot, -1 for a spectator
 * @property {number} receiver  slot a pass would go to now, while I have the
 *   ball or take the restart, else -1
 * @property {'menu'|'away'|'hidden'|null} paused  why a solo match stands still
 * @property {{taken:[boolean[], boolean[]]}} [shootout]  each side's kicks, once
 *   the shootout has begun
 */

function viewPlayer(s, p, me) {
  const dive = p.dive && s.tick < p.dive.until ? p.dive : null
  const going = p.lunge && s.tick < p.lunge.until ? p.lunge : null
  return {
    ...(going && { lunge: { kind: going.kind, fu: going.fu, fv: going.fv } }),
    ...(p.bin > 0 && { bin: p.bin }),
    slot: p.slot, team: p.team, role: p.role, u: p.u, v: p.v, fu: p.fu, fv: p.fv,
    speed: Math.hypot(p.du, p.dv), human: p.human, me: p.slot === me,
    flags: p.flags ?? flagsOf(s, p),
    dive: dive && {
      u: dive.u, v: dive.v, h: dive.h, t: (s.tick - dive.start) / (dive.until - dive.start),
      since: s.tick - dive.start,
    },
  }
}

function viewRestart(s, me) {
  if (s.phase !== 'restart' || !s.restart) return null
  const { kind, team, u, v, taker, readyAt, deadline, indirect } = s.restart
  return {
    kind, team, u, v, taker, readyAt, deadline, indirect,
    seconds: Math.max(0, Math.ceil((deadline - s.tick) / 60)), mine: taker === me,
  }
}

function receiverFor(s, me) {
  const p = s.players[me]
  if (!p || !(s.owner === me || (s.phase === 'restart' && s.restart?.taker === me))) return -1
  return kickFor(s, me, { kind: 'pass', fu: p.fu, fv: p.fv, power: 0 }).receiver
}

/**
 * What the screen modules see of a match.
 * @param {object} s  a MatchState (match/state.js) or unpackFrame's picture
 * @param {{me?:number, paused?:ViewState['paused'],
 *   court?:import('../match/court.js').Court}} [options]  court is needed for a
 *   frame, which names neither pitch nor format
 * @returns {ViewState}
 */
export function buildView(s, { me = -1, paused = null, court: field = court(s.pitch, s.format) } = {}) {
  return {
    id: s.id, tick: s.tick, phase: s.phase, until: s.until, court: field, level: s.level ?? 0,
    walls: Boolean(s.opts?.walls), score: [...s.score], period: s.period, halves: s.opts?.halves ?? 2, minutes: s.opts?.minutes ?? 0,
    played: s.played, added: s.added, sides: [...s.sides], goals: [...(s.goals ?? [])],
    players: s.players.map((p) => viewPlayer(s, p, me)),
    ball: { ...s.ball }, owner: s.owner, hands: s.hands, restart: viewRestart(s, me),
    events: [...s.events], me, receiver: receiverFor(s, me), paused,
    ...(s.shootout && { shootout: { taken: s.shootout.taken.map((kicks) => [...kicks]) } }),
  }
}
