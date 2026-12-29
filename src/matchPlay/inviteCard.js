// The card about the room's match, and the line that passes on what the room
// refused. Neither takes the focus or holds up play: they sit to one side.
import { el, keepKeys, pressable, write } from './cardDom.js'
import './match.css'
import './cards.css'
import './invite.css'

// Seconds a notice stays.
const stays = 5
// A button that takes another's place ignores the rest of a double tap: a
// press this soon after the change, and this soon after the press before it.
const settles = 350,
  doubled = 600

/**
 * @typedef {object} Card
 * @property {string} key  changes when the title or buttons do
 * @property {string} title
 * @property {string[]} lines
 * @property {boolean} [watching]  it is beside a match being watched
 * @property {{label:string, name?:string, primary?:boolean, small?:boolean,
 *   press():void}[]} buttons  name is what a screen reader says
 * @property {{label:string, press():void}[]} [sides]  a second row: the colours
 */

/**
 * @param {Element|undefined} root  the #hud element
 * @param {{id?:string, note?:string, now?:() => number}} [ids]  another card needs its own
 */
export function inviteCard(root, { id = 'matchInvite', note: noteId = 'matchNote', now = () => performance.now() } = {}) {
  let node = null, key = '', lines = [], current = null, replaced = -Infinity, pressed = -Infinity
  let note = null, left = 0

  function close() {
    if (!node) return
    if (node.contains(root.ownerDocument.activeElement)) root.ownerDocument.activeElement.blur()
    node.remove()
    node = null
    key = ''
  }

  function build(card) {
    const doc = root.ownerDocument
    // The newest card's action, whatever it was when the button was made.
    const button = (row) => ({ label, name, primary, small }, i) => {
      const kind = small ? 'match-close' : primary ? 'primary wide' : 'wide'
      const made = pressable(el(doc, 'button', { type: 'button', class: kind, text: label }), {
        finish: () => current?.[row]?.[i]?.press(),
      })
      if (name) made.setAttribute('aria-label', name)
      // A finger only: a key or a screen reader cannot tap twice by accident.
      const land = made.onpointerdown
      made.onpointerdown = (e) => {
        if (now() - replaced < settles && now() - pressed < doubled) return e.preventDefault()
        pressed = now()
        land(e)
      }
      return made
    }
    const buttons = card.buttons.map(button('buttons'))
    const sides = (card.sides ?? []).map(button('sides'))
    const shut = buttons.filter((b) => b.className === 'match-close')
    lines = card.lines.map(() => el(doc, 'p'))
    node = keepKeys(el(doc, 'section', {
      id, class: 'glass match-card', role: 'region', 'aria-label': card.title,
    },
    el(doc, 'header', {}, el(doc, 'h2', { text: card.title }), ...shut),
    ...lines,
    el(doc, 'div', { class: 'match-choices' }, ...buttons.filter((b) => !shut.includes(b))),
    ...(sides.length ? [el(doc, 'div', { class: 'match-choices match-sides' }, ...sides)] : [])))
    if (card.watching) node.setAttribute('data-watching', '')
    root.append(node)
  }

  return {
    /** @param {Card|null} card  what to show now; called every frame */
    show(card) {
      current = card
      if (!root || !card) return close()
      const made = `${card.key}/${card.lines.length}`
      if (made !== key) {
        replaced = node ? now() : -Infinity
        close()
        build(card)
        key = made
      }
      card.lines.forEach((text, i) => write(lines[i], text))
    },
    /** @param {string} text  to be read, then gone */
    say(text) {
      if (!root) return
      if (!note) {
        note = el(root.ownerDocument, 'p', { id: noteId, class: 'glass', role: 'status' })
        root.append(note)
      }
      write(note, text)
      left = stays
    },
    tick(dt) {
      if (!note) return
      left -= dt
      if (left > 0) return
      note.remove()
      note = null
    },
    hide: close,
    /** Take the card and its note away at once. */
    clear() {
      close()
      note?.remove()
      note = null
    },
  }
}
