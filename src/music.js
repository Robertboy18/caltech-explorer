import { playbackDevice } from './audioOutput'
import { pieces, passes, playlist, arrange } from './musicPieces'
import { synth } from './musicSynth'

// A breath between one piece and the next.
const rest = 1.6

/**
 * Play the campus music, scheduled ahead on the audio clock. `hour` is the
 * Pasadena hour of the sky being shown, `choice` a piece name or 'auto', and
 * `announce` hears the name of each piece as it starts.
 */
export function soundtrack(button, { hour = () => 12, choice = () => 'auto', announce = () => {} } = {}) {
  const openOutput = playbackDevice()
  let ctx,
    connecting,
    bus,
    band,
    timer,
    current,
    pass,
    bar,
    step,
    when
  const wanted = () => playlist(hour(), choice())

  function begin(key, from) {
    current = key
    pass = from
    bar = step = 0
  }
  // Keep the place in a piece that still belongs; otherwise start a new one,
  // with its melody straight away.
  function tune() {
    const list = wanted()
    if (list.includes(current)) return false
    begin(list[0], 1)
    return true
  }
  function advance() {
    const piece = pieces[current]
    if (++step < piece.bar) return
    step = 0
    if (++bar < piece.chords.length) return
    bar = 0
    // The time of day changes the music between phrases, never inside one.
    const list = wanted()
    const last = current
    if (!list.includes(current)) begin(list[0], 0)
    else if (++pass === passes) begin(list[(list.indexOf(current) + 1) % list.length], 0)
    else return
    when += rest
    if (current !== last) announce(pieces[current].name)
  }
  function fill() {
    if (when < ctx.currentTime) when = ctx.currentTime + 0.05
    while (when < ctx.currentTime + 0.8) {
      const piece = pieces[current],
        eighth = 60 / piece.bpm / 2
      for (const e of arrange(piece, pass, bar, step))
        band.note(e.part, piece.voices[e.part], e.note, when + e.at * eighth, e.len * eighth, e.gain)
      when += eighth
      advance()
    }
  }
  let enabled = false
  function playback(type) {
    try {
      if (navigator.audioSession) navigator.audioSession.type = type
    } catch {
      // Playback category selection is optional on older WebKit builds.
    }
  }
  function sync() {
    const playing = enabled && !connecting && ctx?.state === 'running'
    if (playing && !timer) {
      bus.gain.setTargetAtTime(0.54, ctx.currentTime, 0.08)
      when = ctx.currentTime + 0.06
      tune()
      announce(pieces[current].name)
      fill()
      timer = setInterval(fill, 220)
    } else if (!playing && timer) {
      clearInterval(timer)
      timer = null
      // Silence queued voices before the next sequence starts at +60 ms.
      bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.008)
      band.silence(ctx.currentTime + 0.05)
    }
    button.classList.toggle('on', playing)
    button.setAttribute('aria-pressed', String(playing))
  }
  function stop() {
    enabled = false
    sync()
    playback('auto')
  }
  function resume() {
    if (!enabled || document.hidden || ctx.state === 'running') return
    ctx.resume().then(sync, () => {
      if (ctx.state !== 'running') stop()
    })
  }
  button.onclick = () => {
    if (timer || (enabled && connecting)) return stop()
    playback('playback')
    try {
      if (!ctx || ctx.state === 'closed') {
        const output = openOutput()
        ctx = output.ctx
        connecting = output.connecting
        connecting?.then(ready => {
          if (ctx !== output.ctx) return
          connecting = null
          if (ready) sync()
          else stop()
        })
        bus = ctx.createGain()
        bus.gain.value = 0.54
        bus.connect(ctx.destination)
        band = synth(ctx, bus)
        ctx.onstatechange = sync
      }
      enabled = true
      resume()
      sync()
    } catch {
      stop()
    }
  }
  window.addEventListener('pageshow', resume)
  window.addEventListener('focus', resume)
  document.addEventListener('visibilitychange', resume)
  sync()
  // Other sounds join the music only while it is playing.
  const output = () => (timer ? ctx : undefined)
  // A newly chosen piece takes over at once.
  output.retune = () => {
    if (!timer || !tune()) return
    bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.008)
    band.silence(ctx.currentTime + 0.05)
    bus.gain.setTargetAtTime(0.54, ctx.currentTime + 0.06, 0.08)
    when = ctx.currentTime + 0.12
    announce(pieces[current].name)
    fill()
  }
  return output
}
