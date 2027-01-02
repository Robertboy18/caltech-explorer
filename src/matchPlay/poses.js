// How each CPU player looks this frame: kit, place, facing, gait, and the
// kick, throw, dive and fall poses. Times are view.tick, so poses stop with a
// paused match.
import { FLAGS } from '../match/wire.js'
import { toWorld } from '../gameplay/soccer.js'
import { newsReader } from './news.js'

/** Shirt colours by team: orange and navy, keepers lime and purple. */
export const kits = { field: [0xf47421, 0x1f3a78], keeper: [0x9bd13a, 0x7b3fb0] }
const shorts = { field: [0x252830, 0xe9e5da], keeper: [0x252830, 0x2c2338] }
const skins = [0x99583e, 0xe3a675, 0x633928, 0xf4c5a2, 0xbc7951]
const hairs = [0x261b18, 0x453125, 0xc79352, 0x161619, 0x6b4a32]

const strikes = ['shot', 'pass', 'lob', 'throw']
// Ticks a kick or throw lasts, a dive seen only as a flag, and how long a diver
// takes to get his arms out: a shot does not wait for a slow stretch.
const kickTicks = 21, diveTicks = 48, reachTicks = 4
// Steps per metre run, in radians of the gait, and the speed of a full stride.
const cadence = 3.5, striding = 3
// Further than this between frames is a new place.
const jump = 2
// Seconds to go down and to get up, and how far down a sliding tackle goes.
const drop = 0.25, rise = 0.35, sliding = 0.7
// A full sideways dive, in radians, reached with the target this far aside.
const stretch = 1.4, lunge = 1
// Figures beyond these are drawn simply, and without faces.
const detail = 22, faces = 20

// Hands in body units: up, and in front of the hips.
const overhead = { y: 1.95, z: 0.12 }, cradle = { y: 1.1, z: 0.36 }, wave = { y: 1.9, z: 0.1 }

const clamp = (x, least, most) => Math.max(least, Math.min(most, x))
const smooth = (x) => {
  const k = clamp(x, 0, 1)
  return k * k * (3 - 2 * k)
}

function look(p) {
  const kind = p.role === 'keeper' ? 'keeper' : 'field'
  return {
    slot: p.slot,
    // Steps of three, so nobody gets the jacket drawn over the kit.
    id: p.slot * 3, size: kind === 'keeper' ? 1.04 : 0.97 + (p.slot % 3) * 0.02,
    skin: skins[p.slot % skins.length], hair: hairs[(p.slot * 2) % hairs.length],
    shirt: kits[kind][p.team], pants: shorts[kind][p.team], long: p.slot % 3 === 2, pack: false,
  }
}

/** Where a figure is, and how its legs have been going. */
function stride(before, p, x, z) {
  if (!before) return { phase: p.slot * 1.3, gait: Math.min(1, p.speed / striding), moved: [0, 0] }
  const dx = x - before.x, dz = z - before.z, far = Math.hypot(dx, dz)
  if (far > jump) return { phase: before.phase, gait: 0, moved: [0, 0] }
  return { phase: before.phase + far * cadence, gait: Math.min(1, p.speed / striding), moved: [dx, dz] }
}

/**
 * A dive as it stands: which side (locked once known), how far through, and
 * the body's tilt and lift. A room sends only the flag, so the side is read
 * from the way the keeper moves and the time from its start.
 */
