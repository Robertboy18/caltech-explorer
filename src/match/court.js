// The court a match is played on. Its coordinates are the pitch coordinates of
// src/gameplay/soccer.js: u toward the goals, v across, from the centre spot.
import { FORMATS } from './config.js'
import { ballRadius } from '../gameplay/soccer.js'
import { pitches } from '../world/athletics/pitches.js'

/**
 * @typedef {object} Court  frozen measures in metres
 * @property {number} pitch  index into pitches
 * @property {2|3|5|'full'} format
 * @property {number} side  players per team, keeper included
 * @property {number} length  @property {number} width
 * @property {number} halfLength  the goal lines are at u = +-halfLength
 * @property {number} halfWidth  the touchlines are at v = +-halfWidth
 * @property {number} goalHalf  the posts are at v = +-goalHalf
 * @property {number} goalHeight  the crossbar
 * @property {number} netDepth
 * @property {number} boxDepth  from the goal line
 * @property {number} boxHalf  the box reaches v = +-boxHalf
 * @property {number} circle  centre circle radius
 * @property {number} spot  penalty spot distance from the goal line
 * @property {number} gap  how far opponents stand from a restart
 */

/** @returns {Court} */
export function court(pitch, format = 3) {
  if (!Object.hasOwn(FORMATS, format)) throw Error('Unknown match format: ' + format)
  if (!pitches[pitch]) throw Error('Unknown pitch: ' + pitch)
  const { goalWidth, length: fixedLength, width: fixedWidth, ...rest } = FORMATS[format]
  const [, , , pitchLength, pitchWidth] = pitches[pitch]
  const length = fixedLength ?? pitchLength, width = fixedWidth ?? pitchWidth
  return Object.freeze({
    pitch, format, ...rest, length, width,
    halfLength: length / 2, halfWidth: width / 2, goalHalf: goalWidth / 2,
  })
}

/** The campus yaw a player looks along, as a unit [fu, fv] on the court. */
export function faceFromYaw(pitch, yaw) {
  const turn = yaw - pitches[pitch][2]
  return [Math.sin(turn), -Math.cos(turn)]
}

/** The campus yaw, in (-PI, PI], that looks along [fu, fv]. */
export function yawFromFace(pitch, fu, fv) {
  const yaw = Math.atan2(fu, -fv) + pitches[pitch][2]
  return Math.atan2(Math.sin(yaw), Math.cos(yaw))
}

/** Whether a point is in the box at one end. end is the sign of u there. */
export function inBox(field, end, u, v) {
  const along = end * u
  return along >= field.halfLength - field.boxDepth && along <= field.halfLength + ballRadius &&
    Math.abs(v) <= field.boxHalf
}
