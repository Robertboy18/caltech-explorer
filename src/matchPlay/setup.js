// The non-modal cards shown before a match: choosing one, and resuming one
// after a reload. A dialog would stop the frame, so they are plain sections.
import { el, keepKeys, pressable } from './cardDom.js'
import { KEYS } from './hudText.js'
import './match.css'
import './cards.css'

/** @typedef {import('./solo.js').Choice} Choice */

const formats = [[2, '2'], [3, '3'], [5, '5']]
const levels = [[0, 'Easy'], [1, 'Normal'], [2, 'Hard']]
const grounds = [[0, 'North'], [1, 'South']]
const minutes = Array.from({ length: 10 }, (_, i) => i + 1)
const usual = { pitch: 0, format: 3, level: 0, minutes: 3, walls: false, team: 0 }
// Offside needs this many a side, and is on unless chosen off from this many.
const offsideFrom = 3, offsideUsualFrom = 5
const starts = ['Enter', 'NumpadEnter']
// Elements that have their own use for Enter.
const controls = ['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY']

// The kept choice comes from storage: take only what a match can be made of.
function sensible(choice) {
  const from = (name, allowed) => (allowed.includes(choice[name]) ? choice[name] : usual[name])
  const ids = (options) => options.map(([value]) => value)
  return {
    pitch: from('pitch', ids(grounds)), format: from('format', ids(formats)),
    level: from('level', ids(levels)), minutes: from('minutes', minutes),
    walls: from('walls', [true, false]), team: from('team', [0, 1]),
    // Absent means the usual: offside by the number of players, a draw stands.
    ...(typeof choice.offside === 'boolean' && { offside: choice.offside }),
    ...(choice.decider === true && { decider: true }),
  }
}

/** Whether a choice plays offside. */
export const playsOffside = ({ format, offside }) =>
  format >= offsideFrom && Boolean(offside ?? format >= offsideUsualFrom)

function stage({ period = 1, opts, shootout }) {
  if (shootout) return ' · penalties'
  const halves = opts?.halves ?? 2
  if (period > halves) return ' · extra time'
  return halves === 1 ? '' : ` · ${period === 1 ? '1st' : '2nd'} half`
}

function summary({ format, score = [0, 0], period, opts, shootout }) {
  const half = stage({ period, opts, shootout })
  return `${format} a side · Orange ${score[0]} – ${score[1]} Navy${half}`
}

// Pressed by the pointer, so that it works while a thumb is on the joystick.
const button = (doc, kind, text, finish) =>
  pressable(el(doc, 'button', { type: 'button', class: kind, text }), { finish })

