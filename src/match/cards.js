// Cards and the sin bin. A card is shown at a stoppage: two yellows make a red,
// and a red is TIMES.sinBin of play off the court, the team playing short.
//
// players[i].bin is the play still to be sat out; offUntil is kept that far
// ahead, standing still while the clock does, so everything else needs only
// look at offUntil.
//
// A person's cards are their own: state.cards is {id: yellows}, and
// players[i].binOf says whose sin bin a slot is serving (inherit).
import { TIMES } from './config.js'
import { emit, release, setPlayer } from './edit.js'

const sentOff = (tick) => ({
  bin: TIMES.sinBin, offUntil: tick + TIMES.sinBin, lunge: null, buffered: null, dive: null, callUntil: 0,
})

// by is the person who fouled, wherever they sit by now; a CPU has none.
function show(s, { slot, card, by }) {
  const moved = by ? s.players.findIndex((q) => q.human === by) : -1
  const p = s.players[moved >= 0 ? moved : slot]
  if (!p) return s
  // Someone else may have the slot by now, and the card is not theirs.
  const theirs = !by || p.human === by || p.human === null
  const had = by ? Math.max(s.cards?.[by] ?? 0, theirs ? p.yellow : 0) : p.yellow
  const yellow = had + (card === 'yellow' ? 1 : 0)
  const red = card === 'red' || yellow >= 2
  let next = by ? { ...s, cards: { ...s.cards, [by]: yellow } } : s
  if (theirs) next = setPlayer(next, p.slot, { yellow, ...(red && { ...sentOff(s.tick), binOf: by ?? null }) })
  if (theirs && red && next.owner === p.slot) next = release(next)
  next = { ...next, added: next.added + TIMES.booking }
  return emit(next, 'card', { slot: p.slot, team: p.team, u: p.u, v: p.v, power: red ? 2 : 1 })
}

const sitting = (p) => ({ bin: p.bin ?? 0, offUntil: p.offUntil, binOf: p.binOf ?? null })

/**
 * Seating someone: they bring their own yellows and any sin bin still to serve,
 * which changes places with whatever their new slot had.
 * @param {object} s  the match before they sat down
 * @param {object[]} players  with them in the slot
 * @returns {object[]}
 */
export function inherit(s, players, slot, id) {
  const yellow = s.cards?.[id] ?? 0
  const from = players.find((p) => p.binOf === id && p.bin > 0)?.slot ?? slot
  return players.map((p) => {
    if (p.slot === slot) return { ...p, ...(from !== slot && sitting(players[from])), yellow }
    return p.slot === from ? { ...p, ...sitting(players[slot]), yellow: players[slot].yellow } : p
  })
}

/**
 * Show the cards that have been waiting for a stoppage.
 * @param {import('./state.js').MatchState} s
 * @returns {import('./state.js').MatchState}
 */
export function book(s) {
  return s.pending?.length ? s.pending.reduce(show, { ...s, pending: [] }) : s
}

// The clock waits for the first kickoff of a period, and between periods.
const running = (s) => ['restart', 'live', 'goal'].includes(s.phase) &&
  !(s.restart?.kind === 'kickoff' && !s.played)

/**
 * One tick off every sin bin.
 * @param {import('./state.js').MatchState} s
 * @returns {import('./state.js').MatchState}
 */
export function serve(s) {
  if (!s.players.some((p) => p.bin > 0)) return s
  const passed = running(s) ? 1 : 0
  const players = s.players.map((p) =>
    (p.bin > 0 ? { ...p, bin: p.bin - passed, offUntil: s.tick + p.bin - passed } : p))
  return { ...s, players }
}
