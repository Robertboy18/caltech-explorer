// Hide-and-seek rules shared by the private room, the browser and solo
// practice. Plain data and arithmetic only.

export const times = Object.freeze({
  lobby: 30000, // The join window before a round starts by itself.
  hiding: 30000,
  seeking: 180000,
  reveal: 12000,
  shown: 60000, // How long the result stays in the room.
  missWait: 2000, // After a tag that found nobody.
  away: 20000, // A dropped player keeps their part this long.
  quarterHint: 60000,
  whistleFrom: 120000,
  whistleEvery: 20000,
})
export const tagReach = 5
export const tagHalfAngle = Math.PI / 6
export const gait = Object.freeze({ walk: 5, run: 10, crouch: 2.5 })
export const eyeHeight = Object.freeze({ stand: 1.69, crouch: 1.23 })
export const bodyHeight = Object.freeze({ stand: 1.86, crouch: 1.4 })
// The furthest a hider is ever sent to a seeker. Wider than any play area.
export const sightRange = 150

const area = (id, name, x, z) => Object.freeze({ id, name, x, z, r: 65 })
// Centres were chosen from a survey of how much cover each part of campus has.
export const areas = Object.freeze([
  area('linde', 'Linde and Mudd', -160, 150),
  area('tolman', 'Tolman and Keck', -65, -270),
  area('houses', 'South Houses', 235, 125),
  area('arden', 'Arden Road', 80, 230),
  area('steele', 'Steele and Jorgensen', 140, -75),
  area('bechtel', 'Bechtel and Moore', 110, -230),
  area('lawns', 'Dabney and Fairchild', 10, 20),
  area('baxter', 'Baxter lawn', -35, -60),
  area('athenaeum', 'Athenaeum', 300, 60),
  area('chen', 'Chen and Broad', -180, -300),
  area('wilson', 'Bungalow Court', -300, -60),
  area('avery', 'Avery House', 155, -300),
  area('beckman', 'Beckman Auditorium', -55, -175),
  area('throop', 'Throop', -95, 55),
  area('catalina', 'Catalina', -330, -200),
  area('spalding', 'Spalding and Keck', 60, -40),
])
export const areaFor = (id) => areas.find((a) => a.id === id)

export const inArea = (a, x, z, slack = 0) => Math.hypot(x - a.x, z - a.z) <= a.r + slack

/** The nearest point inside an area's circle. */
export function keepInArea(a, x, z) {
  const d = Math.hypot(x - a.x, z - a.z)
  if (d <= a.r) return [x, z]
  const k = (a.r - 0.1) / d
  return [a.x + (x - a.x) * k, a.z + (z - a.z) * k]
}

export const seekersNeeded = (players) => (players >= 6 ? 2 : 1)

/** Whoever has sought least goes next; ties go to the earliest to join. */
export function chooseSeekers(ids, turns = {}) {
  return [...ids]
    .sort((a, b) => (turns[a] ?? 0) - (turns[b] ?? 0) || ids.indexOf(a) - ids.indexOf(b))
    .slice(0, seekersNeeded(ids.length))
}

// In a larger game a found hider joins the seekers. In a small one they watch.
export const foundSeek = (players) => players >= 4

// Yaw 0 looks toward -z, and turning right increases it.
export const bearingTo = (from, to) => Math.atan2(to.x - from.x, from.z - to.z)

/** Whether a tag from `seeker`, facing `seeker.yaw`, reaches `target`. */
export function inTagReach(seeker, target) {
  const d = Math.hypot(target.x - seeker.x, target.z - seeker.z)
  if (d > tagReach || Math.abs(target.y - seeker.y) > 2.5) return false
  if (d < 0.9) return true
  const turn = bearingTo(seeker, target) - seeker.yaw
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= tagHalfAngle
}

/**
 * Hiders score a point for every ten seconds unfound and ten for never being
 * found. Seekers score five a find, and the first seekers ten for finding all.
 * @param {{ players: number[], first: number[], found: Record<number, {by: number, at: number}>,
 *   seekFrom: number, end: number }} round
 * @returns {Record<number, number>}
 */
export function scoreRound({ players, first, found, seekFrom, end }) {
  const hiders = players.filter((id) => !first.includes(id))
  const all = hiders.length > 0 && hiders.every((id) => found[id])
  const finds = Object.values(found)
  return Object.fromEntries(
    players.map((id) => {
      const caught = finds.filter((f) => f.by === id).length * 5
      if (first.includes(id)) return [id, caught + (all ? 10 : 0)]
      const hidden = Math.max(0, (found[id]?.at ?? end) - seekFrom)
      return [id, Math.floor(hidden / 10000) + (found[id] ? 0 : 10) + caught]
    }),
  )
}

export const quarterName = (a, x, z) =>
  (z < a.z ? 'north' : 'south') + '-' + (x < a.x ? 'west' : 'east')
