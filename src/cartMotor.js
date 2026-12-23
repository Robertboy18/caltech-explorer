import engineUrl from './audio/cart-engine.wav'

// A soft hum under the soundtrack, heard only while the cart moves. The
// recording was made under load at 2500 rpm, so it is pitched down and
// filtered to take the edge off. Levels are far below the music.
const gears = {
  '-1': { rate: 0.74, level: 0.018 },
  0: { rate: 0.82, level: 0 },
  1: { rate: 0.82, level: 0.022 },
  2: { rate: 0.96, level: 0.028 },
}

// `music` returns the AudioContext the soundtrack is playing through, or
// nothing while the music is off.
export function cartMotor(music) {
  // null is parked, 0 at rest, -1 backing up, 1 cruise and 2 boosted.
  let throttle = null, output, recording, voice

  function start(ctx, buffer) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = gears[0].rate
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 650
    filter.Q.value = -3
    const volume = ctx.createGain()
    volume.gain.value = 0
    source.connect(filter).connect(volume).connect(ctx.destination)
    source.start()
    return { ctx, source, gain: volume.gain }
  }

  function fade() {
    if (!voice) return
    const now = voice.ctx.currentTime
    voice.gain.setTargetAtTime(0, now, 0.12)
    voice.source.stop(now + 0.6)
    voice = undefined
  }

  async function play(ctx) {
    try {
      recording ??= fetch(engineUrl)
        .then(response => response.arrayBuffer())
        .then(bytes => ctx.decodeAudioData(bytes))
      const buffer = await recording
      // The driver may have parked, or stopped the music, while it loaded.
      if (output !== ctx) return
      voice ??= start(ctx, buffer)
      const { rate, level } = gears[throttle]
      const now = ctx.currentTime
      voice.source.playbackRate.setTargetAtTime(rate, now, 0.5)
      voice.gain.setTargetAtTime(level, now, 0.25)
    } catch {
      // The download may have failed. The next gear change retries.
      recording = undefined
    }
  }

  // Called every frame while driving, so only changes reach the speaker.
  function drive(next) {
    const ctx = music()
    if (next === throttle && ctx === output) return
    throttle = next
    output = ctx
    if (!ctx) return fade()
    return play(ctx)
  }

  function stop() {
    throttle = null
    output = undefined
    fade()
  }
  return { drive, stop }
}
