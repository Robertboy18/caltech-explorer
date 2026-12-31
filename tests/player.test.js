import { afterEach, expect, test, vi } from 'vitest'
import { player, gainFor } from '../src/soundtrack/player'

afterEach(() => vi.useRealTimers())

const tracks = [
  { id: 'loop', bpm: 120, bars: 16, lufs: -12 },
  { id: 'other', bpm: 120, bars: 16, lufs: -29 },
  { id: 'ending', bpm: 120, seconds: 60, lufs: -12 },
  { id: 'theme', bpm: 84, bars: 8, lufs: -30.15, render: true },
]

function setup({ load = async (track) => ({ id: track.id }) } = {}) {
  const sources = [], gains = [], ready = [], failed = [], lost = []
  const param = () => {
    const events = []
    const note = (kind) => (...args) => events.push([kind, ...args])
    return { value: 1, events, setValueAtTime: note('set'), linearRampToValueAtTime: note('line'),
      exponentialRampToValueAtTime: note('curve'), cancelScheduledValues: note('cancel') }
  }
  const node = (extra) => ({ connect: vi.fn((target) => target), disconnect: vi.fn(), ...extra })
  const ctx = {
    currentTime: 0,
    createGain() {
      gains.push(node({ gain: param() }))
      return gains.at(-1)
    },
    createBufferSource() {
      sources.push(node({ start: vi.fn(), stop: vi.fn() }))
      return sources.at(-1)
    },
  }
  const deck = player(ctx, {}, { tracks, load, ready: (id) => ready.push(id), failed: (id) => failed.push(id),
    lost: (voice) => lost.push(voice) })
  const settle = () => new Promise((resolve) => setTimeout(resolve))
  const start = async (voice, id, at = 1, extra = {}) => {
    deck.obey({ type: 'load', id })
    await settle()
    const track = tracks.find((t) => t.id === id)
    deck.obey({ type: 'start', voice, id, at, offset: 0, loop: !!track.bars, fadeIn: 0.03, ...extra })
    // Each voice has a level and then a fader.
    return { source: sources.at(-1), level: gains.at(-2), fader: gains.at(-1) }
  }
  return { deck, ctx, sources, gains, ready, failed, lost, settle, start }
}

test('every recording is brought to the loudness the theme had on the music bus', () => {
  const output = (track) => track.lufs + 20 * Math.log10(gainFor(track) * 0.54)
  for (const track of tracks) expect(output(track)).toBeCloseTo(-35.5, 5)
  expect(gainFor(tracks[3])).toBeCloseTo(1, 2)
})

test('a loop repeats the middle of its padded file and starts where it is told', async () => {
  const { start } = setup()
  const { source } = await start(1, 'loop', 4, { offset: 6 })
  expect(source).toMatchObject({ loop: true, loopStart: 0.5, loopEnd: 32.5 })
  expect(source.start).toHaveBeenCalledWith(4, 6.5)
})

test('a written ending and the rendered theme are not padded', async () => {
  const { start } = setup()
  const ending = await start(1, 'ending', 2)
  expect(ending.source.loop).toBeFalsy()
  expect(ending.source.start).toHaveBeenCalledWith(2, 0)
  const theme = await start(2, 'theme', 3)
  expect(theme.source).toMatchObject({ loop: true, loopStart: 0, loopEnd: (8 * 240) / 84 })
})

test('a fade halves by its middle, reaches -30 dB at its end, then stops the source', async () => {
  const { deck, start } = setup()
  const { source, fader } = await start(1, 'loop')
  fader.gain.events.length = 0
  deck.obey({ type: 'leave', voice: 1, from: 10, to: 12 })
  expect(fader.gain.events).toEqual([
    ['cancel', 10], ['set', 1, 10], ['curve', 0.5, 11], ['curve', 0.0316, 12], ['line', 0, 12.15],
  ])
  expect(source.stop).toHaveBeenLastCalledWith(expect.closeTo(12.17, 5))
})

test('a new fade during an old one starts from where the old one had got to', async () => {
  const { deck, ctx, start } = setup()
  const { fader } = await start(1, 'loop')
  deck.obey({ type: 'leave', voice: 1, from: 10, to: 14 })
  ctx.currentTime = 12
  fader.gain.events.length = 0
  deck.obey({ type: 'leave', voice: 1, from: 12, to: 12.6 })
  expect(fader.gain.events[1]).toEqual(['set', 0.5, 12])
})

