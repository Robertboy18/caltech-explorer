// The free kickaround on the pitches: the balls, how they are kicked, and what
// is seen and heard. main.js only has to wire this up.
import { soccerPlay } from './soccerPlay'
import { kickControls } from './kickControls'
import { kickHud } from './kickHud'
import { kickSounds } from '../audio/kickSounds'

/**
 * @param {object} scene
 * @param {(x:number,z:number)=>number} ground
 * @param {Element} hud
 * @param {Function} room see soccerPlay
 * @param {object} options `p`, `canKick` and `sprint` for kickControls, and
 *   `audio` for kickSounds
 */
export function kickaround(scene, ground, hud, room, { p, canKick, sprint, audio }) {
  const sound = kickSounds(audio)
  let controls
  const view = kickHud(hud, {
    press: () => controls.press(),
    release: () => controls.release(),
    abort: () => controls.abort(),
    pass: () => controls.pass(),
  }, sound.goal)
  const soccer = soccerPlay(scene, ground, view.board, room, (move) => {
    controls.kicked()
    sound.kick(Math.hypot(move.vx, move.vz))
  })
  controls = kickControls({ soccer, p, canKick, sprint, view })
  // Matches the media query that shows the Kick button.
  const touch = matchMedia('(pointer: coarse)')
  return {
    tick: soccer.tick,
    suspend: soccer.suspend,
    /** Whether a ball is there to be kicked, on a touch screen too. */
    inReach: (who) => Boolean(soccer.offer(who)),
    // On a touch screen that button kicks, and the prompt would only hide the ball.
    offer: (who, hard) => (touch.matches ? undefined : soccer.offer(who, hard)),
    down: controls.down,
    up: controls.up,
    cancel: controls.cancel,
    /** Call every frame, after tick. @returns whether the player needs drawing */
    frame: controls.tick,
  }
}
