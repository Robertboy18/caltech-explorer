// Everything written over a match (spec section 7): scoreboard and clock,
// banners, restart countdown, charge bar, corner buttons, the menu card and the
// full time card. None of it is a dialog, which would stop the frame. The body
// has class match-on while it shows.
import { el, keepKeys, pressable, show, write, attribute } from './cardDom.js'
import {
  KEYS, binText, boardClock, centreText, finalText, goalLine, restartKeys, restartText, restartTouch,
  resultText, rulingText, shootoutDots,
} from './hudText.js'
import './match.css'
import './cards.css'

// How long a ruling or a restart is called, in ticks, so it stops with the match.
const calledFor = 96, briefly = 60
// Full time takes the keys only after this long: a kick still being tapped out
// at the whistle must not start another match.
const settled = 60
// A tap is over before this much charge: no bar for it.
const showsAt = 0.15
const bodyClass = 'match-on'

/**
 * @typedef {object} HudActions  what the buttons call
 * @property {()=>void} menu  open the menu card, which pauses a solo match
 * @property {()=>void} resume  close it, or come back after being away
 * @property {()=>void} restart  also "Play again" at full time
 * @property {()=>void} quit  leave the match
 * @property {()=>void} camera  switch between the match and usual cameras, as V does
 * @property {()=>void} mute  toggle the match sounds
 *
 * In a room `state.room` is {watching, organiser}; restart asks for a rematch
 * and quit leaves the match or stops watching. Solo it is absent or null.
 */

// What leaving is called.
const leaving = (room) => (!room ? 'Quit match' : room.watching ? 'Stop watching' : 'Leave match')

function scoreboard(doc) {
  const orange = el(doc, 'span', { class: 'match-orange', text: 'Orange' })
  const navy = el(doc, 'span', { class: 'match-navy', text: 'Navy' })
  const score = el(doc, 'strong')
  const half = el(doc, 'span'), time = el(doc, 'span'), added = el(doc, 'span', { class: 'match-added' })
  const bin = el(doc, 'span', { class: 'match-bin' })
  const line = el(doc, 'p', { id: 'matchClock', class: 'match-clock' }, half, time, added, bin)
  // A shootout has no clock: the kicks go in its place.
  const first = el(doc, 'span', { class: 'match-orange-dots' }), second = el(doc, 'span', { class: 'match-navy-dots' })
  const kicks = el(doc, 'p', { id: 'matchKicks', class: 'match-clock', role: 'img' },
    first, el(doc, 'span', { text: 'Pens' }), second)
  kicks.hidden = true
  const node = el(doc, 'div', { id: 'matchBoard', class: 'glass', role: 'group', 'aria-label': 'Score' },
    el(doc, 'p', {}, orange, score, navy), line, kicks)
  return {
    node,
    update(view) {
      const clock = boardClock(view), dots = shootoutDots(view)
      write(score, `${view.score[0]} – ${view.score[1]}`)
      write(half, clock.half)
      write(time, clock.time)
      write(added, clock.added)
      write(bin, binText(view))
      show(line, !dots)
      show(kicks, Boolean(dots))
      if (!dots) return
      write(first, dots.orange)
      write(second, dots.navy)
      attribute(kicks, 'aria-label', dots.label)
    },
  }
}

// The banner is for eyes; a separate live region, never hidden, speaks it.
function banner(doc) {
  const title = el(doc, 'strong'), sub = el(doc, 'span')
  const node = el(doc, 'div', { id: 'matchBanner', 'aria-hidden': 'true' }, title, sub)
  const spoken = el(doc, 'p', { id: 'matchSpoken', class: 'match-unseen', role: 'status' })
  let id = null, heard = 0, called = null, card = null
  return {
    nodes: [node, spoken],
    update(view) {
      const newest = view.events.at(-1)?.n ?? 0
      // What a first or resumed view holds has already happened.
      if (view.id !== id) {
        id = view.id
        called = card = null
      } else {
        const fresh = view.events.filter((e) => e.n > heard)
        const ruling = rulingText(view, fresh)
        if (ruling && fresh.some((e) => e.kind === 'card')) card = ruling
        else if (ruling) called = { ...ruling, until: view.tick + (ruling.brief ? briefly : calledFor) }
      }
      heard = newest
      const over = view.paused || view.phase === 'fulltime'
      const held = centreText(view)
      // A card waits out a banner the phase holds up, and is then said in full.
      if (card && !held && !over) {
        called = { ...card, until: view.tick + calledFor }
        card = null
      }
      const text = over ? null : held ?? (called && view.tick < called.until ? called : null)
      show(node, Boolean(text))
      write(spoken, text ? [text.title, text.sub].filter(Boolean).join('. ') : '')
      if (!text) return
      attribute(node, 'data-team', String(text.team ?? ''))
      attribute(node, 'data-brief', String(Boolean(text.brief)))
      write(title, text.title)
      write(sub, text.sub)
    },
  }
}

