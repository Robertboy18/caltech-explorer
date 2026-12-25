// The voices the pieces are played on: a few sine or triangle partials per
// note, a shared room made of decaying noise, and a filter to take the edge off.

/** A generated impulse response: a small, soft hall with no file to fetch. */
function hall(ctx, seconds = 1.8) {
  const length = Math.round(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate)
  let seed = 7
  const noise = () => ((seed = (seed * 48271) % 2147483647) / 2147483647) * 2 - 1
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    for (let i = 0; i < length; i++) data[i] = noise() * (1 - i / length) ** 3
  }
  return buffer
}

/**
 * Play notes into `output`. Older or stripped-down audio contexts lack the
 * filter, reverb or panning; the notes still sound without them.
 */
export function synth(ctx, output) {
  const voices = new Set()
  let mix = output
  if (ctx.createBiquadFilter) {
    const air = ctx.createBiquadFilter()
    air.type = 'lowpass'
    air.frequency.value = 6500
    air.connect(output)
    mix = air
  }
  let reverb
  if (ctx.createConvolver && ctx.createBuffer) {
    reverb = ctx.createConvolver()
    reverb.buffer = hall(ctx)
    const wet = ctx.createGain()
    wet.gain.value = 0.55
    reverb.connect(wet).connect(mix)
  }
  // Where each part sits between the ears, and how much of it reaches the room.
  const parts = {}
  for (const [part, pan] of [['pad', -0.15], ['bass', 0], ['arp', 0.35], ['lead', -0.1], ['echo', -0.45]]) {
    const input = ctx.createGain()
    const send = ctx.createGain()
    // Keeps the average close to the level the single theme always had.
    input.gain.value = 1.45
    send.gain.value = 0
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = pan
      input.connect(panner).connect(mix)
      if (reverb) panner.connect(send).connect(reverb)
    } else {
      input.connect(mix)
      if (reverb) input.connect(send).connect(reverb)
    }
    parts[part] = { input, send }
  }

  function note(part, voice, midi, time, seconds, gain) {
    const { input, send } = parts[part]
    const frequency = 440 * 2 ** ((midi - 69) / 12)
    send.gain.setValueAtTime(part === 'bass' ? 0 : voice.room, time)
    for (const [ratio, level] of voice.partials) {
      const osc = ctx.createOscillator(),
        g = ctx.createGain()
      osc.type = voice.wave ?? 'sine'
      osc.frequency.value = frequency * ratio
      osc.connect(g).connect(input)
      // Upper partials die away first, as they do on a struck bar or bell.
      const end = time + (ratio > 1.5 ? seconds * 0.45 : seconds)
      g.gain.setValueAtTime(0.00001, time)
      g.gain.exponentialRampToValueAtTime(gain * level, time + voice.attack)
      g.gain.exponentialRampToValueAtTime(0.00001, Math.max(end, time + voice.attack + 0.05))
      voices.add(osc)
      osc.onended = () => voices.delete(osc)
      osc.start(time)
      osc.stop(time + seconds + 0.03)
    }
  }

  function silence(time) {
    for (const voice of voices) voice.stop(time)
    voices.clear()
  }

  return { note, silence }
}
