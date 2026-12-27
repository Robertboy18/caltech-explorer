// What the card about the room's match says, and what can be pressed on it
// (spec section 9).
import { displayName } from '../together/protocol.js'
import { TEAMS } from './hudText.js'

const grounds = ['North Field', 'South Field']
// The room's own words for what it refused.
export const NOTICES = [
  'Muted players cannot start a match.',
  'A match is already running in this room.',
  'Wait a moment before starting another match.',
  'There is no match to join.',
  'The match is full. You can watch.',
  'That team is full.',
]

/** Whether nobody else can have a place; a lobby grows to 5 a side. */
export const full = ({ format, phase, roster }) =>
  roster.length >= 2 * (format - 1) && (phase !== 'lobby' || format === 5)

const about = ({ format, pitch }) => `${format} a side on ${grounds[pitch]}`

const named = (players, id) => displayName(players.find((p) => String(p.id) === id))

// Whether a colour has room for one more person.
const open = ({ format, roster }, team) => roster.filter((r) => r.team === team).length < format - 1

function teams(record, players) {
  return TEAMS.map((team, i) => {
    const names = record.roster.filter((r) => r.team === i).map((r) => named(players, r.id))
    return `${team}: ${names.join(', ') || 'CPU'}`
  }).join(' \u00b7 ')
}

/**
 * The lobby, for those in it.
 * @param {object} c  record, players, organiser (am I), seconds to kick off,
 *   my team, and the presses start, cancel, leave and swap(team)
 */
export function lobbyCard({ record, players, organiser, seconds, start, cancel, leave, team, swap }) {
  const buttons = organiser
    ? [{ label: 'Start now', primary: true, press: start }, { label: 'Cancel', press: cancel }]
    : [{ label: 'Leave', press: leave }]
  const other = 1 - team
  const sides = open(record, other)
    ? [{ label: `Switch to ${TEAMS[other]}`, press: () => swap(other) }]
    : []
  return {
    key: `lobby/${record.id}/${organiser}/${team}/${sides.length}`,
    title: about(record),
    lines: [`Kick off in ${seconds}s`, teams(record, players)],
    buttons,
    sides,
  }
}

/** A match this page cannot play: the game has been updated since it loaded. */
export function updateCard({ record, dismiss }) {
  return {
    key: `update/${record.id}`,
    title: 'Soccer match',
    lines: ['Update to join'],
    buttons: [{ label: '\u00d7', name: 'Dismiss', small: true, press: dismiss }],
  }
}

export function watchingCard({ record, join, stop }) {
  const taken = full(record)
  return {
    key: `watching/${record.id}/${taken}`,
    title: 'Watching',
    watching: true,
    lines: [about(record)],
    buttons: [
      ...(taken ? [] : [{ label: 'Join', primary: true, press: join }]),
      { label: 'Stop watching', press: stop },
    ],
  }
}

/**
 * The invitation every other member sees.
 * @param {object} c  record, players, me (my id), dropped (the room took me
 *   off), countdown (seconds until I join, else null), and the presses join,
 *   pick(team), watch, dismiss and wait
 */
export function invitationCard({
  record, players, me, dropped, countdown, join, pick, watch, dismiss, wait,
}) {
  const taken = full(record)
  const counting = countdown !== null
  const who = record.organiser && record.organiser !== me ? named(players, record.organiser) : ''
  const lines = [
    dropped ? about(record) : who ? `${who} started ${about(record)}` : about(record),
    ...(taken ? ['The match is full.'] : []),
    ...(counting ? [`Joining in ${Math.max(1, Math.ceil(countdown))}`] : []),
  ]
  // A side of one's own choosing, while there is a choice to make.
  const sides = !taken && !dropped && open(record, 0) && open(record, 1)
    ? TEAMS.map((team, i) => ({ label: `Join ${team}`, press: () => pick(i) }))
    : []
  return {
    key: `invite/${record.id}/${dropped}/${taken}/${counting}/${sides.length}`,
    title: dropped ? 'You left the pitch' : 'Soccer match',
    lines,
    buttons: [
      ...(counting ? [{ label: 'Not now', press: wait }] : []),
      ...(taken ? [] : [{ label: dropped ? 'Rejoin' : 'Join', primary: true, press: join }]),
      { label: 'Watch', press: watch },
      { label: '\u00d7', name: 'Dismiss', small: true, press: dismiss },
    ],
    sides,
  }
}
