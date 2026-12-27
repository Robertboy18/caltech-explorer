// A match on the screen. main.js knows only this module.
//
//   const match = matchPlay({ scene, ground, cam, p, keys, ... })
//   frame:  [f, s] = match.steer(f, s)
//           speed = match.speed(fast) ?? usual;  yaw = match.moveYaw() ?? p.yaw
//           walking: match.face(dx, dz); blocker: match.blocks(x, z)
//           after moving: match.constrain(p); if (match.tick(now, dt, canPlay())) drawn = null
//           people to walk round: match.people()
//           if match.ownsCamera(): no chase camera, then match.camera(cam, dt)
//   input:  if (match.key(e)) return;  match.keyup(e);  match.cancelHold()
import { SPEED } from '../match/config.js'
import { FLAGS } from '../match/wire.js'
import { toPitch, toWorld } from '../soccer.js'
import { soloHost } from './solo.js'
import { clearMatch, loadMatch } from './save.js'
import { goalBlocks, outsideBy, pitchNear } from './area.js'
import { matchView } from './view.js'
import { matchFigures } from './figures.js'
import { matchCamera } from './camera.js'
import { matchHud } from './hud.js'
import { matchSetup } from './setup.js'
import { matchControls } from './controls.js'
import { matchSound } from './sound.js'
import { matchBody } from './body.js'

const choiceKey = 'caltech.matchChoice'
const defaults = { pitch: 0, format: 3, level: 0, minutes: 3, walls: false, team: 0 }
// How near a pitch a match is offered, how far off the court is gone, and how
// long before a solo match waits for its player.
const offerWithin = 20, goneBeyond = 25, patience = 4000
// Further than this, the player is teleported properly rather than moved.
const stride = 30
// Keys that play the match, and ones that would leave or upset it.
const playKeys = ['Space', 'KeyF', 'KeyR', 'KeyQ', 'KeyC']
const swallowed = ['Digit1', 'Digit2', 'Digit3', 'KeyP', 'KeyG']
const running = ['countdown', 'restart', 'live', 'goal', 'halftime', 'shootout']

function stored(name) {
  try {
    return globalThis[name]
  } catch {
    return undefined
  }
}

/**
 * @param {object} options
 * @param {object} options.scene  three.js scene
 * @param {(x:number, z:number)=>number} options.ground
 * @param {object} options.cam  the camera
 * @param {{x:number, z:number, yaw:number, pitch:number, kick?:number, tilt?:number}} options.p
 * @param {Record<string, boolean>} options.keys  held keys by code
 * @param {()=>({jump?():void}|undefined)} options.room  the joined room (main's
 *   social), if any; jump() is called after moving the player
 * @param {(at:{x:number, z:number, yaw:number, pitch:number, room:''})=>void} options.visit
 *   teleport: close dialogs, leave interiors and carts, walk
 * @param {{suspend(pitch:number|null):void}} [options.soccer]  the kickaround
 * @param {(mode:number)=>boolean} options.modeIs  0 walk, 1 fly, 2 ride
 * @param {(text:string)=>void} options.notice
 * @param {object} [parts]  stand-ins for the screen modules, `storage` (the
 *   saved match), `settings` (the last choice), `doc`, `win`, `clock` and
 *   `root`, the element the cards go in
 */
