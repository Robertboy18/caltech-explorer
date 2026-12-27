// The small state changes every match module shares. Each returns a new state
// and leaves the one given alone.
import { next } from './rng.js'

const kept = { touches: 3, events: 12 }

export const setPlayer = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })

/** Remember a touch: kind is one of TOUCHES. */
export function addTouch(s, slot, kind) {
  const touch = { slot, team: s.players[slot].team, kind, tick: s.tick }
  return { ...s, touches: [...s.touches, touch].slice(-kept.touches) }
}

/** Give a slot the ball. kind is how it was won; hands for a keeper's catch. */
export function setOwner(s, slot, kind, hands = false) {
  if (s.owner === slot && s.hands === hands) return s
  return { ...addTouch(s, slot, kind), owner: slot, ownedAt: s.tick, hands, contest: null, epoch: s.epoch + 1 }
}

/**
 * The ball leaves everyone's control. Also call it for a kick at a loose ball,
 * so that a second claim on the same ball is seen to be late.
 */
export const release = (s) => ({ ...s, owner: -1, hands: false, contest: null, epoch: s.epoch + 1 })

/** Add an event for the views. kind is one of EVENTS. */
export function emit(s, kind, { slot = -1, team = -1, u = s.ball.u, v = s.ball.v, power = 0 } = {}) {
  const n = (s.events.at(-1)?.n ?? 0) + 1
  return { ...s, events: [...s.events, { n, kind, slot, team, u, v, power }].slice(-kept.events) }
}

/** @returns {[number, object]} a value in [0, 1) and the state with its seed moved on */
export function draw(s) {
  const [value, seed] = next(s.seed)
  return [value, { ...s, seed }]
}

/**
 * Whether a slot may strike the ball now: in live play, or as the taker of a
 * ready restart, and not stunned, cooling down, just robbed or off. Reach is checked by the
 * caller.
 */
export function mayKick(s, slot) {
  const p = s.players[slot]
  if (!p || s.tick < Math.max(p.cool, p.stun, p.offUntil, p.noKick)) return false
  if (s.phase === 'live') return true
  return s.phase === 'restart' && s.restart?.taker === slot && s.tick >= s.restart.readyAt
}