test('staying ramps back up and puts the stop off', async () => {
  const { deck, ctx, start } = setup()
  const { source, fader } = await start(1, 'loop')
  deck.obey({ type: 'leave', voice: 1, from: 10, to: 12 })
  ctx.currentTime = 9
  fader.gain.events.length = 0
  deck.obey({ type: 'stay', voice: 1 })
  expect(fader.gain.events.at(-1)).toEqual(['line', 1, 9.3])
  expect(source.stop.mock.calls.at(-1)[0]).toBeGreaterThan(86000)
})

test('a cancelled start never sounds and is disconnected', async () => {
  const { deck, start } = setup()
  const { source } = await start(1, 'loop', 50)
  deck.obey({ type: 'cancel', voice: 1 })
  expect(source.stop).toHaveBeenCalledWith()
  expect(source.disconnect).toHaveBeenCalled()
})

test('a newer request drops the older download, and one is never fetched twice at once', async () => {
  const waiting = []
  const load = vi.fn((track, ctx, signal) => new Promise((resolve) => waiting.push({ track, signal, resolve })))
  const { deck, ready, failed, settle } = setup({ load })
  deck.obey({ type: 'load', id: 'loop' })
  deck.obey({ type: 'load', id: 'loop' })
  expect(load).toHaveBeenCalledTimes(1)
  deck.obey({ type: 'load', id: 'other' })
  expect(waiting[0].signal.aborted).toBe(true)
  for (const { resolve } of waiting) resolve({})
  await settle()
  expect(ready).toEqual(['other'])
  expect(failed).toEqual([])
})

test('a download that hangs is given up and reported', async () => {
  vi.useFakeTimers()
  const load = (track, ctx, signal) =>
    new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(Error('aborted'))))
  const { deck, failed } = setup({ load })
  deck.obey({ type: 'load', id: 'loop' })
  await vi.advanceTimersByTimeAsync(20001)
  expect(failed).toEqual(['loop'])
})

test('only the sounding and the next recording are kept in memory', async () => {
  const load = vi.fn(async (track) => ({ id: track.id }))
  const { deck, start, settle, sources } = setup({ load })
  await start(1, 'loop')
  await start(2, 'other')
  sources[0].onended()
  deck.obey({ type: 'load', id: 'ending' })
  await settle()
  // 'loop' was let go, so it is fetched again; 'other' is still sounding.
  deck.obey({ type: 'load', id: 'other' })
  deck.obey({ type: 'load', id: 'loop' })
  await settle()
  expect(load.mock.calls.map(([t]) => t.id)).toEqual(['loop', 'other', 'ending', 'loop'])
})

test('switching off fades and stops every voice and abandons downloads', async () => {
  const signals = []
  const load = (track, ctx, signal) => {
    if (track.id === 'loop') return Promise.resolve({})
    signals.push(signal)
    return new Promise(() => {})
  }
  const { deck, ctx, start } = setup({ load })
  const { source, fader } = await start(1, 'loop')
  deck.obey({ type: 'load', id: 'other' })
  ctx.currentTime = 5
  deck.obey({ type: 'silence' })
  expect(fader.gain.events.at(-1)).toEqual(['line', 0, 5.25])
  expect(source.stop).toHaveBeenLastCalledWith(5.27)
  expect(signals[0].aborted).toBe(true)
})

// An AudioParam that follows the specification closely enough to hear a jump.
function modelParam() {
  let events = []
  const add = (type) => (value, time) => {
    events = [...events, { type, value, time }].sort((a, b) => a.time - b.time)
  }
  return {
    value: 1,
    setValueAtTime: add('set'),
    linearRampToValueAtTime: add('line'),
    exponentialRampToValueAtTime: add('curve'),
    cancelScheduledValues: (time) => { events = events.filter((e) => e.time < time) },
    at(time) {
      let value = 0, from = 0
      for (const e of events) {
        if (e.time <= time) {
          value = e.value
          from = e.time
          continue
        }
        if (e.type === 'set') return value
        const k = (time - from) / (e.time - from)
        return e.type === 'line' ? value + (e.value - value) * k : value * (e.value / value) ** k
      }
      return value
    },
  }
}

