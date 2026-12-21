import { environment, changeEnvironment } from './clock.js'
import { initMotion, advanceMotion, talkTo } from './motion.js'
import { createObjects, objectAction, tickObjects, releaseObjects } from './objects.js'
import {
  createActivities,
  activityAction,
  tickActivities,
  releaseActivities,
} from './activities.js'

export function createWorld(wall) {
  return {
    ...environment(wall),
    motion: initMotion(),
    objects: createObjects(),
    activities: createActivities(),
  }
}

export function releaseWorld(s, p, now, explicit) {
  releaseObjects(s, p, now, explicit)
  releaseActivities(s, p, now)
  talkTo(s, p, null, now)
  if (explicit) delete s.world.motion.falls[p.id]
}

export function worldCommand(s, p, msg, now, wall) {
  if (msg.type === 'environment')
    return s.host === p.id && changeEnvironment(s.world, msg, now, wall)
  if (msg.type === 'activity') return activityAction(s, p, msg, now)
  if (msg.type === 'talk') return talkTo(s, p, msg.student, now)
  return objectAction(s, p, msg, now)
}

export function advanceWorld(s, now) {
  const motion = advanceMotion(s, now)
  const objects = tickObjects(s, now)
  const activities = tickActivities(s, now)
  return motion || objects || activities
}
