// The way up off the ground, for the practice seeker. It knows no stairs of its
// own: it follows where the visitor stepped, so no floor is ever passed through.

// Higher than this over the ground, a visitor is up a stair or on the cannon.
const offGround = 0.1
// Metres between the places remembered.
const spacing = 0.3

const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)

/**
 * The visitor's way up: the last place they left the ground from, then where
 * they stepped, with any doubling back cut out.
 */
export function traceWay(way, { x, y, z }, ground) {
  const at = { x, y, z }
  if (y - ground(x, z) <= offGround) return [at]
  if (!way.length || apart(way.at(-1), at) < spacing) return way
  const back = way.findIndex((q) => apart(q, at) < spacing - 0.05)
  return back < 0 ? [...way, at] : way.slice(0, back + 1)
}

/**
 * Moves `walker` up to `distance` metres along `lead`, a way from traceWay, or
 * back down the way it came until it can.
 * @param {object[]} climbed  where it has been, from the ground it started on
 * @param {(to: object) => boolean} crowds  whether a stride runs into someone
 * @returns {object[]} where it has been now, ending where it stands
 */
export function alongWay(walker, climbed, lead, distance, crowds) {
  let path = climbed.length ? climbed : [{ x: walker.x, y: walker.y, z: walker.z }]
  let left = distance
  while (left > 1e-6) {
    const onLead = path.every((q, i) => !i || q === lead[i - 1])
    const next = onLead ? lead[path.length - 1] : path.at(-2)
    if (!next) break
    const d = apart(walker, next),
      part = d > left ? left / d : 1
    const to = {
      x: walker.x + (next.x - walker.x) * part,
      y: walker.y + (next.y - walker.y) * part,
      z: walker.z + (next.z - walker.z) * part,
    }
    if (crowds(to)) break
    Object.assign(walker, to)
    walker.travel += d * part
    left -= d * part
    if (part === 1) path = onLead ? [...path, next] : path.slice(0, -1)
  }
  return path
}