test('a fade asked for during another never brings the level back up', async () => {
  const { deck, ctx, start } = setup()
  const { fader } = await start(1, 'loop', 1)
  const gain = modelParam()
  gain.setValueAtTime(0, 1)
  gain.linearRampToValueAtTime(1, 1.03)
  Object.assign(fader.gain, gain, { events: [] })
  deck.obey({ type: 'leave', voice: 1, from: 10, to: 14 })
  ctx.currentTime = 11
  const before = gain.at(11)
  // The next beat is a little way off.
  deck.obey({ type: 'leave', voice: 1, from: 11.5, to: 12.1 })
  let last = before
  for (let t = 11; t <= 12.3; t += 0.05) {
    expect(gain.at(t)).toBeLessThanOrEqual(last + 1e-6)
    last = gain.at(t)
  }
  expect(gain.at(11.25)).toBeLessThan(before)
  expect(gain.at(12.25)).toBeCloseTo(0, 5)
})

test('a gentle start comes in 8 dB down and takes four bars to reach full level', async () => {
  const { deck, ctx, start } = setup()
  const { fader } = await start(1, 'loop', 4, { gentle: true })
  expect(fader.gain.events).toEqual([['set', 0, 4], ['line', 0.4, 4.03], ['line', 1, 12]])
  // A fade asked for half way up starts from the level reached.
  ctx.currentTime = 8
  fader.gain.events.length = 0
  deck.obey({ type: 'leave', voice: 1, from: 8, to: 10 })
  expect(fader.gain.events[1][1]).toBeCloseTo(0.4 + (0.6 * (8 - 4.03)) / (12 - 4.03), 5)
})

test('asking again for a download that was dropped while decoding fetches it again', async () => {
  const waiting = []
  const load = vi.fn((track) => new Promise((resolve) => waiting.push({ track, resolve })))
  const { deck, ready, settle } = setup({ load })
  for (const id of ['loop', 'other', 'loop']) deck.obey({ type: 'load', id })
  for (const { resolve } of waiting) resolve({})
  await settle()
  expect(ready).toEqual(['loop'])
})

test('a start whose recording has gone is reported, not played as silence', async () => {
  const { deck, lost, sources } = setup()
  deck.obey({ type: 'start', voice: 1, id: 'loop', at: 1, offset: 0, loop: true, fadeIn: 0.03 })
  expect(sources).toHaveLength(0)
  expect(lost).toEqual([1])
})

test('switching off lets the recordings go', async () => {
  const load = vi.fn(async () => ({}))
  const { deck, start, settle } = setup({ load })
  await start(1, 'loop')
  deck.obey({ type: 'silence' })
  deck.obey({ type: 'load', id: 'loop' })
  await settle()
  expect(load).toHaveBeenCalledTimes(2)
})

test('a download that keeps arriving is not given up', async () => {
  vi.useFakeTimers()
  let progress, finish
  const load = (track, ctx, signal, onData) =>
    new Promise((resolve, reject) => {
      progress = onData
      finish = () => resolve({})
      signal.addEventListener('abort', () => reject(Error('aborted')))
    })
  const { deck, failed, ready } = setup({ load })
  deck.obey({ type: 'load', id: 'loop' })
  for (let i = 0; i < 6; i++) {
    await vi.advanceTimersByTimeAsync(15000)
    progress()
  }
  finish()
  await vi.advanceTimersByTimeAsync(1)
  expect(failed).toEqual([])
  expect(ready).toEqual(['loop'])
})

test('a mute during a long crossfade starts at the actual level, even on a second toggle', async () => {
  const { deck, ctx, start } = setup()
  const { source, fader } = await start(1, 'loop')
  ctx.currentTime = 4
  deck.obey({ type: 'silence', fade: 3 })
  expect(fader.gain.events.at(-1)).toEqual(['line', 0, 7])
  ctx.currentTime = 5.5
  deck.obey({ type: 'silence' })
  expect(fader.gain.events.at(-2)).toEqual(['set', 0.5, 5.5])
  expect(source.stop).toHaveBeenLastCalledWith(5.77)
})

test('a softer entrance reaches its opening level first and its full level later', async () => {
  const { start } = setup()
  const { fader } = await start(1, 'loop', 4, { fadeIn: 2, blend: true })
  expect(fader.gain.events[1][1]).toBeLessThan(0.8)
  expect(fader.gain.events[2][1]).toBe(1)
  expect(fader.gain.events[2][2]).toBeGreaterThan(7)
})

test('skipping during a rise preserves the ramp up to the next beat', async () => {
  const { deck, ctx, start } = setup()
  const { fader } = await start(1, 'loop', 1, { fadeIn: 2 })
  const gain = modelParam()
  gain.setValueAtTime(0, 1)
  gain.linearRampToValueAtTime(1, 3)
  Object.assign(fader.gain, gain)
  ctx.currentTime = 1.2
  deck.obey({ type: 'leave', voice: 1, from: 1.6, to: 3.8 })
  expect(gain.at(1.4)).toBeCloseTo(0.2, 5)
  expect(gain.at(1.59999)).toBeCloseTo(gain.at(1.6), 4)
})