/** @param {Element|undefined} root  the #hud element */
export function matchSetup(root) {
  // The card showing, what Enter and Escape do on it, and its main button.
  let shown = null

  function close() {
    if (!shown) return
    if (shown.card.contains(root.ownerDocument.activeElement)) root.ownerDocument.activeElement.blur()
    shown.card.remove()
    shown = null
  }

  function key(e) {
    if (!shown) return false
    const { card, main, enter, escape } = shown
    const inside = Boolean(e.target) && card.contains(e.target)
    if (e.code === 'Escape') {
      if (!e.repeat) escape()
      return true
    }
    if (starts.includes(e.code)) {
      if (!inside && controls.includes(e.target?.tagName)) return false
      // Another button on the card keeps its own Enter.
      if (inside && e.target.tagName === 'BUTTON' && e.target !== main) return true
      e.preventDefault?.()
      if (!e.repeat) enter()
      return true
    }
    if (!inside) return false
    if (e.code === 'Space') {
      if (e.repeat) e.preventDefault?.()
      return true
    }
    // Arrows move between the choices, not the player.
    return ['INPUT', 'SELECT'].includes(e.target.tagName) && /^(Arrow|Home|End)/.test(e.code)
  }

  function place(title, { main, enter, escape, extra }, ...content) {
    const doc = root.ownerDocument
    const card = el(doc, 'section', {
      id: 'matchCard', class: 'glass match-card', role: 'dialog', 'aria-modal': 'false',
      'aria-label': title,
    }, el(doc, 'header', {}, el(doc, 'h2', { text: title }), ...(extra ?? [])), ...content)
    // Keys on a control may never reach main.js, so the card listens itself.
    card.onkeydown = (e) => {
      if (key(e)) e.stopPropagation()
    }
    card.onkeyup = (e) => {
      if (e.code === 'Space' || starts.includes(e.code)) e.stopPropagation()
    }
    root.append(card)
    shown = { card, main, enter, escape }
  }

  function group(doc, title, name, options, chosen, pick) {
    return el(doc, 'fieldset', {}, el(doc, 'legend', { text: title }), ...options.map(([value, label]) => {
      const input = el(doc, 'input', { type: 'radio' })
      Object.assign(input, { name, value: String(value), checked: value === chosen })
      input.onchange = () => pick(value)
      return el(doc, 'label', {}, input, el(doc, 'span', { text: label }))
    }))
  }

  function length(doc, chosen, pick) {
    const select = el(doc, 'select', {}, ...minutes.map((n) => {
      const option = el(doc, 'option', { text: String(n) })
      Object.assign(option, { value: String(n), selected: n === chosen })
      return option
    }))
    select.onchange = () => pick(Number(select.value))
    return el(doc, 'label', { class: 'match-row' }, el(doc, 'span', { text: 'Minutes a half' }), select)
  }

  function toggle(doc, name, text, on, pick) {
    const box = el(doc, 'input', { type: 'checkbox' })
    Object.assign(box, { name, value: 'on', checked: on })
    box.onchange = () => pick(box.checked)
    return { box, row: el(doc, 'label', { class: 'match-row' }, el(doc, 'span', { text }), box) }
  }

  return {
    /** Whether a card is showing. While it is, key() sees every key first. */
    get isOpen() {
      return shown !== null
    },
    /**
     * Show the setup card with these choices preselected. Enter takes the
     * main button.
     * @param {Required<Choice>} choice
     * @param {{start(choice:Choice):void, close():void, inRoom:boolean,
     *   invite?(choice:Choice):void, join?():void}} on  start is solo; in a room
     *   that can host a match, invite it, or join what it is playing. Each is
     *   called from the press itself, which also unlocks sound
     */
    open(choice, on) {
      close()
      if (!root) return
      const doc = root.ownerDocument
      let chosen = sensible(choice)
      let offside = null
      // Offside follows the number of players until it is chosen.
      const follow = () => Object.assign(offside.box, {
        checked: playsOffside(chosen), disabled: chosen.format < offsideFrom,
      })
      const pick = (name) => (value) => {
        chosen = { ...chosen, [name]: value }
        follow()
      }
      offside = toggle(doc, 'offside', 'Offside', false, pick('offside'))
      follow()
      const solo = () => on.start({ ...chosen })
      const alone = on.inRoom ? 'Play solo (others won’t see it)' : 'Kick off'
      // The room's way of playing comes first, with solo below it.
      const shared = on.invite
        ? ['Invite the room', () => on.invite({ ...chosen })]
        : on.join && ['Join the room’s match', () => on.join()]
      const [label, enter] = shared || [alone, solo]
      const main = button(doc, 'primary wide', label, enter)
      const second = shared ? [button(doc, 'wide', alone, solo)] : []
      const shut = button(doc, 'match-close', '×', () => on.close())
      shut.setAttribute('aria-label', 'Close')
      place('Soccer match', { main, enter, escape: () => on.close(), extra: [shut] },
        group(doc, 'Players a side', 'format', formats, chosen.format, pick('format')),
        group(doc, 'Opponents', 'level', levels, chosen.level, pick('level')),
        group(doc, 'Field', 'pitch', grounds, chosen.pitch, pick('pitch')),
        length(doc, chosen.minutes, pick('minutes')),
        toggle(doc, 'walls', 'Arena walls (no throw-ins)', chosen.walls, pick('walls')).row,
        offside.row,
        toggle(doc, 'decider', 'Needs a winner (penalties)', Boolean(chosen.decider), pick('decider')).row,
        main, ...second, el(doc, 'p', { class: 'match-keys', text: KEYS }))
      main.focus({ preventScroll: true })
    },
    /**
     * Offer the match kept from before a reload. It does not take the focus:
     * nobody asked for it.
     * @param {object} saved  its MatchState: score, period and format to name it
     * @param {{resume():void, dismiss():void}} on
     */
    offerResume(saved, on) {
      close()
      if (!root) return
      const doc = root.ownerDocument
      const enter = () => on.resume()
      const main = button(doc, 'primary wide', 'Resume match', enter)
      const forget = button(doc, 'wide', 'Forget it', () => on.dismiss())
      // Escape only puts it aside: the match is still kept.
      place('Match in progress', { main, enter, escape: close },
        el(doc, 'p', { text: summary(saved) }), main, forget)
    },
    /** Close whichever card is showing. Safe when none is. */
    close,
    /**
     * @param {KeyboardEvent} e  a keydown while isOpen
     * @returns {boolean} whether the card used it
     */
    key,
  }
}

