// Carries out the director's commands with Web Audio. Each voice is one looping
// or one-off source through its own level, so fades never touch each other.
import { timing, span, bar } from './timing'

// What the old synthesised theme reached on the music bus, so the recordings
// sit where the music always has, under the game.
const loudness = -35.5
export const busGain = 0.54
export const gainFor = (track) => 10 ** ((loudness - track.lufs) / 20) / busGain

// The decks share one output. Compare short windows on either side of a
// handoff, after loudness matching. Never scan a whole recording or run a
// continuous analyser. Reuse one scratch buffer for both stereo channels.
const handoffs = new WeakMap()
function windowRms(buffer, endTime) {
  const end = Math.min(buffer.length, Math.round(endTime * buffer.sampleRate))
  const start = Math.max(0, end - 2 * buffer.sampleRate)
  if (end <= start) return 0
  const audio = new Float32Array(end - start)
  let power = 0, count = 0
  for (let channel = 0; channel < Math.min(buffer.numberOfChannels ?? 1, 2); channel++) {
    buffer.copyFromChannel(audio, channel, start)
    for (let i = 0; i < audio.length; i += 31) {
      power += audio[i] ** 2
      count++
    }
  }
  return Math.sqrt(power / count)
}

function handoff(output, voice, now, base) {
  const { source, startedAt, offset, level } = voice
  const buffer = source.buffer
  if (!buffer?.copyFromChannel || now < startedAt || base < 0.05) return
  const elapsed = now - startedAt + offset
  const position = source.loop ? elapsed % (source.loopEnd - source.loopStart) + source.loopStart : elapsed
  const rms = windowRms(buffer, position) * level.gain.value * busGain * base
  handoffs.set(output, { now, rms })
  return rms
}

function entrance(output, at, buffer, offset, fadeIn, gain) {
  const previous = handoffs.get(output)
  handoffs.delete(output)
  if (!previous || at < previous.now || at - previous.now >= 1 || !buffer.copyFromChannel) return 1
  // Measure where the beat becomes audible, not encoder padding or the first
  // transient. Compensate half the dB difference, never boost a quiet intro.
  const incoming = windowRms(buffer, offset + fadeIn / 2 + 2) * gain * busGain
  return Math.max(0.58, Math.min(1, Math.sqrt(previous.rms / Math.max(0.011, incoming))))
}

const quiet = 1e-4
const low = 0.0316 // -30 dB

// A small set of linear segments approximates equal power. Reuse the same
// points when interrupted so a mute or skip never jumps to another envelope.
const steps = 8
function paired(x) {
  const p = Math.max(0, Math.min(1, x)) * steps
  const i = Math.floor(p)
  const angle = Math.PI / (2 * steps)
  const a = Math.sin(i * angle)
  return a + (Math.sin((i + 1) * angle) - a) * (p - i)
}

function ramp(gain, from, to, level, pair) {
  const count = pair ? steps : 1
  for (let i = 1; i <= count; i++) {
    const time = from + (to - from) * i / count
    gain.linearRampToValueAtTime(level(time), time)
  }
}

function riseAt({ at, fadeIn, floor, full, base = 0, pair }, t) {
  if (t <= at) return base
  if (t < at + fadeIn) {
    const x = (t - at) / fadeIn
    return base + (floor - base) * (pair ? paired(x) : x)
  }
  return t < full ? floor + (1 - floor) * ((t - at - fadeIn) / (full - at - fadeIn)) : 1
}

// A fade halves by its middle, reaches -30 dB at its end, then stops.
function levelAt({ rise, fade }, t) {
  if (!fade || t <= fade.from) return riseAt(rise, t)
  const { from, to, base } = fade
  if (fade.pair) return base * paired((to - t) / (to - from))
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

  function start({ voice: n, id, at, offset, loop, fadeIn, gentle, blend, pair }) {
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
    const rise = { at, fadeIn, pair, floor: 1, full: at + fadeIn }
    if (gentle) {
      rise.floor = floor
      rise.full = Math.max(rise.full, at + bars * bar(track))
    } else if (blend) {
      // Let the first phrase settle before bringing the beat all the way up.
      const scale = pair ? entrance(output, at, source.buffer, pad + offset, fadeIn, level.gain.value) : 1
      rise.floor = pair ? 0.94 * scale : 0.72
      rise.full += (pair ? 2 + 2 * (1 - scale) : 1) * 240 / (track.bpm || 100)
    }
    fader.gain.setValueAtTime(0, at)
    ramp(fader.gain, at, at + fadeIn, t => riseAt(rise, t), pair)
    if (gentle || blend) fader.gain.linearRampToValueAtTime(1, rise.full)
    source.connect(level).connect(fader).connect(output)
    source.onended = () => {
      drop(n)
      prune()
    }
    voices.set(n, { track, source, level, fader, rise, startedAt: at, offset, fade: null })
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

  function leave({ voice: n, from, to, pair }) {
    const voice = voices.get(n)
    if (!voice) return
    const begin = Math.max(from, ctx.currentTime)
    const end = Math.max(to, begin + 0.05)
    const base = hold(voice, begin)
    const gain = voice.fader.gain
    if (pair) {
      handoff(output, voice, begin, base)
      voice.fade = { from: begin, to: end, base, pair }
      ramp(gain, begin, end, t => levelAt(voice, t), pair)
      voice.source.stop(end + 0.02)
      return
    }
    gain.exponentialRampToValueAtTime(base * 0.5, (begin + end) / 2)
    gain.exponentialRampToValueAtTime(base * low, end)
    gain.linearRampToValueAtTime(0, end + timing.tail)
    voice.source.stop(end + timing.tail + 0.02)
    voice.fade = { from: begin, to: end, base }
  }

  function recoverable(n) {
    const voice = voices.get(n)
    return !!voice?.fade?.pair && voice.startedAt <= ctx.currentTime &&
      voice.fade.to > ctx.currentTime + timing.margin
  }

  function stay({ voice: n, fadeIn = 0.3 }) {
    const voice = voices.get(n)
    if (!voice?.fade) return
    const now = ctx.currentTime
    const base = hold(voice, now)
    voice.rise = { at: now, fadeIn, base, floor: 1, full: now + fadeIn }
    voice.fader.gain.linearRampToValueAtTime(1, now + fadeIn)
    // A later stop replaces the earlier one; this one is a day away.
    voice.source.stop(now + 86400)
    voice.fade = null
  }

  function cancel({ voice: n }) {
    voices.get(n)?.source.stop()
    drop(n)
  }

  function silence({ fade = 0.25, pair, incomingReady }) {
    const now = ctx.currentTime
    for (const controller of loading.values()) controller.abort('superseded')
    loading.clear()
    for (const voice of voices.values()) {
      // A quick mute always wins. Never extend an earlier exit or make
      // an already queued follower audible after the game took over.
      let to = now + fade
      if (voice.fade?.to <= to) continue
      const base = hold(voice, now)
      // Keep a quiet outro from hitting its next downbeat under the new song.
      const rms = pair ? handoff(output, voice, now, base) : undefined
      if (incomingReady && rms < 0.007) to = now + Math.min(1.6, fade)
      voice.fade = { from: now, to, base, linear: true, pair }
      ramp(voice.fader.gain, now, to, t => levelAt(voice, t), pair)
      voice.source.stop(to + 0.02)
    }
    // Sounding voices keep their own recording; nothing else is worth holding.
    buffers.clear()
    latest = undefined
  }

  const commands = { load: ({ id }) => want(id), start, leave, stay, cancel, silence }
  return { obey: (command) => commands[command.type]?.(command), recoverable }
}
