// What the HUD says, worked out from a ViewState alone.
import { SHOOTOUT, TIMES } from '../match/config.js'

export const TEAMS = ['Orange', 'Navy']

const names = {
  kickoff: 'Kick off', throwin: 'Throw-in', corner: 'Corner', goalkick: 'Goal kick',
  freekick: 'Free kick', penalty: 'Penalty', drop: 'Drop ball',
}
const rulings = { offside: 'Offside', foul: 'Foul', advantage: 'Advantage', double: 'Second touch' }
// How a restart is named after "Your".
const mine = {
  kickoff: 'kick off', throwin: 'throw-in', corner: 'corner', goalkick: 'goal kick',
  freekick: 'free kick', penalty: 'penalty', drop: 'drop ball',
}

/** Every key a match uses, for the cards. A touch screen has labelled buttons. */
export const KEYS = 'Space shoot · F pass or call · R lob · Q tackle · C slide · V camera · Esc menu'
// The keys worth knowing as a restart of mine waits.
const taking = {
  kickoff: 'F pass, Space shoot', throwin: 'F or Space to throw', corner: 'R lob, F pass',
  goalkick: 'R lob, F pass', freekick: 'Left/right aim, Space shoot, F pass',
  penalty: 'Left/right aim, Space shoot', drop: 'F pass, Space shoot',
}

