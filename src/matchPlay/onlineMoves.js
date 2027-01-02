// What my own presses in a shared match show before the room answers, and the
// events told to the views: the room's, in step with what is drawn, and mine at
// once. They are numbered here, since the room's numbers can go back.
import { REACH, TIMES } from '../match/config.js'
import { kickFor } from '../match/kicks.js'
import { FLAGS } from '../match/wire.js'

const kicks = ['shot', 'pass', 'lob']
// Ticks: how long the room's telling of what I did is waited for, and how long
// a call shows.
const echoFor = 150, calling = TIMES.call
const kept = 12, volley = 1.2, thrownFrom = 1.8

export function matchNews() {
  let seen = 0, queue = [], told = [], n = 0, echoes = []

  const add = (event) => {
    told = [...told.slice(1 - kept), { ...event, n: ++n }]
  }

  return {
    /** The first frame's events have already happened. */
    baseline(frame) {
      seen = frame.events.at(-1)?.n ?? 0
      queue = []
      told = []
      echoes = []
    },
    heard(frame) {
      const newest = frame.events.at(-1)?.n ?? 0
      // A room that has started again counts from an older place.
      if (newest < seen - kept) seen = 0
      const events = frame.events.filter((e) => e.n > seen)
      seen = Math.max(seen, newest)
      if (events.length) queue = [...queue, { tick: frame.tick, events }]
    },
    /** Mine, at once; the room's copy of it is then left out. */
    mine(event, tick) {
      echoes = [...echoes, { kind: event.kind, until: tick + echoFor }]
      add(event)
    },
    /** @returns {object[]} the events up to the tick drawn */
    upTo(tick, me) {
      while (queue.length && queue[0].tick <= tick) {
        for (const event of queue[0].events) {
          const echo = event.slot === me
            ? echoes.findIndex((e) => e.kind === event.kind && e.until >= queue[0].tick)
            : -1
          if (echo < 0) add(event)
          else echoes = echoes.filter((_, i) => i !== echo)
        }
        queue = queue.slice(1)
      }
      return told
    },
    /** A press was refused: its echo is not coming. */
    refused() {
      echoes = []
    },
  }
}

/**
 * @param {object} news  matchNews()
 * @param {object} ball  ballModel()
 */
export function ownMoves(news, ball) {
  // The lunge under way, what I may next do, and until when my call shows.
  let lunge = null, coolTackle = 0, coolKick = 0, called = 0

  const event = (kind, s, slot, power) =>
    ({ kind, slot, team: s.players[slot].team, u: s.ball.u, v: s.ball.v, power })

  function tackle(s, slot, { kind, fu, fv, n }) {
    if (s.phase !== 'live' || s.shootout || s.owner === slot || s.tick < coolTackle) return
    const length = kind === 'slide' ? TIMES.slide : TIMES.lunge
    lunge = { kind, fu, fv, n, until: s.tick + length }
    coolTackle = s.tick + TIMES.tackleCooldown
    news.mine(event(kind, s, slot, 0), s.tick)
  }

  // Whether the room is bound to let this strike the ball as it stands.
  function strikes(s, slot) {
    const me = s.players[slot]
    if (s.tick < coolKick || me.flags & (FLAGS.stunned | FLAGS.off)) return false
    if (s.phase === 'restart') return s.restart?.taker === slot && s.tick >= s.restart.readyAt
    if (s.phase !== 'live' || s.shootout) return false
    if (s.owner === slot) return true
    return s.owner < 0 && !ball.kicking && s.ball.h < volley &&
      Math.hypot(s.ball.u - me.u, s.ball.v - me.v) <= REACH.trap
  }

  function kick(s, slot, action) {
    if (!strikes(s, slot)) return
    const { du, dv, dh } = kickFor(s, slot, action)
    const byHand = s.phase === 'restart' && s.restart.kind === 'throwin'
    ball.kick({ ...s.ball, h: byHand ? thrownFrom : s.ball.h, du, dv, dh }, action.n, s.tick, s)
    coolKick = s.tick + TIMES.cooldown
    news.mine(event(byHand ? 'throw' : action.kind, s, slot, action.power), s.tick)
  }

  return {
    /**
     * Show a press that has been sent.
     * @param {object} s  the match as this screen has it now
     * @param {number} slot  mine
     * @param {{kind:string, fu:number, fv:number, power:number, n:number}} action
     */
    press(s, slot, action) {
      if (kicks.includes(action.kind)) kick(s, slot, action)
      else if (action.kind === 'call') {
        called = s.tick + calling
        news.mine(event('call', s, slot, 0), s.tick)
      } else tackle(s, slot, action)
    },
    /** @returns {{lunge:object|null, calling:boolean}} at a tick */
    at(tick, latest, slot) {
      if (lunge && (latest.nak[slot] ?? 0) >= lunge.n) {
        lunge = null
        news.refused()
      }
      return { lunge: lunge && tick < lunge.until ? lunge : null, calling: tick < called }
    },
    reset() {
      lunge = null
      coolTackle = coolKick = called = 0
    },
  }
}
