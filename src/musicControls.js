import { soundtrack } from './music'
import { tracks } from './soundtrack/tracks'
import { theme } from './soundtrack/theme'
import { skyWatch } from './soundtrack/sky'
import { musicCredits } from './soundtrack/credits'

const choiceKey = 'caltech.music'
const recentKey = 'caltech.music.recent'
const headings = { morning: 'Morning', day: 'Day', evening: 'Evening', night: 'Night' }
const titles = new Map([...tracks, theme].map((track) => [track.id, track]))

function stored(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null // Without storage the music follows the time of day.
  }
}
function keep(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch { /* Keep it for this visit only. */ }
}
function recentTracks() {
  try {
    const list = JSON.parse(stored(recentKey))
    return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

// A small card naming the track as it starts.
function nowPlaying(hud) {
  const card = document.createElement('div')
  card.id = 'nowPlaying'
  card.className = 'glass'
  card.setAttribute('role', 'status')
  card.hidden = true
  hud?.append(card)
  let show, hide
  function say(text, delay = 0) {
    clearTimeout(show)
    show = setTimeout(() => {
      clearTimeout(hide)
      card.textContent = text
      card.hidden = false
      hide = setTimeout(() => { card.hidden = true }, 5000)
    }, delay * 1000)
  }
  // Forget a name that has not been shown yet.
  say.hush = () => clearTimeout(show)
  return say
}

function options(select) {
  select.add(new Option('Campus suite · follows the sky', 'auto'))
  for (const [period, heading] of Object.entries(headings)) {
    const group = document.createElement('optgroup')
    group.label = heading
    for (const track of tracks.filter((t) => t.pools[0] === period)) group.append(new Option(track.title, track.id))
    select.append(group)
  }
  select.add(new Option(theme.title, theme.id))
}

/**
 * The music button, the settings for it and the note of what is playing.
 * `clock` returns the instant of the sky being shown and its speed.
 */
export function campusMusic(button, clock, games) {
  let choice = titles.has(stored(choiceKey)) ? stored(choiceKey) : 'auto'
  if (games) button.closest('#tools')?.classList.add('game-music')
  const say = nowPlaying(button.closest('#hud'))
  const output = soundtrack(button, {
    games: games && { ...games, heard: (t, delay) => say(`♪ ${t.title} · ${t.artist}`, delay) },
    sky: skyWatch(clock),
    choice: () => choice,
    heard: (id, delay) => say(`♪ ${titles.get(id).title} · ${titles.get(id).artist}`, delay),
    waiting: (id) => say(`Loading ${titles.get(id).title}…`),
    unavailable: (id) => say(`Couldn’t load ${titles.get(id).title}`),
    hush: say.hush,
    history: recentTracks(),
    remember: (ids) => keep(recentKey, JSON.stringify(ids)),
  })
  function choose(select, value) {
    choice = select.value = value
    keep(choiceKey, value)
    output.retune()
  }
  return {
    output,
    /** Wire the choice, next track and credits controls of the settings menu. */
    menu({ select, next, credits }) {
      options(select)
      if (games) select.options[0].text = 'Auto · campus and games'
      select.value = choice
      select.onchange = () => choose(select, select.value)
      // There is nothing to move on from while the music is off.
      next.disabled = !output()
      next.onclick = () => {
        if (!output()) return
        if (choice !== 'auto') choose(select, 'auto')
        output.skip()
      }
      credits.onclick = () => musicCredits(!!games)
    },
  }
}
