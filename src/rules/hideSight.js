// Whether a seeker could see any part of a hider. This stub sends everyone in
// range; the baked occluder grid replaces it.
import { sightRange } from './hide.js'

/**
 * @param {object} data  parsed rooms/hideSight.json
 * @returns {(areaId: string, from: {x: number, y: number, z: number, crouch?: boolean},
 *   to: {x: number, y: number, z: number, yaw: number, crouch?: boolean}) => boolean}
 *   `from` and `to` are feet positions, as room poses are.
 */
export function sightOf(data) {
  void data
  return (areaId, from, to) => Math.hypot(to.x - from.x, to.z - from.z) <= sightRange
}
