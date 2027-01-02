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
//   room:   match.sync(world, id, players), match.frame(msg), match.clear(),
//           if (match.notice(text)) handled; match.running() while I play in one
import { soloHost } from './solo.js'
import { sharedMatch } from './shared.js'
import { loadMatch } from './save.js'
import { goneBeyond, outsideBy, pitchNear } from './area.js'
import { setupFlow } from './setupFlow.js'
import { matchView } from './view.js'
import { matchFigures } from './figures.js'
import { matchCamera } from './camera.js'
import { matchHud } from './hud.js'
import { matchSetup } from './setup.js'
import { matchControls } from './controls.js'
import { matchSound } from './sound.js'
import { matchBody } from './body.js'
import { matchMovement, running } from './movement.js'
import { passerBy } from './passing.js'
import { binCue } from './hudText.js'

// How near a pitch a match is offered, how long before a solo match waits for
// its player, and how far off the court someone has stopped watching it.
const offerWithin = 20, patience = 4000, strayed = 60
// Further than this, the player is teleported properly rather than moved.
const stride = 30
// Keys that play the match, and ones that would leave or upset it.
const playKeys = ['Space', 'KeyF', 'KeyR', 'KeyQ', 'KeyC']
const swallowed = ['Digit1', 'Digit2', 'Digit3', 'KeyP', 'KeyG']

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
 *   social), if any; jump() is called after moving the player. shared.js uses
 *   its football, send, now and drawn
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

  // The match I play or watch.
  let host = null, shown = null, watching = false
  let canPlay = true, follow = false
  // Since when the player has been unable to play, their last place, which way
  // they ran and the tick last drawn.
  let goneSince = null, before = null, ran = null, drawn = ''

  const onFoot = () => modeIs(0) && canPlay
  // A watcher may stand anywhere; a player has to stay about the court.
  const gone = () => !canPlay || (!watching && outsideBy(shown.court, p.x, p.z) > goneBeyond)
  // A mouse captured for looking about cannot press the match's buttons.
  const freeMouse = () => doc?.exitPointerLock?.()
  const inRoom = () => host?.kind === 'room'

  const screen = makeView(scene, ground)
  const figures = makeFigures(scene, ground)
  const camera = makeCamera(ground)
  const sound = makeSound()
  const body = matchBody(p)
  // A room can put someone in a match with no press of theirs, which the
  // browser needs before it will make a sound.
  const hear = () => {
    if (inRoom()) sound.unlock()
  }
  const controls = makeControls({
    root,
    act: (action) => (hear(), host?.act(action) ?? false),
    aim: () => ran ?? p.yaw,
  })
  const hud = makeHud(root, {
    resume, restart, quit: leave,
    menu: () => host?.pause('menu', true),
    camera: () => (follow = !follow),
    mute: () => sound.setMuted(!sound.muted),
  })
  const cards = makeSetup(root)
  const movement = matchMovement({
    p, keys, modeIs, camera, body,
    charge: () => controls.charge(),
    now: () => ({ shown, seen: shown ?? passer.view, host, watching, follow, gone }),
    stopWatching: () => leave(),
  })

  // A teleport lets go of every key and the stick, so someone already on foot
  // close by is only moved.
  function place({ x, z, yaw }) {
    if (modeIs(0) && canPlay && Math.hypot(x - p.x, z - p.z) <= stride) Object.assign(p, { x, z, yaw })
    else visit({ x, z, yaw, pitch: 0, room: '' })
    room?.()?.jump?.()
    before = null
  }

  const pose = () => (shown && gone() ? null : { x: p.x, z: p.z, yaw: p.yaw })

  const shared = sharedMatch({
    room: () => room?.(),
    root,
    p,
    // Asked before there is a match on the screen as well.
    pose: () => (canPlay && !modeIs(1) && !(shown && gone()) ? { x: p.x, z: p.z, yaw: p.yaw } : null),
    canPlay: () => canPlay && !modeIs(1),
    place,
    soloActive: () => host?.kind === 'solo',
    leaveSolo: () => leave(),
    unlock: () => {
      freeMouse()
      sound.unlock()
    },
  })

  const passer = passerBy({
    shared, draw,
    hide: () => {
      soccer?.suspend(null)
      screen.hide()
      figures.hide()
    },
  })

  const flow = setupFlow({
    cards, shared, p, settings, storage, open, freeMouse,
    room: () => room?.(),
    active: () => host !== null,
  })

  // Ready for a match just put on the screen.
  function fresh() {
    follow = false
    goneSince = before = ran = null
    body.reset()
    drawn = ''
    flow.forget()
    freeMouse()
  }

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
    fresh()
    sound.unlock()
    controls.show()
  }

  /** The pitch a match could be started at from here, else -1. */
  const startable = () => (!host && onFoot() ? pitchNear(p.x, p.z, offerWithin) : -1)

  function resume() {
    if (!host) return
    if (inRoom()) return host.pause('menu', false)
    // Also for someone who walked off while the menu was up.
    const away = host.paused === 'away' || (host.paused === 'menu' && Boolean(shown) && gone())
    host.pause('menu', false)
    host.pause('away', false)
    goneSince = null
    if (away) host.returnToPlace()
  }

  function restart() {
    if (!host) return
    if (inRoom()) return shared.rematch()
    body.reset()
    goneSince = null
    host.restart()
  }

  // Take the match off the screen.
  function clearScreen() {
    host = shown = null
    watching = false
    body.reset()
    soccer?.suspend(null)
    for (const part of [screen, figures, hud, controls]) part.hide()
    sound.stop()
    camera.reset()
  }

  function leave() {
    cards.close()
    if (!host) return
    if (inRoom()) {
      host.pause('menu', false)
      shared.leave()
    } else host.leave()
    clearScreen()
  }

  // Put the room's match up, or take it down, as my part in it changes.
  function follows() {
    if (host?.kind === 'solo') return
    const role = shared.role()
    if (!role) {
      // Held over a dropped link, the match stays up as it was.
      if (host && !shared.holding()) clearScreen()
      return
    }
    const next = shared.host
    if (host === next && watching === (role === 'watch')) return
    if (host !== next) {
      next.pause('menu', false)
      fresh()
      passer.forget()
    }
    host = next
    watching = role === 'watch'
    shown = null
    if (watching) controls.hide()
    else controls.show()
  }

  // Which way the player is running, for aiming a press.
  function track(dt) {
    const dx = before ? p.x - before.x : 0, dz = before ? p.z - before.z : 0
    const moved = Math.hypot(dx, dz)
    ran = dt && moved / dt > 0.5 && moved / dt < 15 ? Math.atan2(dx, -dz) : null
    before = { x: p.x, z: p.z }
  }

  // A solo match stops for a player who has gone, and once it is over it ends.
  // Returns whether it has. In a room the room decides.
  function awayFor(now) {
    const over = shown?.phase === 'fulltime'
    if (!shown || !(over || running.includes(shown.phase)) || !gone()) goneSince = null
    else if (now - (goneSince ??= now) >= patience) {
      if (!over) host.pause('away', true)
      else leave()
    }
    return !host
  }

  function draw(view, dt) {
    soccer?.suspend(view.court.pitch)
    screen.draw(view, dt)
    figures.draw(view, cam, dt)
  }

  function cueFor(view, now, dt) {
    const own = body.update(view, now, dt)
    if (inRoom() && shared.holding()) return 'Reconnecting to the room'
    if (view.waiting) return 'Waiting for the room'
    return view.pending ? 'Taking your place\u2026' : binCue(view) || own
  }

  function tick(now, dt, active) {
    const could = canPlay
    canPlay = active
    flow.tidy(could, canPlay)
    shared.tick(dt)
    if (watching && shown && outsideBy(shown.court, p.x, p.z) > strayed) leave()
    follows()
    if (!host) return passer.tick(now, dt)
    if (!inRoom() && awayFor(now)) return true
    track(dt)
    // Held over a dropped link, when there is no room clock, it stands still.
    const view = inRoom() && shared.holding() ? shown : host.view(now, watching)
    if (!view) return false
    shown = view
    controls.tick(shown)
    draw(shown, dt)
    sound.update(shown)
    const cue = cueFor(shown, now, dt)
    hud.update(shown, {
      charge: controls.charge(), muted: sound.muted, follow, cue,
      room: inRoom() ? { watching, organiser: shared.organiser() } : null,
    })
    // A moving match is drawn every frame: it moves between ticks too.
    const key = `${shown.id}/${shown.tick}/${shown.paused}`
    const changed = (!shown.paused && running.includes(shown.phase)) || key !== drawn || body.moving
    drawn = key
    return changed
  }

  function key(e) {
    if (cards.isOpen && cards.key(e)) return true
    if (!host) {
      if (e.code !== 'KeyG' || e.repeat || startable() < 0) return false
      flow.setup()
      return true
    }
    if (!canPlay) return false
    hear()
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
    // A watcher has no match to play.
    if (watching) return false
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
    if (!host) return cards.isOpen || startable() < 0 ? undefined : ['Play a match', flow.setup]
    if (host.paused) return ['Resume match', resume]
    if (shown?.phase !== 'fulltime' || gone()) return undefined
    if (!inRoom()) return ['Play again', restart]
    if (!watching && shared.organiser()) return ['Rematch', restart]
  }

  // After a reload, offer the match that was being played.
  const saved = loadMatch(storage, clock())
  if (saved) flow.offerSaved(saved)

  return {
    ...movement,
    get active() {
      return host !== null
    },
    get musicActivity() {
      return !watching && shown?.me >= 0 && running.includes(shown.phase) ? 'soccer' : null
    },
    tick,
    key,
    keyup(e) {
      if (host && playKeys.includes(e.code)) controls.up(e.code)
    },
    offer,
    setup: flow.setup,
    camera(view, dt) {
      if (movement.ownsCamera()) camera.update(view, shown, dt, p)
    },
    /** Whether frames are showing a moving match, for Auto quality. */
    busy: () => Boolean(shown) && !shown.paused && running.includes(shown.phase),
    cancelHold: () => controls.cancel(),
    leave,
    /** My part in the room's match: 'play', 'watch' or null. */
    role: () => shared.role(),
    reveal: () => shared.reveal(),
    /** Whether I am playing in a room's match, which a jump would cost the ball. */
    running: () => inRoom() && !watching && Boolean(shown) && running.includes(shown.phase),
    sync: (world, id, players) => shared.sync(world, id, players),
    frame: (msg) => shared.frame(msg),
    notice: (text) => shared.notice(text),
    /** The room has gone; `rejoining` if it may come back. */
    clear(rejoining) {
      shared.clear(rejoining)
      if (inRoom() && !shared.holding()) clearScreen()
      passer.drop()
    },
  }
}