function chargeBar(doc) {
  const fill = el(doc, 'i')
  const node = el(doc, 'div', {
    id: 'matchCharge', role: 'progressbar', 'aria-label': 'Kick power',
    'aria-valuemin': '0', 'aria-valuemax': '100',
  }, fill)
  return {
    node,
    update(charge) {
      const on = charge !== null && charge >= showsAt
      show(node, on)
      if (!on) return
      const percent = String(Math.round(charge * 100))
      if (node.getAttribute('aria-valuenow') === percent) return
      node.setAttribute('aria-valuenow', percent)
      fill.style.transform = `scaleX(${charge})`
    },
  }
}

function corner(doc, actions) {
  const button = (text, label, finish) => pressable(
    el(doc, 'button', { type: 'button', class: 'glass', text, 'aria-label': label }), { finish })
  const menu = button('Menu', 'Match menu', () => actions.menu())
  const camera = button('Camera', 'Camera: follow view', () => actions.camera())
  const mute = button('Mute', 'Mute match sounds', () => actions.mute())
  return {
    node: el(doc, 'div', { id: 'matchCorner' }, menu, camera, mute),
    update({ muted, follow, room }) {
      // A watcher has only the side-on view.
      show(camera, !room?.watching)
      write(mute, muted ? 'Muted' : 'Mute')
      attribute(mute, 'aria-pressed', String(muted))
      attribute(camera, 'aria-pressed', String(follow))
    },
  }
}

// The restart countdown, with the keys for one of mine.
function restartLine(doc) {
  const line = el(doc, 'span'), keys = el(doc, 'span', { class: 'match-keys' })
  // What a touch screen, which has no keys to name, still has to be told.
  const hint = el(doc, 'span', { class: 'match-touch' })
  const node = el(doc, 'p', { id: 'matchRestart', class: 'glass' }, line, keys, hint)
  return {
    node,
    update(view) {
      const text = view.paused ? '' : restartText(view)
      show(node, text !== '')
      write(line, text)
      const how = text && restartKeys(view)
      write(keys, how ? ` · ${how}` : '')
      const touch = text && restartTouch(view)
      write(hint, touch ? ` · ${touch}` : '')
    },
  }
}

// What a tackle or a call of mine came to.
function cueLine(doc) {
  const node = el(doc, 'p', { id: 'matchCue', class: 'glass', role: 'status' })
  node.hidden = true
  return {
    node,
    update(text) {
      show(node, Boolean(text))
      write(node, text || '')
    },
  }
}

// A card that takes the focus as it appears and gives it up as it goes.
function card(doc, id, label, ...content) {
  const node = keepKeys(el(doc, 'section', {
    id, class: 'glass match-card', role: 'dialog', 'aria-modal': 'false', 'aria-label': label,
  }, ...content))
  node.hidden = true
  return {
    node,
    /** @param main  what takes the focus as it appears, if anything yet */
    set(on, main, fill) {
      if (on === !node.hidden) return
      if (on) fill?.()
      else if (node.contains(doc.activeElement)) doc.activeElement.blur()
      show(node, on)
      if (on) main?.focus({ preventScroll: true })
    },
  }
}

// Pressed by the pointer, so that it works while a thumb is on the joystick.
const press = (doc, text, finish, primary = false) => pressable(
  el(doc, 'button', { type: 'button', class: primary ? 'primary wide' : 'wide', text }), { finish })

