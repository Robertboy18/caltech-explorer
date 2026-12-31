// Decides what plays and when. There is no Web Audio here: times are seconds on
// the audio clock, and every call returns commands for the player.
//
// load    { id }               fetch and decode, then call ready or failed
// waiting { id }               a listener's request is loading
// unavailable { id }           it could not be had; the music carries on
// start   { voice, id, at, offset, loop, fadeIn, gentle }
// leave   { voice, from, to }  fade to silence
// stay    { voice }            forget a fade that has not happened
// cancel  { voice }            forget a start that has not happened
// announce{ id, at }
// silence                      everything off
//
// Nothing is written to the audio clock until shortly before it is due, so a
// change of mind rarely has anything to undo.
import { chooser } from './pools'
import { bar, beat, span, phrase, line, timing, crossover } from './timing'

export function director({ tracks, fallback, random = Math.random, weight, history = [], remember = () => {} }) {
  const pools = chooser({ tracks, fallback, random, weight, history, remember })
  let on = false,
    show = { period: 'day', speed: 1, choice: 'auto' },
    current = null, // the voice being heard
    queued = null, // the voice scheduled to follow it
    pending = null, // the track being loaded: { track, reason, offset, since }
    next = null, // a loaded follower, waiting for the visit to end
    jump = null, // when the sky was moved by hand
    resume = null,
    clock = 0,
    previousEnd = 0,
    voices = 0

  const chosen = () => (show.choice === 'auto' ? null : pools.find(show.choice, clock))
  const pick = (other) => pools.pick(show.period, other, clock)
  const fits = (track) => track === fallback || track.pools.includes(show.period)
  // A voice whose fade is over makes no sound, whatever else it is.
  const faded = (voice) => voice.leaving !== null && voice.leaving <= clock

  function load(track, reason, offset = 0, since = clock) {
    pending = { track, reason, offset, since }
    // A new request replaces the follower that was waiting for its turn.
    if (reason !== 'rotate') next = null
    const asked = reason === 'choice' || reason === 'skip'
    return [...(asked ? [{ type: 'waiting', id: track.id }] : []), { type: 'load', id: track.id }]
  }

  function schedule(track, at, offset = 0, gentle = false) {
    const voice = { id: ++voices, track, at, start: at - offset, leaving: null }
    const length = span(track)
    const target = timing.visit[show.period] ?? timing.visit.other
    const passes = track.bars ? Math.min(timing.passes, Math.max(1, Math.round(target / length))) : 1
    voice.end = voice.start + passes * length
    while (track.bars && voice.end - at < Math.min(60, length)) voice.end += length
    pools.played(track)
    const command = { type: 'start', voice: voice.id, id: track.id, at, offset, loop: !!track.bars,
      fadeIn: current ? Math.min(1.8, bar(track) * 0.75) : offset ? 0.3 : 0.03,
      blend: !!current && !gentle, gentle }
    return [voice, [command, { type: 'announce', id: track.id, at }]]
  }

  function promote() {
    if (!queued || queued.at > clock) return
    previousEnd = current?.leaving == null ? 0 : current.leaving + timing.tail + 0.02
    current = queued
    queued = null
  }

  // Take a scheduled follower back before it has been heard.
  function withdraw() {
    if (!queued) return []
    pools.unplayed(queued.track)
    const command = { type: 'cancel', voice: queued.id }
    queued = null
    return [command]
  }

  // Keep the playing voice after all. Once it has faded out it is gone, and
  // the follower takes over as planned.
  function stay() {
    if (!current || faded(current)) return []
    const commands = withdraw()
    if (current.leaving === null) return commands
    current.leaving = null
    // A written ending still ends where it ends.
    if (current.track.bars) current.end = line(current.start, span(current.track), clock + timing.ahead)
    return [...commands, { type: 'stay', voice: current.id }]
  }

  // Fade the playing voice out over [from, to], unless it already goes sooner.
  function leave(from, to, pair = false) {
    if (current.leaving !== null && current.leaving <= to) return []
    current.leaving = to
    return [{ type: 'leave', voice: current.id, from, to, pair }]
  }

  // Each way of moving on returns [commands, time the follower starts].
  function rotation() {
    const { track, start, end } = current
    const rest = timing.rest[show.period] ?? timing.rest.day
    if (!track.bars) return [[], end >= clock + timing.margin ? end + rest : clock + 0.1]
    // Let the loop land on its first beat again and fade over that bar. One
    // that restarts bare fades over its last bar instead.
    const early = track.restarts ? bar(track) : 0
    const due = end - early >= clock + timing.margin
    const from = (due ? end : line(start, phrase(track), clock + timing.margin + early)) - early
    const to = from + bar(track)
    return [leave(from, to), to + timing.tail + rest]
  }

  function handover() {
    const { track, start, end } = current
    if (!track.bars && end - clock < 8) return rotation()
    // Already fading: the follower simply takes its place.
    if (current.leaving !== null && current.leaving - clock < 8) return [[], current.leaving]
    const on = line(start, bar(track), clock + timing.margin + bar(track))
    return [leave(on - bar(track), on), on]
  }

  function answer() {
    const { track, start } = current
    const from = line(start, beat(track), Math.max(clock + timing.margin, previousEnd))
    return [leave(from, from + timing.quick), from + timing.overlap]
  }

  const ways = { rotate: rotation, period: handover, first: handover, choice: answer, skip: answer }

  function commit({ track, reason, offset }) {
    next = null
    if (fits(track)) jump = null
    const withdrawn = withdraw()
    if (!current) {
      const [voice, commands] = schedule(track, clock + 0.1, offset)
      current = voice
      return [...withdrawn, ...commands]
    }
    const window = crossover(current, track, reason, Math.max(clock + timing.margin, previousEnd))
    if (window) {
      const { from, to } = window
      const exit = leave(from, to, true)
      const [voice, commands] = schedule(track, from, offset)
      commands[0].fadeIn = to - from
      commands[0].pair = true
      queued = voice
      return [...withdrawn, ...exit, ...commands]
    }
    const [exit, at] = ways[reason]()
    // After a written ending has died away, the next one eases in.
    const gentle = !current.track.bars && at >= current.end
    const [voice, commands] = schedule(track, Math.max(at, clock + timing.margin, previousEnd), 0, gentle)
    queued = voice
    return [...withdrawn, ...exit, ...commands]
  }

  function choiceChanged() {
    const track = chosen()
    if (track) {
      if (current?.track === track && !faded(current)) {
        pending = next = null
        return stay()
      }
      if (queued?.track === track) {
        pending = next = null
        return []
      }
      return load(track, current ? 'choice' : 'first')
    }
    if (pending?.reason === 'choice') pending = null
    // An explicit game pick may already have a start on the audio clock.
    // Undo both halves of that transition before resuming campus rotation.
    if (queued?.track.pools.includes('games') && !faded(current)) {
      const commands = stay()
      if (fits(current.track)) return commands
      return [...commands, ...load(pick(current.track), 'skip')]
    }
    if (current?.track.pools.includes('games')) return load(pick(current.track), 'skip')
    // Back to following the day: let a held loop finish its pass first.
    if (current?.track.bars && current.leaving === null)
      current.end = line(current.start, span(current.track), clock + 5)
    return []
  }

  // A sky moved by hand is followed at once; time passing waits for the visit.
  function timeOfDay() {
    if (chosen() || !current) return []
    const heard = faded(current) && queued ? queued : current
    if (next && !fits(next.track)) next = null
    if (fits(heard.track)) {
      jump = null
      if (pending?.reason === 'period') pending = null
      return queued && heard !== queued && !fits(queued.track) ? stay() : []
    }
    if (pending?.reason === 'rotate' && !fits(pending.track)) pending = null
    if (!jump || (queued && fits(queued.track))) return []
    if (clock - jump.since < timing.settle || clock - heard.at < timing.young) return []
    if (pending) return []
    const track = pick(heard.track)
    return track === heard.track ? [] : load(track, 'period')
  }

  function rotate() {
    if (!current || queued) return []
    const track = chosen()
    if ((track === current.track && track.bars) || current.leaving !== null) return []
    const early = current.track.bytes ? bar(current.track) + (current.track.tail ?? 0) : 0
    if (next) return clock >= current.end - early - timing.lead ? commit(next) : []
    // Avoid holding a second decoded song for an entire visit. Leave time
    // for a stalled transfer and a retry before the overlap.
    const due = clock >= current.end - timing.ahead - early
    if (!due || pending) return []
    const follower = track ?? pick(current.track)
    if (follower !== current.track || !follower.bars) return load(follower, 'rotate')
    // Nothing else can be had: keep looping rather than fading into itself.
    current.end = line(current.start, span(current.track), clock + timing.ahead + 1)
    return []
  }

  // The first recording is slow: play the theme until it arrives.
  function bridge() {
    const slow = !current && pending?.reason === 'first' && clock - pending.since >= timing.bridge
    if (!slow || pending.bridged || pending.track === fallback) return []
    pending.bridged = true
    return [{ type: 'load', id: fallback.id }]
  }

  // The pool holds while the clock races, or while a game has taken it over.
  function follow({ period, speed = 1, jumped, choice, held }) {
    const holding = held || speed >= timing.fast
    const slowed = !holding && show.speed >= timing.fast
    const moved = !holding && period !== show.period
    show = { period: holding ? show.period : period, speed, choice }
    if ((jumped && moved) || (slowed && moved)) jump = { since: clock }
  }

  function tick(now, context) {
    if (!on) return []
    clock = now
    promote()
    const { choice } = show
    follow(context)
    if (choice !== show.choice) return choiceChanged()
    const changed = [...bridge(), ...timeOfDay()]
    return changed.length ? changed : rotate()
  }

  function start(now, context, recoverable) {
    on = true
    clock = now
    show = { speed: 1, ...context }
    const held = chosen()
    const back = resume && now - resume.at < timing.resumable &&
      (held ? resume.track === held : fits(resume.track))
    // If a game is dismissed mid-crossfade the original source and its beat
    // grid are still live. Restore it rather than layering a second copy.
    if (back && resume.voice?.end > now + 10 && recoverable?.(resume.voice.id)) {
      current = resume.voice
      return [{ type: 'stay', voice: current.id, fadeIn: timing.game.enter },
        { type: 'announce', id: current.track.id, at: now }]
    }
    if (back) return load(resume.track, 'first', resume.offset)
    return load(held ?? pick(), 'first')
  }

  function stop(now) {
    clock = now
    promote()
    if (current) {
      const { track } = current
      const heard = Math.max(0, now - current.start)
      const offset = Math.floor(heard / bar(track)) * bar(track)
      resume = track.bars ? { track, at: now, offset: offset % span(track) }
        : offset < track.seconds - 10 ? { track, at: now, offset } : null
      if (resume && current.leaving === null) resume.voice = current
    }
    on = false
    previousEnd = 0
    current = queued = pending = next = jump = null
    return [{ type: 'silence' }]
  }

  function skip(now) {
    if (!on) return []
    clock = now
    promote()
    next = null
    const heard = pending?.track ?? queued?.track ?? current?.track
    return load(pick(heard), current ? 'skip' : 'first')
  }

  function ready(id, now) {
    if (!on) return []
    clock = now
    promote()
    // The bridge arrived while the recording it covers is still on its way.
    if (pending?.bridged && id === fallback.id && !current) {
      const [voice, commands] = schedule(fallback, now + 0.1)
      current = voice
      return commands
    }
    if (pending?.track.id !== id) return []
    const loaded = pending
    pending = null
    // The sky moved while this loaded: fetch one that suits it instead, unless
    // there is nothing else and nothing playing.
    if (loaded.reason !== 'choice' && !chosen() && !fits(loaded.track)) {
      const better = replace(loaded)
      if (better.length || current) return better
    }
    if (loaded.reason !== 'rotate') return commit(loaded)
    next = loaded
    return rotate()
  }

  // Ask for another track for the same purpose, counting from the first request.
  function replace({ track: old, reason, since, bridged }) {
    const track = pick(current?.track)
    if (!track || track === old || track === current?.track) return []
    const commands = load(track, reason, 0, since)
    pending.bridged = bridged
    return commands
  }

  function failed(id, now) {
    clock = now
    pools.broke(id, now)
    if (!on || pending?.track.id !== id) return []
    const lost = pending
    pending = null
    // A listener's choice is not swapped for something else behind their back.
    if (lost.reason === 'choice' && current) return [{ type: 'unavailable', id }]
    return replace(lost)
  }

  // The player no longer has a recording it was told to start.
  function lost(voice, now) {
    clock = now
    const gone = queued?.id === voice ? queued : current?.id === voice ? current : null
    if (!on || !gone) return []
    if (gone === queued) queued = null
    // With the playing voice gone or already leaving, start the other at once.
    if (gone === current || current?.leaving !== null) current = null
    return load(gone.track, current ? 'rotate' : 'first')
  }

  return { start, tick, stop, skip, ready, failed, lost, retry: () => pools.forgive() }
}