export function matchPlay({
  scene, ground, cam, p, keys, room, visit, soccer, modeIs, notice,
}, parts = {}) {
  const {
    view: makeView = matchView, figures: makeFigures = matchFigures, camera: makeCamera = matchCamera,
    hud: makeHud = matchHud, setup: makeSetup = matchSetup, controls: makeControls = matchControls,
    sound: makeSound = matchSound, root = globalThis.document?.querySelector('#hud'),
    storage = stored('sessionStorage'), settings = stored('localStorage'),
    doc = globalThis.document, win, clock = () => Date.now(),
  } = parts

  let host = null, shown = null, canPlay = true, follow = false
  // Since when the player has been unable to play, their last place, which way
  // they ran and the tick last drawn.
  let goneSince = null, before = null, ran = null, drawn = ''
  // The saved match the card up is offering, and one whose card was put away
  // until the player can play again.
  let offered = null, aside = null

  const onFoot = () => modeIs(0) && canPlay
  const gone = () => !canPlay || outsideBy(shown.court, p.x, p.z) > goneBeyond
  // A mouse captured for looking about cannot press the match's buttons.
  const freeMouse = () => doc?.exitPointerLock?.()
  const axis = (on, off) => Number(Boolean(keys[on])) - Number(Boolean(keys[off]))

  const screen = makeView(scene, ground)
  const figures = makeFigures(scene, ground)
  const camera = makeCamera(ground)
  const sound = makeSound()
  const body = matchBody(p)
  const controls = makeControls({
    root,
    act: (action) => host?.act(action) ?? false,
    aim: () => ran ?? p.yaw,
  })
  const hud = makeHud(root, {
    resume, restart, quit: leave,
    menu: () => host?.pause('menu', true),
    camera: () => (follow = !follow),
    mute: () => sound.setMuted(!sound.muted),
  })
  const cards = makeSetup(root)

  // A teleport lets go of every key and the stick, so someone already on foot
  // close by is only moved.
  function place({ x, z, yaw }) {
    if (modeIs(0) && canPlay && Math.hypot(x - p.x, z - p.z) <= stride) Object.assign(p, { x, z, yaw })
    else visit({ x, z, yaw, pitch: 0, room: '' })
    room?.()?.jump?.()
    before = null
  }

  const pose = () => (shown && gone() ? null : { x: p.x, z: p.z, yaw: p.yaw })

  function open(options) {
    try {
      host = soloHost({ pose, place, storage, doc, win, clock, ...options })
      host.start()
    } catch {
      host?.leave()
      host = null
      notice('The match could not be started.')
      return
    }
    follow = false
    goneSince = before = ran = aside = null
    body.reset()
    drawn = ''
    cards.close()
    freeMouse()
    sound.unlock()
    controls.show()
  }

  function begin(choice) {
    try {
      settings?.setItem(choiceKey, JSON.stringify(choice))
    } catch { /* The choice is kept for this match only. */ }
    open({ choice })
  }

  function lastChoice(pitch) {
    try {
      return { ...defaults, ...JSON.parse(settings.getItem(choiceKey)), pitch }
    } catch {
      return { ...defaults, pitch }
    }
  }

  /** The pitch a match could be started at from here, else -1. */
  const startable = () => (!host && onFoot() ? pitchNear(p.x, p.z, offerWithin) : -1)

  /** Show the setup card. Away from a pitch it offers the nearest. */
  function setup() {
    if (host) return
    const near = pitchNear(p.x, p.z, Infinity)
    freeMouse()
    offered = aside = null
    cards.open(lastChoice(near), { start: begin, close: () => cards.close(), inRoom: Boolean(room?.()) })
  }

  function resume() {
    if (!host) return
    // Also for someone who walked off while the menu was up.
    const away = host.paused === 'away' || (host.paused === 'menu' && Boolean(shown) && gone())
    host.pause('menu', false)
    host.pause('away', false)
    goneSince = null
    if (away) host.returnToPlace()
  }

  function restart() {
    if (!host) return
    body.reset()
    goneSince = null
    host.restart()
  }

  function leave() {
    cards.close()
    if (!host) return
    host.leave()
    host = shown = null
    body.reset()
    soccer?.suspend(null)
    for (const part of [screen, figures, hud, controls]) part.hide()
    sound.stop()
    camera.reset()
  }

  // Which way the player is running, for aiming a press.
  function track(dt) {
    const dx = before ? p.x - before.x : 0, dz = before ? p.z - before.z : 0
    const moved = Math.hypot(dx, dz)
    ran = dt && moved / dt > 0.5 && moved / dt < 15 ? Math.atan2(dx, -dz) : null
    before = { x: p.x, z: p.z }
  }

  function offerSaved(saved) {
    offered = saved
    cards.offerResume(saved, {
      resume: () => {
        if (!host) open({ state: saved })
      },
      dismiss: () => {
        clearMatch(storage)
        cards.close()
      },
    })
  }

  // A card goes when the player stops being able to play, as in photo mode or
  // indoors, where it would sit unseen and still take Enter and Escape.
  function tidyCards(could) {
    if (could && !canPlay && cards.isOpen) {
      cards.close()
      aside = offered
    } else if (canPlay && aside) {
      offerSaved(aside)
      aside = null
    }
  }

  // A match stops for a player who has gone, and once it is over it ends.
  // Returns whether it has.
  function awayFor(now) {
    const over = shown?.phase === 'fulltime'
    if (!shown || !(over || running.includes(shown.phase)) || !gone()) goneSince = null
    else if (now - (goneSince ??= now) >= patience) {
      if (!over) host.pause('away', true)
      else leave()
    }
    return !host
  }

  function tick(now, dt, active) {
    const could = canPlay
    canPlay = active
    tidyCards(could)
    if (!host) return false
    if (awayFor(now)) return true
    track(dt)
    shown = host.view(now)
    soccer?.suspend(shown.court.pitch)
    controls.tick(shown)
    screen.draw(shown, dt)
    figures.draw(shown, cam, dt)
    sound.update(shown)
    const cue = body.update(shown, now, dt)
    hud.update(shown, { charge: controls.charge(), muted: sound.muted, follow, cue })
    // A moving match is drawn every frame: it moves between ticks too.
    const key = `${shown.id}/${shown.tick}/${shown.paused}`
    const changed = (!shown.paused && running.includes(shown.phase)) || key !== drawn || body.moving
    drawn = key
    return changed
  }

  const ownsCamera = () => Boolean(host && shown) && !follow && modeIs(0) && !gone() &&
    camera.yaw(shown) !== null

  function speed(fast) {
    if (!shown || !modeIs(0) || !running.includes(shown.phase) || shown.paused === 'away') return null
    // Paused, the player stands, until they have gone off to do something else.
    if (shown.paused === 'menu') return gone() ? null : 0
    const mine = shown.players[shown.me]
    if (!mine) return null
    if (mine.lunge) return SPEED.sprint
    let pace = fast ? (shown.owner === shown.me ? SPEED.carry : SPEED.sprint) : SPEED.jog
    if (controls.charge() !== null) pace *= SPEED.charging
    if (mine.flags & (FLAGS.stunned | FLAGS.off)) pace *= SPEED.stunned
    return pace
  }

  // Under the match camera the arrows move as well. A diagonal is no faster than
  // straight ahead: the sim takes the ball from anyone quicker than a sprint.
  function steer(f, s) {
    if (speed(false) === null) return [f, s]
    const framed = ownsCamera()
    if (framed) {
      f += axis('ArrowUp', 'ArrowDown')
      s += axis('ArrowRight', 'ArrowLeft')
    }
    ;[f, s] = body.steer(shown, f, s, framed ? camera.yaw(shown) : p.yaw, framed && !shown.paused)
    const over = Math.hypot(f, s)
    return over > 1 ? [f / over, s / over] : [f, s]
  }

  // With the camera fixed, running is what turns the player.
  function face(dx, dz) {
    if ((dx || dz) && ownsCamera() && !shown.paused) p.yaw = Math.atan2(dx, -dz)
  }

  function key(e) {
    if (cards.isOpen && cards.key(e)) return true
    if (!host) {
      if (e.code !== 'KeyG' || e.repeat || startable() < 0) return false
      setup()
      return true
    }
    if (!canPlay) return false
    if (e.code === 'Escape') {
      if (e.repeat) return true
      if (host.paused) resume()
      else host.pause('menu', true)
      return true
    }
    // On a bike the keys are the bike's, including the way back to walking.
    if (!modeIs(0)) return false
    if (e.code === 'KeyV') {
      if (!shown || camera.yaw(shown) === null) return false
      if (!e.repeat) follow = !follow
      return true
    }
    if (swallowed.includes(e.code)) {
      e.preventDefault?.()
      return true
    }
    if (!playKeys.includes(e.code)) return false
    e.preventDefault?.()
    if (!host.paused) controls.down(e.code, e.repeat)
    return true
  }

  function offer() {
    if (!host) return cards.isOpen || startable() < 0 ? undefined : ['Play a match', setup]
    if (host.paused) return ['Resume match', resume]
    if (shown?.phase === 'fulltime' && !gone()) return ['Play again', restart]
  }

  // After a reload, offer the match that was being played.
  const saved = loadMatch(storage, clock())
  if (saved) offerSaved(saved)

  return {
    get active() {
      return host !== null
    },
    tick,
    key,
    keyup(e) {
      if (host && playKeys.includes(e.code)) controls.up(e.code)
    },
    offer,
    setup,
    /** Metres a second the player should move, or null to leave it alone. */
    speed,
    /** Forward and sideways input, -1..1, as a match takes them. */
    steer,
    /** Turn the player toward a step of dx, dz under the match camera. */
    face,
    /** The campus yaw movement is relative to under the match camera, else null. */
    moveYaw: () => (ownsCamera() ? camera.yaw(shown) : null),
    /** Hold the player out of the gap at a restart that is not theirs. */
    constrain(who) {
      if (!shown || shown.phase !== 'restart' || shown.paused || gone()) return
      const [u, v] = toPitch(shown.court.pitch, who.x, who.z)
      const [cu, cv] = host.constrain(u, v)
      if (cu === u && cv === v) return
      const [x, z] = toWorld(shown.court.pitch, cu, cv)
      Object.assign(who, { x, z })
    },
    /** The CPU players, for walking round. */
    people() {
      if (!shown) return []
      return shown.players.filter((q) => q.human === null && !(q.flags & FLAGS.off)).map((q) => {
        const [x, z] = toWorld(shown.court.pitch, q.u, q.v)
        return { x, z }
      })
    },
    blocks: (x, z) => Boolean(shown) && goalBlocks(shown.court, x, z),
    camera(view, dt) {
      if (ownsCamera()) camera.update(view, shown, dt, p)
    },
    ownsCamera,
    /** Whether frames are showing a moving match, for Auto quality. */
    busy: () => Boolean(shown) && !shown.paused && running.includes(shown.phase),
    cancelHold: () => controls.cancel(),
    leave,
    // The room's side of a shared match arrives with online.js.
    frame() {},
    sync() {},
    clear() {},
  }
}
