// Carries out the director's commands with Web Audio. Each voice is one looping
// or one-off source through its own level, so fades never touch each other.
import { timing, span, bar } from './timing'

// What the old synthesised theme reached on the music bus, so the recordings
// sit where the music always has, under the game.
const loudness = -35.5
export const busGain = 0.54
export const gainFor = (track) => 10 ** ((loudness - track.lufs) / 20) / busGain

const quiet = 1e-4
const low = 0.0316 // -30 dB

// A new track comes up from silence to its floor, then, if that is below full
// level, climbs the rest of the way.
function riseAt({ at, fadeIn, floor, full }, t) {
  if (t <= at) return 0
  if (t < at + fadeIn) return floor * ((t - at) / fadeIn)
  return t < full ? floor + (1 - floor) * ((t - at - fadeIn) / (full - at - fadeIn)) : 1
}

// A fade halves by its middle, reaches -30 dB at its end, then stops.
function levelAt({ rise, fade }, t) {
  if (!fade || t <= fade.from) return riseAt(rise, t)
  const { from, to, base } = fade
  if (fade.linear) return base * Math.max(0, (to - t) / (to - from))
  const middle = (from + to) / 2
  if (t < middle) return base * 0.5 ** ((t - from) / (middle - from))
  if (t < to) return base * 0.5 * (low / 0.5) ** ((t - middle) / (to - middle))
  return base * low * Math.max(0, 1 - (t - to) / timing.tail)
}

