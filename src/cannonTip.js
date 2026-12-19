// Side profile of the Fleming cannon in its carriage frame, in metres.
// v runs back along the trail from the axle and h is height above the
// apron. The carriage, wheels and trail never move. Walking up the trail
// and barrel to the muzzle tips the barrel alone on its trunnions until
// the muzzle rests on the paving. It stays there until someone lifts it.
// The motion and the lift are inventions.
export const pivot = 0.704
export const trunnion = [0.217, 1.729]
// Half the width of the spine on the barrel: wide enough to step clear of
// its collision slab in one stride.
export const deckHalf = 0.32
// A walker touches the wider slabs of the trail this far from its centre.
const trailHalf = 0.465,
  mouth = 0.3
// The highest fall a visitor may take from the spine.
export const hop = 2.2
const elevation = 0.585,
  girth = 0.19,
  rim = 0.114,
  belly = 0.125,
  bore = -2.37,
  breech = 1.25
const ca = Math.cos(elevation),
  sa = Math.sin(elevation)

// [v, underside, top] of the side plates, matching the rendered stations.
export const stations = [
  [-0.226, 0.654, 0.855],
  [0.067, 0.615, 1.683],
  [0.336, 0.542, 1.705],
  [0.762, 0.442, 1.034],
  [1.182, 0.382, 0.695],
  [2.674, 0.045, 0.285],
  [2.892, 0.036, 0.19],
  [3.021, 0.142, 0.151],
]
// A point t along the raised barrel from the trunnion and n above its axis.
const along = (t, n) => [trunnion[0] + t * ca + n * sa, trunnion[1] - t * sa + n * ca]
const barrel = [along(breech, girth), along(bore, girth), along(bore, -girth), along(breech, -girth)]
const carriage = stations.slice(1).map(([V, t, T], i) => {
  const [v, h, H] = stations[i]
  return [
    [v, h],
    [V, t],
    [V, T],
    [v, H],
  ]
})
// The first stride starts on the bricks, clear of the collision slab
// around the trail end. A short ramp stands in for the climb from the
// side plates onto the breech of the raised barrel.
export const approach = 3.45
export const trail = [[approach, 0], [3.021, 0.151], [2.892, 0.19], [2.674, 0.285], [1.85, 0.511]]
export const muzzle = barrel[1][0]
// A lifter stands beside the barrel this far behind the axle, and this
// far in front of the fallen muzzle the bricks lead onto it.
export const grip = -1.15
const lead = 0.42

// Turn a point about the trunnions. A positive angle lowers the muzzle.
export function turn([v, h], angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    a = v - trunnion[0],
    b = h - trunnion[1]
  return [trunnion[0] + a * c - b * s, trunnion[1] + b * c + a * s]
}

function between(line, v) {
  for (let i = 1; i < line.length; i++) {
    const [a, h] = line[i - 1],
      [b, H] = line[i]
    if (v <= a && v >= b) return a === b ? Math.max(h, H) : h + ((H - h) * (a - v)) / (a - b)
  }
}

// Half the width of the spine at a distance behind the axle. Whoever
// touches the trail is standing on it, as far as the breech, and where it
// meets the bricks the way on opens wider still.
export function deckReach(v) {
  const [end] = trail[1]
  if (v < barrel[0][0]) return deckHalf
  return trailHalf + mouth * Math.min(1, Math.max(0, (v - end) / (approach - end)))
}

// Height of the walkable spine at a fixed distance behind the axle, or
// undefined off either end. The trail joins the breech only while the
// barrel is raised. On the ground the muzzle can be stepped onto.
export function deckHeight(v, angle = 0, grounded = false) {
  const top = [turn(barrel[0], angle), turn(barrel[1], angle)]
  if (Math.abs(angle) < 0.02) return between([...trail, ...top], v)
  if (grounded) top.push([top[1][0] - lead, 0])
  return between(trail, v) ?? between(top, v)
}

// Where the turning barrel takes a rider standing on it at v: they keep
// their place along its top. Undefined for anyone off the barrel.
export function carried(v, from, to) {
  const [a] = turn(barrel[0], from),
    [b] = turn(barrel[1], from)
  if (v > a || v < b) return
  const [c] = turn(barrel[0], to),
    [d] = turn(barrel[1], to)
  // Rounding must not put a rider at either rim beyond the end of the spine.
  const place = Math.min(1 - 1e-6, Math.max(1e-6, (v - a) / (b - a)))
  return c + (d - c) * place
}

function span(solids, from, to) {
  let low = Infinity,
    high = -Infinity
  const take = (h) => {
    low = Math.min(low, h)
    high = Math.max(high, h)
  }
  for (const ring of solids)
    for (let i = 0; i < ring.length; i++) {
      const [v, h] = ring[i],
        [V, H] = ring[(i + 1) % ring.length]
      if (v >= from && v <= to) take(h)
      for (const edge of [from, to])
        if ((v - edge) * (V - edge) < 0) take(h + ((H - h) * (edge - v)) / (V - v))
    }
  if (low <= high) return [low, high]
}

