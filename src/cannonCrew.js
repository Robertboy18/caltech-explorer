import { cannonDown, cannonLift, cannonPose, cannonStation } from './fleming'
import { liftTime } from './cannonTip'

// Who sets the fallen barrel back on its rest: the visitor at once, or a
// passing student after it has lain on the bricks for a minute.
export const patience = 60
// Highest palm positions above the bricks, for the beaver and for a
// student of average height.
const beaverReach = 1.68,
  studentReach = 1.76
// How far the visitor will step to take hold of the barrel.
const range = 2.2
const ease = (t) => t * t * (3 - 2 * t),
  clamp = (t) => Math.min(1, Math.max(0, t)),
  mix = (a, b, t) => a + (b - a) * t

// summon(station) calls a walker to a spot, as walkers().summon does.
export function cannonCrew(summon) {
  let hero, helper
  let retry = 0
  // The standing place the visitor can step straight to, on either side.
  function place(p, blocked) {
    const reachable = (spot) => {
      const gap = Math.hypot(spot.x - p.x, spot.z - p.z),
        n = Math.ceil(gap / 0.2)
      if (gap > range) return false
      for (let i = 1; i <= n; i++)
        if (blocked(p.x + ((spot.x - p.x) * i) / n, p.z + ((spot.z - p.z) * i) / n)) return false
      return true
    }
    const near = cannonStation(p.x, p.z)
    if (reachable(near)) return near
    const far = cannonStation(p.x, p.z, near)
    if (reachable(far)) return far
  }
  return {
    get busy() {
      return !!hero
    },
    get active() {
      return !!(hero || helper)
    },
    // The visitor can lift when on foot beside the fallen barrel, unless
    // a student is already in position.
    offer(p, blocked) {
      if (hero || p.onCannon || helper?.ready || cannonDown() === undefined) return false
      return !!place(p, blocked)
    },
    start(p, blocked) {
      const spot = place(p, blocked)
      if (spot && cannonLift(beaverReach)) hero = { spot, x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, t: 0 }
    },
    // Advance whoever is lifting. onFoot is false once the visitor has
    // flown off, mounted a bike or gone indoors. Returns true while the
    // view needs redrawing.
    update(dt, p, onFoot) {
      const down = cannonDown()
      if (hero) {
        hero.t += dt
        // A map jump elsewhere ends the visitor's part. The barrel carries on.
        const moved = hero.at && Math.hypot(p.x - hero.at[0], p.z - hero.at[1]) > 0.5
        const pose = onFoot && !moved && cannonPose()
        if (pose) {
          // Step into place and turn to face the barrel, then hold there.
          const { spot } = hero,
            k = ease(clamp(hero.t / 0.55)),
            aim = Math.atan2(spot.face[0], -spot.face[1]),
            turn = Math.atan2(Math.sin(aim - hero.yaw), Math.cos(aim - hero.yaw))
          p.x = mix(hero.x, spot.x, k)
          p.z = mix(hero.z, spot.z, k)
          p.yaw = hero.yaw + turn * k
          // Swing the camera round to the open side for the lift, then back.
          const view = k * ease(clamp((liftTime - hero.t) / 0.7))
          p.pitch = mix(hero.pitch, -0.12, view)
          p.orbit = -spot.side * 0.9 * view
          p.lift = pose
          hero.at = [p.x, p.z]
        } else {
          p.lift = undefined
          p.orbit = 0
          hero = undefined
        }
      }
      if (helper?.stage === 'back') helper = undefined
      if (helper) {
        if (helper.lifting) {
          const pose = cannonPose()
          if (pose) helper.pose = pose
          else {
            helper.leave()
            helper = undefined
          }
        } else if (down === undefined) {
          // The visitor got there first.
          helper.leave()
          helper = undefined
          // A student in place waits for a visitor to climb down first.
        } else if (helper.ready && !p.onCannon) helper.lifting = cannonLift(studentReach * helper.size)
      } else if (!hero && down >= patience && (retry -= dt) <= 0) {
        helper = summon((x, z) => cannonStation(x, z, p))
        retry = helper ? 0 : 5
      }
      return !!(hero || helper)
    },
  }
}
