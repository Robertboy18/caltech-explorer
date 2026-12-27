// What the HUD says, worked out from a ViewState alone.

export const TEAMS = ['Orange', 'Navy']

const names = {
  kickoff: 'Kick off', throwin: 'Throw-in', corner: 'Corner', goalkick: 'Goal kick',
  freekick: 'Free kick', penalty: 'Penalty', drop: 'Drop ball',
}
const rulings = { offside: 'Offside', foul: 'Foul', advantage: 'Advantage' }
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
  goalkick: 'R lob, F pass', freekick: 'Space shoot, F pass', penalty: 'Space shoot', drop: 'F pass, Space shoot',
}

const pad = (n) => String(n).padStart(2, '0')
const clockText = (ticks) => {
  const seconds = Math.floor(ticks / 60)
  return `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`
}

/** The clock counts on through the second half, as the goal minutes do. */
export function boardClock(view) {
  const before = (view.period - 1) * view.minutes * 60 * 60
  return {
    half: view.halves === 1 ? '' : view.period === 1 ? '1st' : '2nd',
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

/** The banner a phase holds up for as long as it lasts, else null. */
export function centreText(view) {
  if (view.phase === 'countdown')
    return { title: String(Math.max(1, Math.ceil((view.until - view.tick) / 60))), sub: 'Get ready' }
  if (view.phase === 'halftime') return { title: 'Half time', sub: scoreLine(view) + ' · ends swap' }
  if (view.phase !== 'goal') return null
  // A room keeps no scorers, and the event can be gone from a long list.
  const goal = view.events.findLast((e) => e.kind === 'goal') ?? view.goals.at(-1)
  return { title: 'GOAL!', sub: goal ? scorerText(view, goal) : scoreLine(view), team: goal?.team }
}

/**
 * The banner the newest events call for, a ruling before its restart. A brief
 * one only names a restart, which the line above keeps on showing.
 */
export function rulingText(view, events) {
  const card = events.findLast((e) => e.kind === 'card')
  const ruled = card ?? events.findLast((e) => Object.hasOwn(rulings, e.kind))
  const event = ruled ?? events.findLast((e) => Object.hasOwn(names, e.kind))
  if (!event) return null
  const title = card ? (card.power > 1 ? 'Red card' : 'Yellow card') : rulings[event.kind] ?? names[event.kind]
  return { title, sub: TEAMS[event.team] ?? '', team: event.team, brief: !ruled }
}

/** "Your corner (5s)" while a restart waits to be taken, else ''. */
export function restartText(view) {
  const { restart } = view
  if (view.phase !== 'restart' || !restart) return ''
  if (restart.mine) return `Your ${mine[restart.kind]} (${restart.seconds}s)`
  return `${TEAMS[restart.team]} ${mine[restart.kind]}`
}

/** The keys for a restart of mine, else ''. */
export const restartKeys = (view) =>
  (view.phase === 'restart' && view.restart?.mine ? taking[view.restart.kind] : '')

export function resultText(view) {
  const [orange, navy] = view.score
  if (orange === navy) return 'A draw'
  const winner = orange > navy ? 0 : 1
  const team = view.players[view.me]?.team
  if (team === undefined) return TEAMS[winner] + ' win'
  return team === winner ? 'You win!' : 'You lose'
}

export const goalLine = (view, goal) => `${goal.minute}’ ${scorerText(view, goal)}`