const pad = (n) => String(n).padStart(2, '0')
const clockText = (ticks) => {
  const seconds = Math.floor(ticks / 60)
  return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`
}

const half = (view) => {
  if (view.period > view.halves) return view.period === view.halves + 1 ? 'ET 1st' : 'ET 2nd'
  if (view.halves === 1) return ''
  return view.period === 1 ? '1st' : '2nd'
}

/** The clock counts on through the later periods, as the goal minutes do. */
export function boardClock(view) {
  const regular = Math.min(view.period - 1, view.halves)
  const extra = Math.max(0, view.period - 1 - view.halves)
  const before = regular * view.minutes * 60 * 60 + extra * TIMES.extraTime
  return {
    half: half(view),
    time: clockText(before + view.played),
    added: view.added > 0 ? '+' + clockText(view.added) : '',
  }
}

/** Who scored, from a goal or a goal event: `team` is who it counts for. */
export function scorerText(view, { team, slot }) {
  const player = view.players[slot]
  if (!player) return TEAMS[team]
  const own = player.team !== team
  if (slot === view.me) return own ? 'Your own goal' : 'You'
  // In a room another person may be on either side.
  const beside = player.human !== null && player.team === view.players[view.me]?.team
  const kind = beside ? 'team mate' : player.role === 'keeper' ? 'keeper' : 'player'
  const name = `${TEAMS[player.team]} ${kind}`
  return own ? 'Own goal by ' + name : name
}

const scoreLine = ({ score }) => `Orange ${score[0]} – ${score[1]} Navy`

const scored = (kicks) => kicks.filter(Boolean).length

/** A row of dots for each side's kicks, or null when there is no shootout. */
export function shootoutDots(view) {
  if (!view.shootout) return null
  const { taken } = view.shootout
  const length = Math.max(SHOOTOUT, taken[0].length, taken[1].length)
  const row = (kicks) =>
    Array.from({ length }, (_, i) => (i >= kicks.length ? '○' : kicks[i] ? '●' : '✕')).join('')
  const said = taken.map((kicks, team) => `${TEAMS[team]} ${scored(kicks)} scored of ${kicks.length}`)
  return { orange: row(taken[0]), navy: row(taken[1]), label: 'Penalties: ' + said.join(', ') }
}

// Team 0 kicks first, so level counts mean that team 1 kicked last.
function shootoutText(view) {
  const { taken } = view.shootout
  if (!taken[0].length) return { title: 'Penalty shootout', sub: scoreLine(view) }
  const team = taken[0].length > taken[1].length ? 0 : 1
  return {
    title: taken[team].at(-1) ? 'Scored!' : 'No goal',
    sub: `${TEAMS[team]} · ${scored(taken[0])} – ${scored(taken[1])}`, team,
  }
}

const breakTitle = ({ period, halves }) => {
  if (period < halves) return 'Half time'
  return period === halves ? 'Extra time' : 'Extra time: half time'
}

/** The banner a phase holds up for as long as it lasts, else null. */
export function centreText(view) {
  if (view.phase === 'countdown')
    return { title: String(Math.max(1, Math.ceil((view.until - view.tick) / 60))), sub: 'Get ready' }
  if (view.phase === 'halftime') return { title: breakTitle(view), sub: scoreLine(view) + ' · ends swap' }
  if (view.phase === 'shootout' && view.shootout) return shootoutText(view)
  if (view.phase !== 'goal') return null
  // A room keeps no scorers, and the event can be gone from a long list.
  const goal = view.events.findLast((e) => e.kind === 'goal') ?? view.goals.at(-1)
  return { title: 'GOAL!', sub: goal ? scorerText(view, goal) : scoreLine(view), team: goal?.team }
}

/** How a player is named: "You", "Navy player". */
function playerName(view, slot) {
  const player = view.players[slot]
  if (!player) return ''
  if (slot === view.me) return 'You'
  const beside = player.human !== null && player.team === view.players[view.me]?.team
  return `${TEAMS[player.team]} ${beside ? 'team mate' : player.role === 'keeper' ? 'keeper' : 'player'}`
}

const awarded = (restart) => `${names[restart.kind].toLowerCase()} to ${TEAMS[restart.team]}`
// The restarts that are a ruling in themselves.
const given = ['freekick', 'penalty']

function cardText(view, card, restart) {
  const red = card.power > 1
  const spot = restart?.kind === 'penalty' ? `penalty to ${TEAMS[restart.team]}` : ''
  const also = red ? ['off for 60 s', spot].filter(Boolean).join(' · ')
    : restart && given.includes(restart.kind) ? awarded(restart) : ''
  const sub = [playerName(view, card.slot), also].filter(Boolean).join(' · ') || (TEAMS[card.team] ?? '')
  return { title: red ? 'Red card' : 'Yellow card', sub, team: card.team, brief: false }
}

/** Why it was offside, else '' when nobody is named. */
function offsideText(view, slot) {
  const name = playerName(view, slot)
  return name && `${name} ${name === 'You' ? 'were' : 'was'} past the line when it was played`
}

/**
 * The banner the newest events call for, a ruling before its restart. A brief
 * one only names a restart, which the line above keeps on showing.
 */
export function rulingText(view, events) {
  const card = events.findLast((e) => e.kind === 'card')
  const restart = events.findLast((e) => Object.hasOwn(names, e.kind))
  if (card) return cardText(view, card, restart)
  const banner = (title, event, sub = TEAMS[event.team] ?? '') =>
    ({ title, sub, team: event.team, brief: false })
  if (restart?.kind === 'penalty') return banner('Penalty', restart, `To ${TEAMS[restart.team]}`)
  const ruled = events.findLast((e) => Object.hasOwn(rulings, e.kind))
  if (ruled?.kind === 'foul' && restart?.kind === 'freekick')
    return banner('Foul', ruled, `Free kick to ${TEAMS[restart.team]}`)
  if (ruled?.kind === 'double' && restart?.kind === 'freekick')
    return banner(rulings.double, ruled, `Indirect free kick to ${TEAMS[restart.team]}`)
  if (ruled?.kind === 'offside') return banner(rulings.offside, ruled, offsideText(view, ruled.slot) || undefined)
  if (ruled) return banner(rulings[ruled.kind], ruled)
  if (!restart) return null
  const indirect = restart.kind === 'freekick' && view.restart?.indirect
  const text = banner(indirect ? 'Indirect free kick' : names[restart.kind], restart)
  return given.includes(restart.kind) ? text : { ...text, brief: true }
}

const clockOf = (ticks) => clockText(Math.ceil(ticks / 60) * 60)

/** Who is sitting out and for how long, mine first, else ''. */
export function binText(view) {
  const out = view.players.map((p, slot) => ({ slot, bin: p.bin ?? 0 })).filter((p) => p.bin > 0)
    .sort((a, b) => Number(b.slot === view.me) - Number(a.slot === view.me) || a.bin - b.bin)
  if (!out.length) return ''
  const more = out.length > 1 ? ` +${out.length - 1}` : ''
  return `Sin bin: ${playerName(view, out[0].slot)} ${clockOf(out[0].bin)}${more}`
}

/** What I am told while sitting out, else ''. */
export function binCue(view) {
  const bin = view.players[view.me]?.bin
  return bin > 0 ? `Sin bin: back on in ${Math.ceil(bin / 60)}s` : ''
}

/** "Your corner (5s)" while a restart waits to be taken, else ''. */
export function restartText(view) {
  const { restart } = view
  if (view.phase !== 'restart' || !restart) return ''
  const name = (indirectKick(restart) ? 'indirect ' : '') + mine[restart.kind]
  if (restart.mine) return `Your ${name} (${restart.seconds}s)`
  return `${TEAMS[restart.team]} ${name}`
}

const indirectKick = (restart) => restart.kind === 'freekick' && Boolean(restart.indirect)
const myRestart = (view) => (view.phase === 'restart' && view.restart?.mine ? view.restart : null)

/** The keys for a restart of mine, else ''. */
export function restartKeys(view) {
  const restart = myRestart(view)
  if (!restart) return ''
  return indirectKick(restart) ? 'Left/right aim, F pass to a team mate' : taking[restart.kind]
}

/** How a touch screen aims a free kick or penalty of mine, else ''. */
export function restartTouch(view) {
  const restart = myRestart(view)
  if (!restart || (restart.kind !== 'freekick' && restart.kind !== 'penalty')) return ''
  const press = indirectKick(restart) ? 'Pass' : restart.kind === 'penalty' ? 'Shoot' : 'Shoot or Pass'
  return `Stick left or right to aim, then ${press}`
}

// The score that decides it: the match's, else the penalties'.
function deciding(view) {
  const [orange, navy] = view.score
  return orange === navy && view.shootout ? view.shootout.taken.map(scored) : view.score
}

/** The score on the full time card, with any penalties. */
export function finalText(view) {
  if (!view.shootout) return scoreLine(view)
  const [orange, navy] = view.shootout.taken.map(scored)
  return `${scoreLine(view)} · ${orange} – ${navy} on penalties`
}

export function resultText(view) {
  const [orange, navy] = deciding(view)
  if (orange === navy) return 'A draw'
  const winner = orange > navy ? 0 : 1
  const team = view.players[view.me]?.team
  if (team === undefined) return TEAMS[winner] + ' win'
  return team === winner ? 'You win!' : 'You lose'
}

export const goalLine = (view, goal) => `${goal.minute}’ ${scorerText(view, goal)}`
