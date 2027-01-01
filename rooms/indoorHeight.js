import { spectatorHeight } from '../src/world/braun/braunSteps.js'
import { heightAt } from '../src/world/beckman/beckmanPlan.js'
import { cahillEyeHeight } from '../src/world/cahill/cahillPlan.js'
import { lectureHeight, lectureTiers } from '../src/world/lectures/lectureTiers.js'
import { ramoFloor } from '../src/world/baxter/ramoHouse.js'

// Resolve server-selected landings on the same treads as the client.
// Every flat room, even on an upper story, uses local zero.
export function indoorHeight(room, x, z) {
  if (room === '003') return spectatorHeight(x, z)
  if (room === '017') return cahillEyeHeight(x, z) - 1.66
  if (room === '091') return heightAt(x, z)
  if (room === 'ramo') return ramoFloor(x, z)
  return Object.hasOwn(lectureTiers, room) ? lectureHeight(room, x, z) : 0
}
