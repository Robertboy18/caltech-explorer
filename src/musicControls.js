import { preferences } from './audio/soundtrack/rotation'
import { notification } from './audio/effects/notification'
import { soundtrack } from './music'
import { recordings, withGameTracks } from './soundtrack/tracks'
import { theme } from './soundtrack/theme'
import { skyWatch } from './soundtrack/sky'
import { musicCredits } from './soundtrack/credits'

const choiceKey = 'caltech.music'
const recentKey = 'caltech.music.recent'
const headings = { morning: 'Morning', day: 'Day', evening: 'Evening', night: 'Night', games: 'Games' }
const titles = new Map([...recordings, theme].map((track) => [track.id, track]))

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
  function say(text, delay = 0, onStart) {
    clearTimeout(show)
    show = setTimeout(() => {
      clearTimeout(hide)
      onStart?.()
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
    for (const track of recordings.filter((t) => t.pools[0] === period)) group.append(new Option(track.title, track.id))
    select.append(group)
  }
  select.add(new Option(theme.title, theme.id))
}

/**
 * The music button, the settings for it and the note of what is playing.
 * `clock` returns the instant of the sky being shown and its speed.
 */
export function campusMusic(button, clock, games, surroundings = {}) {
  const profile = preferences([...titles.keys(), ...(games?.catalog.tracks ?? []).map(t => t.id)], stored, keep)
  let playing, refresh
  function announce(track, delay) {
    say(`♪ ${track.title} · ${track.artist}`, delay, () => {
      playing = track
      refresh?.()
    })
  }
  let choice = titles.has(stored(choiceKey)) ? stored(choiceKey) : 'auto'
  if (games) button.closest('#tools')?.classList.add('game-music')
  const say = nowPlaying(button.closest('#hud'))
  const output = soundtrack(button, {
    profile, surroundings,
    games: games && { ...games, catalog: withGameTracks(games.catalog), heard: announce },
    sky: skyWatch(clock),
    choice: () => choice,
    heard: (id, delay) => announce(titles.get(id), delay),
    waiting: (id) => say(`Loading ${titles.get(id).title}…`),
    unavailable: (id) => say(`Couldn’t load ${titles.get(id).title}`),
    hush: () => {
      say.hush()
      playing = null
      refresh?.()
    },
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
    notify: notification(),
    narration: {
      begin: output.narrating,
      volume: () => profile.narration,
    },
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
      // Keep the extra controls inside the existing audio menu slot.
      const details = document.createElement('details')
      const summary = document.createElement('summary')
      summary.textContent = 'Listening preferences'
      summary.style.cursor = 'pointer'
      summary.style.padding = '12px 14px 4px'
      details.append(summary)
      next.after(details)
      function slider(name, initial, adjust, min = 0) {
        const label = document.createElement('label')
        label.className = 'quality wide'
        const input = document.createElement('input')
        Object.assign(input, { type: 'range', min, max: 100, value: Math.round(initial * 100) })
        input.oninput = () => adjust(input.valueAsNumber / 100)
        label.append(name, input)
        details.append(label)
      }
      slider('Music volume', profile.music, output.volume, 1)
      if (surroundings.narration) slider('Tour volume', profile.narration, value => { profile.narration = value })
      const caption = document.createElement('p')
      caption.className = 'hint'
      details.append(caption)
      const ratings = [['favorite', 'Favorite'], ['less', 'Play less']].map(([value, text]) => {
        const control = document.createElement('button')
        control.type = 'button'
        control.textContent = text
        control.onclick = () => {
          if (!playing) return
          profile.rate(playing.id, profile.rating(playing.id) === value ? null : value)
          refresh()
        }
        details.append(control)
        return { value, control }
      })
      refresh = () => {
        if (!details.isConnected) return
        const current = output() && playing
        caption.textContent = current ? current.title : 'Play music to rate the current track.'
        for (const { value, control } of ratings) {
          control.disabled = !current
          const pressed = !!current && profile.rating(current.id) === value
          control.setAttribute('aria-pressed', String(pressed))
          control.classList.toggle('primary', pressed)
        }
      }
      details.ontoggle = refresh
      refresh()
      credits.onclick = () => musicCredits(!!games)
    },
  }
}
