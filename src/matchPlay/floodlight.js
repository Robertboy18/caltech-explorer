import * as T from 'three'

const white = new T.Color(0xf2f6ff), turf = new T.Color(0x9aa48e)

/**
 * Night matches are played under lights: lift the sky light by how dark it is,
 * so the players and the ball can be read. Call after the sky has set it.
 * @param {T.HemisphereLight} sky
 * @param {number} night 0 by day, 1 in full dark
 */
export function floodlight(sky, night) {
  if (night <= 0) return
  sky.intensity += 1.8 * night
  sky.color.lerp(white, night)
  sky.groundColor.lerp(turf, night)
}