// Lowest and highest metal between two stations along the carriage, for
// the collision slabs. Undefined where there is none.
export const carriageSpan = (from, to) => span(carriage, from, to)
export const barrelSpan = (from, to, angle = 0) =>
  span([barrel.map((point) => turn(point, angle))], from, to)

// The angle at which the muzzle rim meets the paving. groundAt gives the
// height of the bricks, relative to the apron below the axle, at a
// distance behind it.
export function restAngle(groundAt = () => 0) {
  let low = 0.9,
    high = 1.7
  for (let i = 0; i < 40; i++) {
    const angle = (low + high) / 2,
      [v, h] = turn(along(bore, -rim), angle)
    if (h - groundAt(v) > 0.012) low = angle
    else high = angle
  }
  return low
}

// Height of the barrel's underside beside a lifter.
export function gripHeight(angle, v = grip) {
  const [a, h] = turn(along(bore, -belly), angle),
    [b, H] = turn(along(breech, -belly), angle)
  return h + ((H - h) * (Math.min(b, Math.max(a, v)) - a)) / (b - a)
}

// The angle at which hands that reach a given height let go. The barrel
// always needs a final shove.
export function releaseAngle(reach, drop, v = grip) {
  let low = 0.12,
    high = drop
  if (gripHeight(low, v) <= reach) return low
  for (let i = 0; i < 40; i++) {
    const angle = (low + high) / 2
    if (gripHeight(angle, v) > reach) low = angle
    else high = angle
  }
  return high
}

const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const clamp = (t) => Math.min(1, Math.max(0, t))

// The barrel starts slowly, gathers speed and settles on the paving
// after two small rebounds.
export const fall = { swing: 2.6, bounce: 0.42, settle: 0.28 }
export const fallTime = fall.swing + fall.bounce + fall.settle
export function fallAt(seconds, drop) {
  if (seconds <= 0) return 0
  if (seconds < fall.swing) return drop * (seconds / fall.swing) ** 2.4
  let t = seconds - fall.swing
  if (t < fall.bounce) return drop - 0.06 * Math.sin((Math.PI * t) / fall.bounce)
  t -= fall.bounce
  if (t < fall.settle) return drop - 0.018 * Math.sin((Math.PI * t) / fall.settle)
  return drop
}

// A lifter looks the barrel over, squats, braces, raises it as far as
// their hands reach and shoves. The breech-heavy barrel swings on past
// its rest and settles. They dust off their hands.
export const lift = { assess: 0.6, squat: 0.8, brace: 0.3, raise: 1.8, heave: 0.85, settle: 1.3, dust: 0.9 }
const grasp = lift.assess + lift.squat + lift.brace,
  shove = grasp + lift.raise,
  swung = shove + lift.heave
export const raisedAfter = swung + lift.settle
export const liftTime = raisedAfter + lift.dust
const overshoot = 0.05
export function liftAt(seconds, drop, release) {
  if (seconds <= grasp) return drop
  if (seconds < shove) return drop + (release - drop) * ease((seconds - grasp) / lift.raise)
  if (seconds < swung) return release - (release + overshoot) * ease((seconds - shove) / lift.heave)
  if (seconds >= raisedAfter) return 0
  const t = seconds - swung
  return -overshoot * Math.exp(-3 * t) * Math.cos(7 * t) * (1 - ease(t / lift.settle))
}

// How a lifter's body follows the barrel. crouch runs from standing to a
// full squat. hands is the height of the palms above the bricks and hold
// blends the arms from hanging loose to that height.
export function liftPose(seconds, drop, release, reach, v = grip) {
  const palm = 0.06,
    low = gripHeight(drop, v) + palm,
    crouchFor = (hands) => clamp(1 - (hands - low) / 0.6)
  if (seconds < lift.assess) return { crouch: 0, hands: low, hold: 0 }
  if (seconds < lift.assess + lift.squat) {
    const s = ease((seconds - lift.assess) / lift.squat)
    return { crouch: s, hands: low, hold: s }
  }
  if (seconds < grasp) {
    const s = (seconds - lift.assess - lift.squat) / lift.brace
    return { crouch: 1 - 0.07 * Math.sin(Math.PI * s), hands: low, hold: 1 }
  }
  if (seconds < shove) {
    const hands = Math.min(reach, gripHeight(liftAt(seconds, drop, release), v) + palm)
    return { crouch: crouchFor(hands), hands, hold: 1 }
  }
  if (seconds < raisedAfter) {
    // Arms follow through, then drop as the barrel swings clear.
    const t = seconds - shove
    return { crouch: 0, hands: reach + 0.07 * Math.sin(Math.PI * clamp(t / 0.35)), hold: 1 - ease(clamp((t - 0.4) / 0.7)) }
  }
  if (seconds >= liftTime) return { crouch: 0, hands: low, hold: 0 }
  const s = (seconds - raisedAfter) / lift.dust
  return {
    crouch: 0,
    hands: reach * 0.63 + 0.05 * Math.sin(4 * Math.PI * s),
    hold: Math.sin(Math.PI * s) ** 0.5,
    brush: true,
  }
}