function diving(before, p, { tick, pitch, x, z, yaw, moved }) {
  if (!p.dive && !(p.flags & FLAGS.dive)) return { dive: null, roll: 0, lift: 0, up: 0 }
  const held = before?.dive ?? { from: tick, side: 0, amount: 0 }
  let { side, amount } = held
  if (!side) {
    const [tx, tz] = p.dive ? toWorld(pitch, p.dive.u, p.dive.v) : [x + moved[0], z + moved[1]]
    // Metres to the figure's own left.
    const aside = (tx - x) * Math.cos(yaw) - (tz - z) * Math.sin(yaw)
    if (Math.abs(aside) > (p.dive ? 0.15 : 0.02)) {
      side = Math.sign(aside)
      amount = p.dive ? Math.min(1, Math.abs(aside) / lunge) : 1
    }
  }
  const t = p.dive ? p.dive.t : (tick - held.from) / diveTicks
  const since = p.dive?.since ?? tick - held.from
  const up = t < 1 ? smooth((since + 1) / reachTicks) * (1 - smooth((t - 0.75) / 0.25)) : 0
  const height = p.dive?.h ?? 1
  const leap = side ? 0.25 + clamp((height - 0.5) / 2, 0, 0.6) : clamp(height - 1.2, 0, 0.5)
  return { dive: { from: held.from, side, amount }, roll: -side * amount * stretch * up, lift: leap * up, up }
}

function fallen(before, p, seconds) {
  const target = p.flags & FLAGS.stunned ? 1 : p.flags & FLAGS.slide ? sliding : 0
  const now = before?.fall ?? 0
  return now < target
    ? Math.min(target, now + seconds / drop)
    : Math.max(target, now - seconds / rise)
}

/** Arms and legs for what the figure is doing. */
function limbs(p, kick, up) {
  if (up > 0.1) return { palms: [overhead, overhead] }
  if (kick?.kind === 'throw') return { palms: [overhead, overhead] }
  if (kick) return { kick: kick.t }
  if (p.flags & FLAGS.holding) return { palms: [cradle, cradle] }
  if (p.flags & FLAGS.tackle) return { kick: 0.55 }
  if (p.flags & FLAGS.calling) return { palms: [undefined, wave] }
  return {}
}

function distances(eye, x, y, z, low) {
  if (low) return { distant: true, close: false }
  const range = eye ? Math.hypot(eye.x - x, (eye.y ?? y) - y - 1, eye.z - z) : 0
  return { distant: range > detail, close: range < faces }
}

/**
 * @param {(x:number, z:number)=>number} ground
 * @returns {(view:import('./viewState.js').ViewState,
 *   options?:{eye?:{x:number,y?:number,z:number}, low?:boolean}) =>
 *   {person:object, y:number, yaw:number, phase:number, close:boolean,
 *   fall:number, gait:number}[]} what walkerView is to draw
 */
export function figurePoser(ground) {
  const read = newsReader()
  let id = null, last = new Map()
  return (view, { eye, low = false } = {}) => {
    if (view.id !== id) [id, last] = [view.id, new Map()]
    const fresh = read(view).filter((e) => strikes.includes(e.kind))
    const { pitch } = view.court
    const [ox, oz] = toWorld(pitch, 0, 0)
    const next = new Map()
    const list = view.players.filter((p) => p.human === null && !(p.flags & FLAGS.off)).map((p) => {
      const before = last.get(p.slot)
      const [x, z] = toWorld(pitch, p.u, p.v)
      const [fx, fz] = toWorld(pitch, p.fu, p.fv)
      const yaw = Math.atan2(fx - ox, fz - oz)
      const seconds = before ? clamp(view.tick - before.tick, 0, 60) / 60 : 0
      const { phase, gait, moved } = stride(before, p, x, z)
      const struck = fresh.findLast((e) => e.slot === p.slot)
      const swing = struck ? { from: view.tick, kind: struck.kind } : before?.swing
      const t = swing ? (view.tick - swing.from) / kickTicks : 1
      const fall = fallen(before, p, seconds)
      const { dive, roll, lift, up } = diving(before, p, { tick: view.tick, pitch, x, z, yaw, moved })
      next.set(p.slot, { x, z, tick: view.tick, phase, fall, dive, swing: t < 1 ? swing : null })
      const y = ground(x, z) + lift
      const { distant, close } = distances(eye, x, y, z, low)
      const person = {
        ...look(p), X: x, Z: z, distant, roll, ...limbs(p, t < 1 ? { kind: swing.kind, t } : null, up),
      }
      return { person, y, yaw, phase, close, fall, gait: dive ? 0 : gait }
    })
    last = next
    return list
  }
}
