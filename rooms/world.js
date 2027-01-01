import { newMatch, touchBall } from '../src/gameplay/soccer.js'
import { environment, changeEnvironment, worldHour } from './clock.js'
import { recruit, releaseBuddy } from './buddies.js'
import { initMotion, advanceMotion, talkTo, studentPosition } from './motion.js'
import { createObjects, objectAction, tickObjects, releaseObjects } from './objects.js'
import {
  createActivities,
  activityAction,
  tickActivities,
  releaseActivities,
} from './activities.js'
import { releaseMatch, refusesBall } from './match.js'

export function createWorld(wall) {
  const opened = environment(wall)
  return {
    ...opened,
    motion: initMotion(worldHour(opened, 0)),
    objects: createObjects(),
    activities: createActivities(),
    soccer: newMatch(),
    // The shared soccer match, if one is on (rooms/match.js).
    football: null,
  }
}

/** Give up a cart, or a ride in one. A driver takes their passenger with them. */
export function disembark(s, id) {
  const cart = s.carts.find((c) => c.driver === id || c.passenger === id)
  if (!cart) return false
  for (const p of s.players) if (p.id === id || p.id === cart.passenger) p.exiting = true
  if (cart.driver === id) {
    cart.driver = null
    cart.to = undefined
  }
  cart.passenger = null
  return true
}

export function releaseWorld(s, p, now, explicit) {
  releaseObjects(s, p, now, explicit)
  releaseActivities(s, p, now)
  releaseMatch(s, p, now, explicit)
  talkTo(s, p, null, now)
  if (explicit) releaseBuddy(s.world.motion, p.id, now)
  if (explicit) delete s.world.motion.falls[p.id]
}

export function worldCommand(s, p, msg, now, wall) {
  if (msg.type === 'environment')
    return s.host === p.id && changeEnvironment(s.world, msg, now, wall)
  if (msg.type === 'activity') return activityAction(s, p, msg, now)
  if (msg.type === 'ball')
    return !refusesBall(s.world, msg.pitch) && touchBall(s.world, p.pose, msg, now)
  if (msg.type === 'buddy') {
    if (msg.student === null) return releaseBuddy(s.world.motion, p.id, now)
    if (!Number.isInteger(msg.student) || msg.student < 0) return false
    return recruit(s, p, msg.student, studentPosition(s.world.motion, msg.student, now), now)
  }
  if (msg.type === 'talk') return talkTo(s, p, msg.student, now)
  return objectAction(s, p, msg, now)
}

export function advanceWorld(s, now) {
  const motion = advanceMotion(s, now)
  const objects = tickObjects(s, now)
  const activities = tickActivities(s, now)
  return motion || objects || activities
}
