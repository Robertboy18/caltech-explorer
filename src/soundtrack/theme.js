// The synthesised theme the campus started with. It is rendered once into a
// seamless loop, so it can stand in when a recording cannot be fetched, or play
// when chosen, through the same player as the recordings.

const bpm = 84
const bars = 8
const chords = [
  [50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 59, 61],
  [42, 49, 57, 61], [47, 54, 62, 66], [43, 50, 57, 59], [45, 52, 56, 62],
]
const lead = [
  78, 0, 76, 73, 0, 69, 73, 0, 74, 0, 0, 73, 71, 0, 69, 0, 66, 0, 71, 0, 74,
  73, 71, 0, 69, 0, 73, 0, 76, 0, 0, 0,
]

function note(ctx, midi, time, length, gain, type = 'sine') {
  const osc = ctx.createOscillator()
  const level = ctx.createGain()
  osc.type = type
  osc.frequency.value = 440 * 2 ** ((midi - 69) / 12)
  osc.connect(level).connect(ctx.destination)
  level.gain.setValueAtTime(0.00001, time)
  level.gain.exponentialRampToValueAtTime(gain, time + 0.035)
  level.gain.exponentialRampToValueAtTime(0.00001, time + length)
  osc.start(time)
  osc.stop(time + length + 0.03)
}

function phrase(ctx, from) {
  const eighth = 60 / bpm / 2
  for (let beat = 0; beat < bars * 8; beat++) {
    const chord = chords[Math.floor(beat / 8)]
    const step = beat % 8
    const at = from + beat * eighth
    if (step === 0 || step === 4) note(ctx, chord[0] - 12, at, 2, 0.16)
    if (!step) for (const n of chord) note(ctx, n, at, 4, 0.035, 'triangle')
    note(ctx, chord[[0, 1, 2, 3, 1, 3, 2, 1][step]] + 12, at, 1.1, 0.043)
    const melody = lead[beat % 32]
    if (!melody) continue
    note(ctx, melody, at, 1.8, 0.068)
    note(ctx, melody + 12, at, 0.31, 0.015)
    note(ctx, melody, at + 0.51, 1.2, 0.018)
  }
}

/** One eight-bar cycle, including the ring of the cycle before it. */
export async function renderTheme(sampleRate) {
  const seconds = (bars * 240) / bpm
  const length = Math.round(seconds * sampleRate)
  const offline = new OfflineAudioContext(1, length * 2, sampleRate)
  phrase(offline, 0)
  phrase(offline, seconds)
  const twice = await offline.startRendering()
  const loop = offline.createBuffer(1, length, sampleRate)
  loop.getChannelData(0).set(twice.getChannelData(0).subarray(length))
  return loop
}

export const theme = {
  id: 'theme',
  title: 'Olive Walk (original theme)',
  artist: 'Caltech Explorer',
  pools: [],
  bpm,
  bars,
  lufs: -30.15,
  render: renderTheme,
}