export function player(ctx, output, { tracks, load, ready, failed, lost }) {
  const byId = new Map(tracks.map((track) => [track.id, track]))
  const buffers = new Map()
  const loading = new Map()
  const voices = new Map()
  let latest

  // Keep what is sounding or scheduled, and whatever arrived last.
  function prune() {
    const used = new Set([latest, ...[...voices.values()].map((voice) => voice.track.id)])
    for (const id of buffers.keys()) if (!used.has(id)) buffers.delete(id)
  }

  function want(id) {
    const track = byId.get(id)
    // Only the newest request matters; the theme that covers it stays.
    if (!track.render)
      for (const [other, controller] of loading)
        if (other !== id && !byId.get(other).render) controller.abort('superseded')
    if (buffers.has(id)) return queueMicrotask(() => ready(id))
    if (loading.has(id) && !loading.get(id).signal.aborted) return
    fetchTrack(track)
  }

  function fetchTrack(track) {
    const { id } = track
    const controller = new AbortController()
    loading.set(id, controller)
    // Give up on a download that stalls, not on one that is merely slow.
    const give = () => controller.abort('timeout')
    const limit = setTimeout(give, timing.limit * 1000)
    let stall
    const progress = () => {
      clearTimeout(stall)
      stall = setTimeout(give, timing.stall * 1000)
    }
    progress()
    const over = () => controller.signal.aborted && controller.signal.reason === 'superseded'
    load(track, ctx, controller.signal, progress).then(
      (buffer) => {
        if (over()) return
        buffers.set(id, buffer)
        latest = id
        prune()
        ready(id)
      },
      () => { if (!over()) failed(id) },
    ).finally(() => {
      clearTimeout(limit)
      clearTimeout(stall)
      if (loading.get(id) === controller) loading.delete(id)
    })
  }

  function drop(n) {
    const voice = voices.get(n)
    if (!voice) return
    voices.delete(n)
    voice.source.disconnect()
    voice.level.disconnect()
    voice.fader.disconnect()
  }

  function start({ voice: n, id, at, offset, loop, fadeIn, gentle, blend }) {
    const track = byId.get(id)
    if (!buffers.has(id)) return lost(n)
    const source = ctx.createBufferSource()
    source.buffer = buffers.get(id)
    // Rendered loops are exactly one pass; files carry padding at each end.
    const pad = loop && !track.render ? timing.loopPad : 0
    if (loop) {
      source.loop = true
      source.loopStart = pad
      source.loopEnd = pad + span(track)
    }
    const level = ctx.createGain()
    // Bright, dense game mixes stand out even at matching integrated loudness.
    const energetic = track.category === 'intense' || track.category === 'competitive'
    level.gain.value = gainFor(track) * (energetic ? 0.78 : 1)
    const fader = ctx.createGain()
    const { floor, bars } = timing.gentle
    const rise = { at, fadeIn, floor: 1, full: at + fadeIn }
    if (gentle) {
      rise.floor = floor
      rise.full = Math.max(rise.full, at + bars * bar(track))
    } else if (blend) {
      // Let the first phrase settle before bringing the beat all the way up.
      rise.floor = 0.72
      rise.full += 240 / (track.bpm || 100)
    }
    fader.gain.setValueAtTime(0, at)
    fader.gain.linearRampToValueAtTime(rise.floor, at + fadeIn)
    if (gentle || blend) fader.gain.linearRampToValueAtTime(1, rise.full)
    source.connect(level).connect(fader).connect(output)
    source.onended = () => {
      drop(n)
      prune()
    }
    voices.set(n, { track, source, level, fader, rise, fade: null })
    source.start(at, pad + offset)
  }

  // Replace what the fader was going to do from `time` on. A fade already under
  // way keeps its shape until then: cancelling it alone would jump back up.
  function hold(voice, time) {
    const { fade } = voice
    const gain = voice.fader.gain
    const value = (t) => Math.max(quiet, levelAt(voice, t))
    const from = fade ? Math.max(ctx.currentTime, Math.min(fade.from, time)) : time
    gain.cancelScheduledValues(from)
    // Cancelling the end of a ramp removes the whole ramp. Rebuild the
    // portion before a future beat so a second skip cannot create a step.
    if (!fade && from > ctx.currentTime && from > voice.rise.at && from <= voice.rise.full)
      gain.linearRampToValueAtTime(value(from), from)
    else gain.setValueAtTime(value(from), from)
    if (fade) {
      for (const mark of [(fade.from + fade.to) / 2, fade.to])
        if (mark > from && mark < time) gain.exponentialRampToValueAtTime(value(mark), mark)
      if (time > from) gain.exponentialRampToValueAtTime(value(time), time)
    }
    return value(time)
  }

  function leave({ voice: n, from, to }) {
    const voice = voices.get(n)
    if (!voice) return
    const begin = Math.max(from, ctx.currentTime)
    const end = Math.max(to, begin + 0.05)
    const base = hold(voice, begin)
    const gain = voice.fader.gain
    gain.exponentialRampToValueAtTime(base * 0.5, (begin + end) / 2)
    gain.exponentialRampToValueAtTime(base * low, end)
    gain.linearRampToValueAtTime(0, end + timing.tail)
    voice.source.stop(end + timing.tail + 0.02)
    voice.fade = { from: begin, to: end, base }
  }

  function stay({ voice: n }) {
    const voice = voices.get(n)
    if (!voice?.fade) return
    const now = ctx.currentTime
    hold(voice, now)
    voice.fader.gain.linearRampToValueAtTime(1, now + 0.3)
    // A later stop replaces the earlier one; this one is a day away.
    voice.source.stop(now + 86400)
    voice.fade = null
  }

  function cancel({ voice: n }) {
    voices.get(n)?.source.stop()
    drop(n)
  }

  function silence({ fade = 0.25 }) {
    const now = ctx.currentTime
    for (const controller of loading.values()) controller.abort('superseded')
    loading.clear()
    for (const voice of voices.values()) {
      // A quick mute always wins. Never extend an earlier exit or make
      // an already queued follower audible after the game took over.
      const to = now + fade
      if (voice.fade?.to <= to) continue
      const base = hold(voice, now)
      voice.fader.gain.linearRampToValueAtTime(0, to)
      voice.source.stop(to + 0.02)
      voice.fade = { from: now, to, base, linear: true }
    }
    // Sounding voices keep their own recording; nothing else is worth holding.
    buffers.clear()
    latest = undefined
  }

  const commands = { load: ({ id }) => want(id), start, leave, stay, cancel, silence }
  return { obey: (command) => commands[command.type]?.(command) }
}
