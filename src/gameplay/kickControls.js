// Space, F and the touch buttons turned into kicks, and the leg that swings.
import { kickVelocity, passVelocity } from './soccer'

// A press shorter than this is a tap. Held this long, a kick is at full power.
const tapFor = 150, fullAfter = 750
const swing = 350
// How close a ball is before the touch buttons, and the charge bar, appear. The
// buttons stay a moment after it has gone, so they do not blink in a dribble.
const buttonRange = 5, linger = 1000, barRange = 8

export const chargeFor = (held) => Math.max(0, Math.min(1, (held - tapFor) / (fullAfter - tapFor)))

/**
 * @param {object} options
 * @param {{kick:Function, cancel:Function, trap:Function, nearest:Function}} options.soccer
 * @param {{yaw:number, pitch:number, kick?:number}} options.p the player
 * @param {()=>boolean} options.canKick on foot with nothing else going on
 * @param {()=>boolean} options.sprint
 * @param {{charge(value:number|null):void, pad(visible:boolean):void}} options.view
 */
export function kickControls({ soccer, p, canKick, sprint, view, clock = () => performance.now() }) {
  let since = null, swung = null, seen = -Infinity

  function drop() {
    since = null
    soccer.trap(false)
    view.charge(null)
  }
  function press() {
    if (since !== null || !canKick()) return
    since = clock()
    soccer.trap(true)
  }
  function release() {
    if (since === null) return
    const charge = chargeFor(clock() - since)
    drop()
    if (canKick()) soccer.kick(p, () => kickVelocity(p.yaw, p.pitch, sprint(), charge))
  }
  function pass() {
    if (!canKick()) return
    drop()
    soccer.kick(p, (velocity = { x: 0, z: 0 }) =>
      passVelocity(p.yaw, velocity.x * Math.sin(p.yaw) - velocity.z * Math.cos(p.yaw)))
  }
  function cancel() {
    drop()
    soccer.cancel()
  }

  return {
    press, release, pass, cancel,
    /** A button let go of without meaning it. */
    abort: drop,
    down(code, repeat) {
      if (repeat) return
      if (code === 'Space') press()
      else if (code === 'KeyF') pass()
    },
    /** @param live false when something else has taken the keyboard */
    up(code, live = true) {
      if (code !== 'Space') return
      if (live) release()
      else drop()
    },
    kicked() {
      swung = clock()
    },
    /** @returns whether the player needs drawing again */
    tick() {
      const live = canKick()
      if (!live) cancel()
      const held = since === null ? 0 : clock() - since
      const near = soccer.nearest(p)
      view.charge(held > tapFor && near < barRange ? chargeFor(held) : null)
      if (near <= buttonRange) seen = clock()
      view.pad(live && (since !== null || clock() - seen < linger))
      if (swung === null) return false
      const t = (clock() - swung) / swing
      p.kick = t < 1 ? t : undefined
      if (t >= 1) swung = null
      return true
    },
  }
}
