// Synthesized ball sounds. They join the app's own audio output, so they are
// heard only while the visitor has music or campus sounds turned on.

/** @param {()=>AudioContext|undefined} output the context now sounding, if any */
export function kickSounds(output) {
  let noise, noiseFor

  // Shaped loudness from silence, up and away again.
  function envelope(ctx, at, level, attack, length) {
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(level, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
    gain.connect(ctx.destination)
    return gain
  }
  function tone(ctx, { type = 'sine', from, to = from, at, level, attack = 0.005, length }) {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + length)
    osc.connect(envelope(ctx, at, level, attack, length))
    osc.start(at)
    osc.stop(at + length + 0.02)
  }
  function hiss(ctx, { pitch, q, at, level, attack, length }) {
    if (noiseFor !== ctx) {
      noiseFor = ctx
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    const source = ctx.createBufferSource()
    source.buffer = noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = pitch
    filter.Q.value = q
    source.connect(filter).connect(envelope(ctx, at, level, attack, length))
    source.start(at)
    source.stop(at + length + 0.02)
  }

  return {
    /** @param {number} speed of the ball in m/s: harder is louder */
    kick(speed) {
      const ctx = output()
      if (!ctx) return
      const at = ctx.currentTime, force = Math.min(1, speed / 25)
      tone(ctx, { from: 190, to: 55, at, level: 0.1 + 0.25 * force, length: 0.14 })
      hiss(ctx, { pitch: 1700, q: 0.8, at, level: 0.04 + 0.12 * force, attack: 0.003, length: 0.05 })
    },
    goal() {
      const ctx = output()
      if (!ctx) return
      const at = ctx.currentTime
      // Two whistle blasts over a swelling crowd.
      for (const [delay, length] of [[0, 0.22], [0.3, 0.6]])
        for (const pitch of [2250, 2390])
          tone(ctx, { type: 'triangle', from: pitch, at: at + delay, level: 0.045, attack: 0.02, length })
      hiss(ctx, { pitch: 900, q: 0.5, at: at + 0.1, level: 0.22, attack: 0.5, length: 1.9 })
    },
  }
}