test('cutting back during a restored loop follows the actual recovery level', async () => {
  const { start, deck, ctx } = setup()
  const { fader } = await start(1, 'loop')
  ctx.currentTime = 3
  deck.obey({ type: 'leave', voice: 1, from: 3, to: 5 })
  ctx.currentTime = 4
  deck.obey({ type: 'stay', voice: 1 })
  ctx.currentTime = 4.15
  deck.obey({ type: 'silence' })
  expect(fader.gain.events.at(-2)[1]).toBeCloseTo(0.75)
})

test('a paired handoff samples only the recent audio, even after restoring a loop', async () => {
  const copyFromChannel = vi.fn(data => data.fill(0.08))
  const buffer = { length: 48000 * 240, sampleRate: 48000, copyFromChannel }
  const { start, deck, ctx } = setup({ load: async () => buffer })
  await start(1, 'loop')
  ctx.currentTime = 8
  deck.obey({ type: 'leave', voice: 1, from: 8, to: 10 })
  ctx.currentTime = 8.5
  deck.obey({ type: 'stay', voice: 1 })
  ctx.currentTime = 11
  deck.obey({ type: 'silence', fade: 4, pair: true })
  expect(copyFromChannel).toHaveBeenCalledOnce()
  const [samples, channel, offset] = copyFromChannel.mock.calls[0]
  expect(samples.length).toBeLessThanOrEqual(2 * 48000)
  expect(channel).toBe(0)
  expect(offset + samples.length).toBe(10.5 * 48000)
})

test('a quiet return keeps the game tail while the campus recording reloads', async () => {
  const buffer = { length: 48000 * 240, sampleRate: 48000, copyFromChannel: () => {} }
  const { start, deck, ctx } = setup({ load: async () => buffer })
  const { source } = await start(1, 'loop')
  ctx.currentTime = 4
  deck.obey({ type: 'silence', fade: 5.3, pair: true })
  expect(source.stop.mock.lastCall[0]).toBeCloseTo(9.32)
})

test('a loud entrance after a quiet bar starts lower than a matched one and recovers gradually', async () => {
  async function transition(amplitude) {
    const copyFromChannel = vi.fn(data => data.fill(amplitude))
    const { start, deck } = setup({ load: async t => ({
      length: 48000 * 80, sampleRate: 48000,
      copyFromChannel: t.id === 'loop' ? data => data.fill(0.12) : copyFromChannel,
    }) })
    await start(1, 'loop')
    deck.obey({ type: 'leave', voice: 1, from: 10, to: 12, pair: true })
    const { fader } = await start(2, 'ending', 10, { offset: 6, fadeIn: 2, pair: true, blend: true })
    expect(copyFromChannel).toHaveBeenCalledOnce()
    const [audio, , offset] = copyFromChannel.mock.calls[0]
    expect(audio.length).toBeLessThanOrEqual(2 * 48000)
    expect(offset).toBeGreaterThanOrEqual(6 * 48000)
    const events = fader.gain.events
    expect(events.at(-1)[1]).toBe(1)
    expect(events.at(-1)[2]).toBeGreaterThanOrEqual(16)
    return events.at(-2)[1]
  }
  expect(await transition(0.48)).toBeLessThan(await transition(0.12) * 0.8)
})

test('a short visit to a game can release the fade instead of decoding a second copy', async () => {
  const { start, deck, ctx, sources } = setup()
  const { source, fader } = await start(1, 'loop')
  ctx.currentTime = 9
  deck.obey({ type: 'silence', pair: true, fade: 3.8, incomingReady: true })
  ctx.currentTime = 10
  expect(deck.recoverable(1)).toBe(true)
  deck.obey({ type: 'stay', voice: 1, fadeIn: 3.8 })
  expect(fader.gain.events.at(-1)).toEqual(['line', 1, 13.8])
  expect(source.stop.mock.lastCall[0]).toBeGreaterThan(1000)
  expect(sources).toHaveLength(1)
  expect(deck.recoverable(1)).toBe(false)
  deck.obey({ type: 'silence', pair: true, fade: 3.8, incomingReady: true })
  ctx.currentTime = 14
  expect(deck.recoverable(1)).toBe(false)
})
