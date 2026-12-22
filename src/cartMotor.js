import ignitionUrl from './audio/cart-ignition.wav'
import engineUrl from './audio/cart-engine.wav'
import { playbackDevice } from './audioOutput'

export function cartMotor() {
  const openOutput = playbackDevice()
  // null is off, 0 idle, -1 backing up, 1 cruise and 2 boosted.
  let ctx, connecting, starter, engine, throttle = null, entry = 0
  const samples = new Map()

  // Unlock audio in the input handler, then decode each recording only once.
  async function load(url) {
    try {
      if (!ctx || ctx.state === 'closed') ({ ctx, connecting } = openOutput())
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      const device = ctx
      if (!samples.has(url)) {
        samples.set(url, fetch(url)
          .then(response => response.arrayBuffer())
          .then(bytes => device.decodeAudioData(bytes)))
      }
      const [buffer, ready] = await Promise.all([samples.get(url), connecting])
      if (ready !== false && device === ctx && ctx.state !== 'closed') return buffer
    } catch {
      // Audio may be disabled or a download may have failed. Allow a retry.
      samples.delete(url)
    }
  }

  function play(buffer, loop, rate, level) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = loop
    source.playbackRate.value = rate
    const volume = ctx.createGain()
    volume.gain.value = level
    source.connect(volume).connect(ctx.destination)
    source.start()
    return { source, gain: volume.gain }
  }

  function fade(voice) {
    if (!voice) return
    const now = ctx.currentTime
    voice.gain.setTargetAtTime(0, now, 0.045)
    voice.source.stop(now + 0.28)
  }

  async function enter() {
    const id = ++entry
    const buffer = await load(ignitionUrl)
    // A driver can already be holding W when they get in.
    if (!buffer || id !== entry) return
    starter = play(buffer, false, 1.08, throttle ? 0.11 : 0.16)
  }

  function drive(next) {
    if (next === throttle) return
    throttle = next
    return adjust()
  }

  async function adjust() {
    if (!engine) {
      const buffer = await load(engineUrl)
      if (!buffer || throttle === null || engine) return
      engine = play(buffer, true, 0.52, 0)
    }
    // The engine was recorded under load at 2500 rpm.
    if (throttle) starter?.gain.setTargetAtTime(0.11, ctx.currentTime, 0.08)
    const fast = throttle === 2
    const reverse = throttle === -1
    const level = throttle === 0 ? 0.09 : fast ? 0.18 : reverse ? 0.12 : 0.15
    engine.source.playbackRate.setTargetAtTime(fast ? 1.37 : reverse ? .88 : 1.02, ctx.currentTime, 0.48)
    engine.gain.setTargetAtTime(level, ctx.currentTime, throttle ? 0.065 : 0.25)
  }

  function stop() {
    entry++
    throttle = null
    fade(starter)
    starter = null
    engine?.source.playbackRate.setTargetAtTime(0.52, ctx.currentTime, 0.12)
    fade(engine)
    engine = null
  }
  return { enter, drive, stop }
}