function menuCard(doc, actions) {
  const title = el(doc, 'h2')
  const resume = press(doc, 'Resume', () => actions.resume(), true)
  // Restart throws the match away, so it asks to be pressed again.
  let armed = false
  const arm = (on) => {
    armed = on
    write(restart, on ? 'Press again to restart' : 'Restart')
  }
  const restart = press(doc, 'Restart', () => {
    if (!armed) return arm(true)
    arm(false)
    actions.restart()
  })
  const quit = press(doc, 'Quit match', () => actions.quit())
  const menu = card(doc, 'matchMenu', 'Match menu', title, resume, restart, quit,
    el(doc, 'p', { class: 'match-keys', text: KEYS }))
  // A room's match cannot be paused or restarted by one of its players.
  const words = (paused, room) => {
    if (room) return ['Match menu', room.watching ? 'Keep watching' : 'Resume']
    return paused === 'away' ? ['You left the pitch', 'Return to the match'] : ['Paused', 'Resume']
  }
  return {
    node: menu.node,
    /** @returns whether it is showing */
    update({ paused }, room) {
      const on = paused === 'menu' || paused === 'away'
      if (on) {
        const [heading, back] = words(paused, room)
        write(title, heading)
        write(resume, back)
        write(quit, leaving(room))
        show(restart, !room)
      } else arm(false)
      menu.set(on, resume)
      return on
    },
  }
}

function fullTimeCard(doc, actions) {
  const result = el(doc, 'h2'), score = el(doc, 'p', { class: 'match-final' }), goals = el(doc, 'ul')
  const again = press(doc, 'Play again', () => actions.restart(), true)
  const quit = press(doc, 'Quit match', () => actions.quit())
  const over = card(doc, 'matchOver', 'Full time', el(doc, 'p', { class: 'match-kicker', text: 'Full time' }),
    result, score, goals, again, quit)
  // The tick it appeared, until the focus has been given.
  let since = null
  return {
    node: over.node,
    update(view, on, room) {
      write(again, room ? 'Rematch' : 'Play again')
      write(quit, leaving(room))
      show(again, !room || (room.organiser && !room.watching))
      over.set(on, null, () => {
        since = view.tick
        write(result, resultText(view))
        write(score, finalText(view))
        goals.replaceChildren(...view.goals.map((goal) => el(doc, 'li', { text: goalLine(view, goal) })))
      })
      if (!on || since === null || view.tick - since < settled) return
      since = null
      if (!again.hidden) again.focus({ preventScroll: true })
    },
  }
}

function build(root, actions) {
  const doc = root.ownerDocument
  const board = scoreboard(doc), centre = banner(doc), charge = chargeBar(doc)
  const buttons = corner(doc, actions), menu = menuCard(doc, actions), over = fullTimeCard(doc, actions)
  const restart = restartLine(doc), cue = cueLine(doc)
  const nodes = [board.node, restart.node, ...centre.nodes, cue.node, charge.node, buttons.node,
    menu.node, over.node]
  root.append(...nodes)
  doc.body.classList.add(bodyClass)
  return {
    update(view, state) {
      board.update(view)
      centre.update(view)
      charge.update(view.paused ? null : state.charge)
      buttons.update(state)
      restart.update(view)
      cue.update(view.paused || view.phase === 'fulltime' ? '' : state.cue)
      const paused = menu.update(view, state.room)
      over.update(view, !paused && view.phase === 'fulltime', state.room)
    },
    remove() {
      if (nodes.some((node) => node.contains(doc.activeElement))) doc.activeElement.blur()
      for (const node of nodes) node.remove()
      doc.body.classList.remove(bodyClass)
    },
  }
}

/**
 * @param {Element|undefined} root  the #hud element
 * @param {HudActions} actions
 */
export function matchHud(root, actions) {
  let parts = null
  return {
    /**
     * Called every frame, so write to the page only what has changed.
     * @param {import('./viewState.js').ViewState} view
     * @param {{charge:number|null, muted:boolean, follow:boolean, cue?:string}} state
     */
    update(view, state) {
      if (!root) return
      parts ??= build(root, actions)
      parts.update(view, state)
    },
    /** Remove it all and the body class: the match has ended. */
    hide() {
      parts?.remove()
      parts = null
    },
  }
}
