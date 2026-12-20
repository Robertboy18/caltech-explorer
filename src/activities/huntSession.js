import { $, modal, dialog } from '../ui'

const key = 'caltech_hunts_v1='
function saved() {
  try {
    return document.cookie
      .split(/;\s*/)
      .find((item) => item.startsWith(key))
      ?.slice(key.length)
  } catch {
    /* Stay in memory when cookies are unavailable. */
  }
}
function persist(value) {
  try {
    document.cookie =
      key +
      (value || '') +
      '; Path=' +
      new URL('.', location.href).pathname +
      '; SameSite=Lax; Max-Age=' +
      (value ? 180 * 86400 : 0)
  } catch {
    /* Private browsing. */
  }
}

// The clue text, answers and UI load on request or when resuming a hunt.
// Neither the visitor's position nor their guesses are saved.
export function huntSession(world) {
  let game, opening, observed
  function load() {
    if (!opening)
      opening = import('./hunts')
        .then(({ huntsUI }) => {
          game = huntsUI(world, {
            sync,
            save(value) {
              persist(value)
              observed = saved()
            },
          })
          sync()
          return game
        })
        .catch((error) => {
          opening = undefined
          throw error
        })
    return opening
  }
  function sync() {
    const latest = saved()
    if (!game) {
      if (latest) load().catch(() => {}) // Retry on explicit open after an offline miss.
      return false
    }
    if (latest === observed) return false
    observed = latest
    game.restore(latest)
    return true
  }
  window.addEventListener('focus', sync)
  sync()
  return {
    async open() {
      if (game) {
        sync()
        return game.show()
      }
      modal('Campus hunts', '<p id="opening-hunts">Opening the field notes…</p>', 'games')
      const marker = $('#opening-hunts')
      try {
        const loaded = await load()
        if (marker.isConnected && dialog.open) loaded.show()
      } catch (error) {
        console.warn('Campus hunts unavailable', error)
        marker.textContent = 'The clues are unavailable. Reconnect and open Campus hunts again.'
      }
    },
    get active() {
      return !!game?.active
    },
    tick(now) {
      if (game?.active) game.tick(now)
    },
    clear() {
      persist()
      observed = saved()
      game?.restore()
    },
  }
}
