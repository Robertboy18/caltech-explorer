// The round's banner, the seeker's blindfold and the results, with the words
// that rooms and practice share. A round may also carry `message` {text},
// `whistle` {key, turn, near} (turn from the way the camera faces), `quit()`
// and, after a practice round, `again()`.
import { el, keepKeys, show, write } from '../../matchPlay/cardDom.js'
import './hide.css'

export function clockText(ms) {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const ways = [
  'ahead', 'ahead and right', 'to your right', 'behind and right',
  'behind you', 'behind and left', 'to your left', 'ahead and left',
]
/** Words for a turn from the way the camera faces. Positive is to the right. */
export const direction = (turn) => ways[(Math.round(turn / (Math.PI / 4)) + 8) % 8]

export const missText = 'Nobody there. Wait 2 seconds.'
export const hintText = (quarter) => `Hint: someone is in the ${quarter} quarter`
export function foundText(id, by, self, name) {
  if (by === self) return `You found ${name(id)}`
  return `${name(by)} found ${id === self ? 'you' : name(id)}`
}

export function statusLine({ phase, role, hint, hosting }) {
  if (phase === 'lobby') return hosting ? 'Start when everyone is in.' : 'Waiting to start.'
  if (phase === 'reveal') return 'Everyone can come out.'
  if (role === 'watching') return 'You were found. Watch quietly.'
  if (phase === 'hiding')
    return role === 'seeker' ? 'You seek when the count ends.' : 'Find a hiding place and crouch.'
  if (role !== 'seeker') return 'Crouch and keep still.'
  return 'Tag within 5 m.' + (hint ? ` Hint: ${hint} quarter.` : '')
}

function title({ phase, role }) {
  if (phase === 'lobby') return 'Starting soon'
  if (phase === 'reveal') return 'Round over'
  if (role === 'watching') return 'Watching'
  if (phase === 'hiding') return role === 'seeker' ? 'Counting' : 'Hide now'
  return role === 'seeker' ? 'Seek' : 'Stay hidden'
}

// Someone who left was not outlasting anyone.
const fate = (row) =>
  row.out ? 'left' : row.seeker ? 'seeker' : row.found ? 'found' : 'never found'

/** @param {Element} root  where the banner and results go */
export function hideHud(root) {
  const doc = root?.ownerDocument
  let round = null,
    banner,
    blind,
    results,
    listed,
    closed
  const button = (text, press, style) =>
    el(doc, 'button', { type: 'button', text, onclick: press, class: style })
  const leaving = () => button('', () => round?.quit?.(), 'hide-quit')

  function makeBanner() {
    const parts = {
      phase: el(doc, 'strong', { class: 'hide-phase' }),
      time: el(doc, 'span', { class: 'hide-time', role: 'timer' }),
      count: el(doc, 'p', { class: 'hide-count' }),
      note: el(doc, 'p', { class: 'hide-note', role: 'status' }),
      flash: el(doc, 'p', { class: 'hide-flash', role: 'status', 'aria-live': 'assertive' }),
      arrow: el(doc, 'span', { class: 'hide-arrow', 'aria-hidden': 'true', text: '↑' }),
      way: el(doc, 'span', { 'aria-hidden': 'true' }),
      // Said once for each whistle, not again every time the camera turns.
      heard: el(doc, 'span', { class: 'hide-spoken', role: 'status' }),
      quit: leaving(),
    }
    const call = el(doc, 'p', { class: 'hide-whistle' }, parts.arrow, parts.way)
    const node = keepKeys(
      el(doc, 'section', { id: 'hideBanner', class: 'glass', role: 'region', 'aria-label': 'Hide-and-seek' },
        el(doc, 'div', { class: 'hide-head' }, parts.phase, parts.time),
        el(doc, 'div', { class: 'hide-head' }, parts.count, parts.quit),
        parts.note, parts.flash, call, parts.heard),
    )
    root.append(node)
    return { node, call, ...parts }
  }

  function drawBanner() {
    banner ??= makeBanner()
    const { phase, hiders, total, whistle } = round
    write(banner.phase, title(round))
    write(banner.time, clockText(round.left))
    write(banner.count, phase === 'lobby' ? `${hiders} in` : `${hiders} of ${total} still hidden`)
    write(banner.note, round.note ?? '')
    write(banner.flash, round.message?.text ?? '')
    write(banner.quit, round.solo ? 'Quit practice' : 'Leave')
    // A room has nothing left to leave once its results are up.
    show(banner.quit, round.solo || phase !== 'reveal')
    show(banner.call, !!whistle)
    if (!whistle) return write(banner.heard, '')
    const words = `Whistle ${direction(whistle.turn)}, ${whistle.near ? 'near' : 'far'}`
    write(banner.way, words)
    banner.arrow.style.transform = `rotate(${whistle.turn.toFixed(2)}rad)`
    if (banner.called !== whistle.key) {
      banner.called = whistle.key
      write(banner.heard, words)
    }
  }

  // Outside the HUD, which photo mode hides, and over everything in it.
  function makeBlind() {
    const count = el(doc, 'span', { class: 'hide-big', role: 'timer' })
    const note = el(doc, 'p')
    const quit = leaving()
    const node = keepKeys(
      el(doc, 'div', { id: 'hideBlind', role: 'region', 'aria-label': 'Blindfolded while they hide', tabindex: '-1' },
        el(doc, 'strong', { text: 'No peeking' }), count, note, quit),
    )
    doc.body.append(node)
    // Focus the cover, not its button: a held key must not quit.
    node.focus?.({ preventScroll: true })
    return { node, count, note, quit }
  }

  function drawBlind() {
    if (round.phase !== 'hiding' || round.role !== 'seeker') {
      blind?.node.remove()
      blind = undefined
      return
    }
    blind ??= makeBlind()
    write(blind.count, String(Math.ceil(round.left / 1000)))
    write(blind.note, round.note ?? '')
    write(blind.quit, round.solo ? 'Quit practice' : 'Leave')
  }

  function dropResults() {
    results?.remove()
    results = listed = undefined
  }

  function drawResults() {
    // Closing is for these results, not the next ones under the same key.
    if (!round.result) closed = undefined
    if (!round.result || closed === round.key) return dropResults()
    const signature = JSON.stringify([round.key, round.result])
    if (signature === listed) return
    dropResults()
    listed = signature
    const rows = round.result.map((row) =>
      el(doc, 'li', { class: row.you ? 'hide-you' : '' },
        el(doc, 'span', { text: row.name + (row.you && row.name !== 'You' ? ' (you)' : '') }),
        el(doc, 'small', { text: fate(row) }),
        el(doc, 'b', { text: `${row.points} pts` })))
    const close = button('Close', () => {
      closed = round?.key
      dropResults()
    })
    results = keepKeys(
      el(doc, 'section', { id: 'hideResult', class: 'glass', role: 'region', 'aria-label': 'Hide-and-seek results' },
        el(doc, 'h2', { text: 'Results' }),
        el(doc, 'ol', {}, ...rows),
        ...(round.again ? [button('Play again', () => round?.again?.(), 'hide-again')] : []),
        close),
    )
    root.append(results)
  }

  function clear() {
    banner?.node.remove()
    blind?.node.remove()
    banner = blind = closed = undefined
    dropResults()
  }

  return {
    /** @param {object|null} next  the round to show, called every frame */
    draw(next) {
      round = next?.role ? next : null
      if (!root || !round) return clear()
      drawBanner()
      drawBlind()
      drawResults()
    },
  }
}
