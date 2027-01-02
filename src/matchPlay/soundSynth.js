// The match's noises, built from oscillators and one buffer of white noise.

const noises = new WeakMap()

function noise(ctx) {
  let buffer = noises.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    noises.set(ctx, buffer)
  }
  return buffer
}

// Shaped loudness from silence, up and away again.
function envelope(ctx, out, at, level, attack, length) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(level, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  gain.connect(out)
  return gain
}

/**
 * @param {AudioContext} ctx
 * @param {AudioNode} out  where every noise goes
 */
export function synth(ctx, out) {
  function tone({ type = 'sine', from, to = from, delay = 0, level, attack = 0.005, length }) {
    const at = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + length)
    osc.connect(envelope(ctx, out, at, level, attack, length))
    osc.start(at)
    osc.stop(at + length + 0.02)
  }
  function hiss({ pitch, q, delay = 0, level, attack = 0.003, length }) {
    const at = ctx.currentTime + delay
    const source = ctx.createBufferSource()
    source.buffer = noise(ctx)
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = pitch
    filter.Q.value = q
    source.connect(filter).connect(envelope(ctx, out, at, level, attack, length))
    source.start(at)
    source.stop(at + length + 0.02)
  }
  // A pea whistle is two close high notes beating against each other.
  const blast = (delay, length, level) => {
    for (const from of [2250, 2390]) tone({ type: 'triangle', from, delay, level, attack: 0.02, length })
  }
  const thud = (level, from = 150) => {
    tone({ from, to: from / 3, level, length: 0.12 })
    hiss({ pitch: 600, q: 0.8, level: level / 3, length: 0.06 })
  }
  const crowd = (level, length, pitches) => {
    for (const pitch of pitches) hiss({ pitch, q: 0.7, delay: 0.08, level, attack: length / 5, length })
  }

  return {
    /** @param {number} force 0..1 */
    kick(force) {
      tone({ from: 190, to: 55, level: 0.1 + 0.25 * force, length: 0.14 })
      hiss({ pitch: 1700, q: 0.8, level: 0.04 + 0.12 * force, length: 0.05 })
    },
    touch: (force) => thud(0.05 + 0.1 * force),
    slide: () => hiss({ pitch: 950, q: 0.6, level: 0.08, attack: 0.05, length: 0.45 }),
    /** A ringing clank off the woodwork. @param {number} force 0..1 */
    post(force) {
      for (const [from, part] of [[523, 1], [1244, 0.6], [2093, 0.3]])
        tone({ from, level: (0.05 + 0.14 * force) * part, length: 0.55 })
    },
    net: () => hiss({ pitch: 3200, q: 0.5, level: 0.16, attack: 0.02, length: 0.5 }),
    call: () => tone({ type: 'triangle', from: 520, to: 780, level: 0.07, attack: 0.02, length: 0.16 }),
    beep: () => tone({ from: 880, level: 0.08, length: 0.11 }),
    peep: () => blast(0, 0.14, 0.03),
    /** @param {number} blasts  the last one is held */
    whistle(blasts = 1) {
      for (let i = 0; i < blasts; i++) blast(i * 0.3, i === blasts - 1 ? 0.55 : 0.2, 0.05)
    },
    ooh: () => crowd(0.09, 0.9, [520]),
    /** Notes after the whistle as a card is shown: two, or three low ones for red. */
    card(red) {
      for (let i = 0; i < (red ? 3 : 2); i++)
        tone({ type: 'square', from: red ? 330 : 660, delay: 0.6 + i * 0.14, level: 0.04, length: 0.1 })
    },
    /** @param {number} volume 0..1 */
    cheer: (volume) => crowd(0.24 * volume, 2.6, [750, 1300, 2100]),
  }
}
