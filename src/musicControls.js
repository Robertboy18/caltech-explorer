import { soundtrack } from './music'
import { pieces } from './musicPieces'
import { localDateTime } from './astro'

const key = 'caltech.music'

/**
 * The music button, the choice of piece and a short note of what is playing.
 * `time` returns the instant of the sky being shown.
 */
export function campusMusic(button, time) {
  let choice = 'auto'
  try {
    choice = localStorage.getItem(key) ?? choice
  } catch { /* Without storage the music follows the time of day. */ }
  const card = document.createElement('div')
  card.id = 'nowPlaying'
  card.className = 'glass'
  card.setAttribute('role', 'status')
  card.hidden = true
  button.closest('#hud')?.append(card)
  let timer
  function announce(name) {
    clearTimeout(timer)
    card.textContent = '♪ ' + name
    card.hidden = false
    timer = setTimeout(() => { card.hidden = true }, 4000)
  }
  const output = soundtrack(button, {
    hour: () => Number(localDateTime(time()).slice(11, 13)),
    choice: () => choice,
    announce,
  })
  return {
    output,
    /** A labelled list for the settings menu. */
    setting(select) {
      for (const [value, label] of [['auto', 'Follows the time of day'],
        ...Object.entries(pieces).map(([id, piece]) => [id, piece.name])])
        select.add(new Option(label, value))
      select.value = Object.hasOwn(pieces, choice) ? choice : 'auto'
      select.onchange = () => {
        choice = select.value
        try {
          localStorage.setItem(key, choice)
        } catch { /* Keep the choice for this session. */ }
        output.retune()
      }
    },
  }
}
