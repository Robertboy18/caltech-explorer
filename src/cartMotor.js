import ignitionUrl from './audio/cart-ignition.wav'
import engineUrl from './audio/cart-engine.wav'

export function cartMotor() {
  let ctx, starter, engine, throttle = 0, entry = 0
  const samples = new Map()

  // Unlock audio in the input handler, then decode each recording only once.
  async function load(url) {
    try {
      ctx ??= new AudioContext()
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      if (!samples.has(url)) {
        samples.set(url, fetch(url)
          .then(response => response.arrayBuffer())
          .then(bytes => ctx.decodeAudioData(bytes)))
      }
      return await samples.get(url)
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

  async function drive(next) {
    if (next === throttle) return
    if (!next) return stop()
    throttle = next
    if (!engine) {
      const buffer = await load(engineUrl)
      if (!buffer || !throttle || engine) return
      starter?.gain.setTargetAtTime(0.11, ctx.currentTime, 0.08)
      engine = play(buffer, true, 0.52, 0)
    }
    // The engine was recorded under load at 2500 rpm.
    const fast = throttle === 2
    engine.source.playbackRate.setTargetAtTime(fast ? 1.37 : 1.02, ctx.currentTime, 0.48)
    engine.gain.setTargetAtTime(fast ? 0.18 : 0.15, ctx.currentTime, 0.065)
  }

  function stop() {
    entry++
    throttle = 0
    fade(starter)
    starter = null
    engine?.source.playbackRate.setTargetAtTime(0.52, ctx.currentTime, 0.12)
    fade(engine)
    engine = null
  }
  return { enter, drive, stop }
}
