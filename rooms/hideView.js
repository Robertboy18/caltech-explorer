// Who may be told where whom is during a round of hide-and-seek. Every way a
// position leaves the room asks here, and the answer is no unless shown otherwise.
import { sightOf } from '../src/rules/hideSight.js'
import { foundSeek } from '../src/rules/hide.js'
import survey from './hideSight.json' with { type: 'json' }
import { ground, arrivalLevel } from './playfield.js'
import { cannonOnSpine } from './objects.js'
import { onWalkway } from './walkways.js'

const sees = sightOf(survey)

/** The round while it is keeping positions from people. */
export function secretRound(s) {
  const r = s?.hide
  return r && (r.phase === 'hiding' || r.phase === 'seeking') ? r : null
}

/** Still has a part in that round: seeking, hiding, or caught and watching. */
export function playing(s, id) {
  const r = secretRound(s)
  return !!r && r.players.includes(id) && !r.out[id]
}
export const seeking = (s, id) => playing(s, id) && s.hide.seekers.includes(id)
/** Their position is not for everyone. */
export const concealed = (s, id) => playing(s, id) && !s.hide.seekers.includes(id)
/** Still to be found. */
export const uncaught = (s, id) => concealed(s, id) && !s.hide.found[id]
/**
 * Told only what their eyes could reach: seekers, and in a larger game hiders
 * too, since a found hider goes on to seek and keeps whatever they were sent.
 */
export const bySight = (s, id) =>
  seeking(s, id) || (playing(s, id) && foundSeek(s.hide.players.length))

// A modified screen could claim to stand higher, to see over cover, or lower,
// to duck under it. Sight is judged from the ground the room knows, with room
// for the half metre it is coarser than the screen's.
const nudges = [-0.5, 0, 0.5],
  give = 0.15
export function levelled(pose) {
  // The cannon's barrel lifts its rider well clear of the ground, as a walkway
  // and its stair do.
  if (cannonOnSpine(pose) !== undefined || onWalkway(pose.x, pose.z, pose.y)) return pose
  const floors = nudges.flatMap((u) =>
    nudges.flatMap((v) => {
      const x = pose.x + u,
        z = pose.z + v,
        level = ground(x, z)
      return [level, arrivalLevel(x, z) ?? level]
    }),
  )
  const y = Math.max(Math.min(...floors) - give, Math.min(Math.max(...floors) + give, pose.y))
  return y === pose.y ? pose : { ...pose, y }
}

export const inSight = (s, from, to) => sees(s.hide.area, levelled(from), levelled(to))

// Which hidden players each such screen holds now. Only in memory: a room that
// has just woken shows nothing until it has looked again.
const screens = new WeakMap()
function screen(s, viewer) {
  let all = screens.get(s)
  if (!all) screens.set(s, (all = new Map()))
  let held = all.get(viewer)
  if (!held) all.set(viewer, (held = new Set()))
  return held
}
/** A screen that starts again, on a new link or in a new part, holds nobody. */
export const blank = (s, viewer) => screens.get(s)?.delete(viewer)
export const blankAll = (s) => screens.delete(s)

const find = (s, id) => s.players.find((p) => p.id === id)

function visible(s, viewer, target) {
  return (
    // Seekers are blindfolded while the others hide.
    (secretRound(s).phase === 'seeking' || !seeking(s, viewer?.id)) &&
    !!viewer?.pose &&
    !!target.pose &&
    !viewer.until &&
    !target.until &&
    inSight(s, viewer.pose, target.pose)
  )
}

// Brings one viewer up to date on one hidden player, and says what to tell them.
function glance(s, viewer, target) {
  const held = screen(s, viewer.id)
  const now = visible(s, viewer, target)
  if (now === held.has(target.id)) return
  if (now) held.add(target.id)
  else held.delete(target.id)
  return now
    ? { type: 'hide', event: 'seen', id: target.id, pose: target.pose }
    : { type: 'hide', event: 'lost', id: target.id }
}

/** Everything such a screen should hear since the room last looked. */
export function sightings(s, viewer) {
  return s.players
    .filter((target) => target.id !== viewer.id && concealed(s, target.id))
    .map((target) => glance(s, viewer, target))
    .filter(Boolean)
}

/**
 * A player has moved. Returns what one viewer is sent of it: the move, a 'seen'
 * or 'lost' in its place, or nothing at all.
 */
export function stepFor(s, viewer, target, move) {
  if (!concealed(s, target.id) || viewer === target.id) return move
  if (!playing(s, viewer)) return
  if (!bySight(s, viewer)) return move
  const note = glance(s, find(s, viewer), target)
  if (note) return note
  return screen(s, viewer).has(target.id) ? move : undefined
}

/** Whether one viewer's snapshot may carry a player's pose. */
export function shows(s, viewer, target) {
  if (!concealed(s, target.id) || viewer === target.id) return true
  if (!playing(s, viewer)) return false
  if (!bySight(s, viewer)) return true
  // A snapshot may take a hider off such a screen; only 'seen' adds one.
  const held = screen(s, viewer)
  if (held.has(target.id) && visible(s, find(s, viewer), target)) return true
  held.delete(target.id)
  return false
}
