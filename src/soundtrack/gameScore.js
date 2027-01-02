import { weighted } from '../audio/soundtrack/rotation'
import { timing } from './timing'

// These are soft preferences within the existing shared pools. New catalogue
// entries participate without needing to be named here.
const signatures = {
  soccer: ['press', 'drive', 'night-lanes'],
  hoops: ['skyscraper', 'long-distance-runner', 'after-hours'],
  sprint: ['stride'],
  cannon: ['vault', 'relay'],
  rocket: ['ride-that-train', 'parallel'],
  board: ['glass', 'lost-in-the-jungle'],
  stack: ['parallel', 'meridian'],
  optics: ['meridian', 'glass'],
  clues: ['relay', 'lost-in-the-jungle'],
}

// Only recordings with a measured beat can follow the half-second stride cue.
export function eligible(catalog, key) {
  const game = catalog.games.find(g => g.key === key)
  return catalog.tracks.filter(t => !t.reviewOnly && game?.pools.includes(t.category) &&
    (key !== 'sprint' || (t.bpm === 120 && Number.isFinite(t.beat))))
}

// A second player shares the campus bus. Keep the sky director in charge
// until the first game recording has actually decoded.
export function gameScore(ctx, {
  profile, weight, catalog, activity, sprintTime, trial, automatic = () => true, createPlayer, pause, resume, heard, random = Math.random,
}) {
  let game, current, pending, reviewing, serial = 0
  const failed = new Set()
  const history = (profile?.games ?? []).filter(id => catalog.tracks.some(t => t.id === id))
  const deck = createPlayer({
    ready(id) {
      if (pending?.id !== id) return
      if (activity() !== game || (!automatic() && !reviewing)) return tick()
      const track = pending
      pending = null
      play(track)
    },
    failed: unavailable,
    lost() { reset(true) },
  })

  function play(track, correcting = false) {
    const now = ctx.currentTime
    const time = game === 'sprint' && track.bpm === 120 && Number.isFinite(track.beat) ? sprintTime() : null
    // Race time is negative during the countdown. A late load joins in phase.
    const delay = time == null ? 0.04 : Math.max(0.04, -time - track.beat)
    const at = now + delay
    const offset = time == null ? 0 : (track.beat + time + delay) % (Math.floor(track.seconds / 2) * 2)
    const width = time == null ? timing.game.enter : timing.game.sprint
    const fadeIn = correcting ? 0.055 : current ? Math.min(width, Math.max(0.5, current.end - at)) : width
    if (!current) pause(fadeIn)
    else deck.obey({ type: 'leave', voice: current.voice, from: at, to: at + fadeIn, pair: !correcting })
    current = { track, voice: ++serial, lastCorrection: null,
      end: at + track.seconds - offset - (track.tail ?? 0), go: time == null ? null : now - time }
    deck.obey({ type: 'start', voice: serial, id: track.id, at, offset, fadeIn, blend: !correcting, pair: !correcting })
    if (correcting) return
    const index = history.indexOf(track.id)
    if (index >= 0) history.splice(index, 1)
    history.unshift(track.id)
    history.length = Math.min(history.length, catalog.tracks.length)
    profile?.remember?.(history)
    heard(track, delay)
  }

  function pick() {
    const options = eligible(catalog, game).filter(t => !failed.has(t.id))
    if (!options.length) return
    const unseen = options.filter(t => !history.includes(t.id))
    const recent = history.filter(id => options.some(t => t.id === id)).slice(0, Math.min(2, options.length - 1))
    const fresh = unseen.length ? unseen : options.filter(t => !recent.includes(t.id))
    const primary = catalog.games.find(g => g.key === game).pools[0]
    const preferred = fresh.filter(t => t.category === primary)
    const pool = preferred.length && random() < 0.65 ? preferred : fresh
    return weighted(pool, random, t =>
      (weight?.(t) ?? 1) * (signatures[game]?.includes(t.id) ? 1.6 : 1))
  }

  function request(track) {
    if (!track) return
    pending = track
    deck.obey({ type: 'load', id: track.id })
  }
  function unavailable(id) {
    if (pending?.id !== id) return
    failed.add(id)
    pending = null
    request(pick())
  }
  function reset(back) {
    if (!back || pending || current)
      deck.obey({ type: 'silence', pair: back, fade: back ? timing.game.return : undefined })
    const wasPlaying = !!current
    reviewing = false
    game = pending = current = null
    failed.clear()
    if (back && wasPlaying) resume()
  }
  function tick() {
    const key = activity()
    if (!key || (!automatic() && !(reviewing && key === game) && trial?.game !== key)) {
      if (game) reset(true)
      return false
    }
    if (game !== key) {
      reset(true)
      game = key
      const candidate = trial?.game === key && catalog.tracks.find(t => t.id === trial.id)
      reviewing = !!candidate
      if (candidate) trial = null
      request(candidate || pick())
    } else if (current) {
      const now = ctx.currentTime
      if (current.end - now < timing.game.ahead) {
        if (!pending) request(pick())
        // A stalled transfer must not leave an ended voice in charge.
        if (now >= current.end) {
          current = null
          resume()
        }
      } else if (current.go != null && !pending) {
        const time = sprintTime()
        if (time !== current.lastCorrection && Math.abs(now - current.go - time) > 0.12) {
          play(current.track, true)
          current.lastCorrection = time
        }
      }
    }
    return !!current
  }
  function skip() {
    if (!game) return false
    const next = pick()
    if (next) request(next)
    return !!next
  }
  function endTrial() {
    reviewing = false
    trial = null
  }
  return { tick, skip, endTrial, stop: () => reset(false) }
}
