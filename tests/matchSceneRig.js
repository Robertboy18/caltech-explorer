// ViewStates for the screen tests, built the way a host builds them.
import { buildView } from '../src/matchPlay/viewState.js'
import { assign, createMatch } from '../src/match/state.js'

export function match({ format = 3, pitch = 0, slot = 1, ...patch } = {}) {
  const s = assign(createMatch({ seed: 4, tick: 100, format, pitch }), slot, 'you')
  return { ...s, phase: 'live', ...patch }
}

export const set = (s, slot, patch) =>
  ({ ...s, players: s.players.map((p, i) => (i === slot ? { ...p, ...patch } : p)) })

export const see = (s, options = {}) => buildView(s, { me: 1, ...options })

export const event = (n, kind, more = {}) =>
  ({ n, kind, slot: -1, team: -1, u: 0, v: 0, power: 0, ...more })
