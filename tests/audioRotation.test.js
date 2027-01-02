import { notification } from '../src/audio/effects/notification'
import { expect, test, vi } from 'vitest'
import { preferences, rotation } from '../src/audio/soundtrack/rotation'
import { musicBus } from '../src/audio/mixer/musicBus'
import { chooser } from '../src/soundtrack/pools'
import { tracks } from '../src/soundtrack/tracks'
import { director } from '../src/soundtrack/director'
import { theme } from '../src/soundtrack/theme'

const ids = tracks.map(t => t.id)
const profile = () => preferences(ids, () => null, () => {})

test('a visit has to last twenty seconds and no location is saved', () => {
  const write = vi.fn()
  const p = preferences(ids, () => null, write)
  let area = 'quiet', event
  const r = rotation(p, { location: () => area, event: () => event })
  r.sample(0)
  r.sample(19.99)
  expect(r.weight(tracks[0])).toBe(1)
  area = null
  r.sample(20)
  area = 'quiet'
  r.sample(30)
  r.sample(50)
  expect(r.weight(tracks[0])).toBeCloseTo(1.35)
  event = 'challenge'
  r.sample(51)
  expect(r.weight({ id: 'late-long' })).toBeCloseTo(1.35)
  expect(write).not.toHaveBeenCalled()
})

test('ratings change frequency even in a small pool, with no consecutive repeats', () => {
  const p = profile()
  p.rate('relaxed-village', 'favorite')
  p.rate('blueberries', 'less')
  let seed = 400
  const picks = chooser({ tracks, fallback: theme, history: [], remember() {},
    random: () => (seed = seed * 48271 % 2147483647) / 2147483647,
    weight: rotation(p).weight })
  let last
  const counts = {}
  for (let i = 0; i < 2000; i++) {
    const next = picks.pick('night', last)
    expect(next).not.toBe(last)
    counts[next.id] = (counts[next.id] ?? 0) + 1
    picks.played(next)
    last = next
  }
  expect(counts['relaxed-village']).toBeGreaterThan(counts['snowy-village'])
  expect(counts.blueberries).toBeLessThan(counts['snowy-village'] * 0.8)
  expect(counts.blueberries).toBeGreaterThan(0)
})

test('ratings, game history and volume survive reload, malformed storage remains usable', () => {
  let raw = '{'
  const load = () => preferences(ids, () => raw, (_, s) => { raw = s })
  const p = load()
  p.rate(ids[0], 'favorite')
  p.remember([ids[1]])
  p.music = 0.42
  const again = load()
  expect(again.rating(ids[0])).toBe('favorite')
  expect(again.music).toBe(0.42)
  expect(again.games).toEqual([ids[1]])
  again.rate(ids[0], null)
  expect(load().rating(ids[0])).toBeUndefined()
})

test('two hours of simulated play follow all sky changes without repeats or excessive loads', () => {
  const plan = director({ tracks, fallback: theme, weight: rotation(profile()).weight })
  const heard = [], loads = []
  for (let step = 0; step < 28800; step++) {
    const now = step / 4
    const period = ['morning','day','evening','night'][Math.floor(now / 1800)]
    const show = { period, choice:'auto', speed:1, jumped: now % 1800 === 0 }
    const commands = step ? plan.tick(now, show) : plan.start(0, show)
    for (const c of commands) {
      if (c.type === 'load') {
        loads.push(c.id)
        commands.push(...plan.ready(c.id, now))
      }
      if (c.type === 'start') heard.push(c.id)
    }
  }
  expect(heard).toEqual(expect.arrayContaining(ids))
  expect(heard.length).toBeGreaterThan(36)
  expect(heard.some((id,i) => heard[i-1] === id)).toBe(false)
  expect(loads.length).toBeLessThan(heard.length + 10)
})

test('overlapping narration restores the adjusted music level only after the final speaker', () => {
  const mixer = musicBus(profile(), 0.54)
  const gain = { setTargetAtTime: vi.fn() }
  mixer.connect({ currentTime: 7, createGain: () => ({ gain, connect() {} }) })
  const a = mixer.narrating(), b = mixer.narrating()
  mixer.volume(0.5)
  a()
  a()
  expect(gain.setTargetAtTime).toHaveBeenLastCalledWith(0.54 * 0.5 * 0.36, 7, 0.025)
  b()
  expect(gain.setTargetAtTime).toHaveBeenCalledWith(0.27, 7, 0.26)
})

test('a notification needs a running output and coalesces bursts', () => {
  const ring = notification()
  const node = { connect: () => node, disconnect: vi.fn(), frequency: {}, start: vi.fn(), stop: vi.fn(),
    gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} } }
  const ctx = { state:'suspended', currentTime: 10, createGain: () => node, createOscillator: () => node }
  ring(ctx, 1000)
  expect(node.start).not.toHaveBeenCalled()
  ctx.state = 'running'
  ring(ctx, 1001)
  ring(ctx, 1500)
  expect(node.start).toHaveBeenCalledOnce()
  node.onended()
  expect(node.disconnect).toHaveBeenCalledTimes(2)
})

test('switching off forgets the previous event and restarts the location dwell timer', () => {
  let event = 'challenge'
  const r = rotation(profile(), { location: () => 'quiet', event: () => event })
  r.sample(0)
  r.sample(25)
  expect(r.weight(tracks[0])).toBeCloseTo(1.35)
  expect(r.weight({ id: 'late-long' })).toBeCloseTo(1.35)
  r.reset()
  expect(r.weight(tracks[0])).toBe(1)
  expect(r.weight({ id: 'late-long' })).toBe(1)
  event = null
  r.sample(90)
  r.sample(109)
  expect(r.weight(tracks[0])).toBe(1)
  r.sample(110)
  expect(r.weight(tracks[0])).toBeCloseTo(1.35)
})

test('automatic playback samples the current activity before the first request and every restart', async () => {
  const { soundtrack } = await import('../src/audio/music')
  const ctx = { state: 'running', currentTime: 0, createGain: () => ({ connect() {}, gain: {} }) }
  const calls = []
  vi.useFakeTimers()
  try {
    vi.stubGlobal('AudioContext', class { constructor() { return ctx } })
    vi.stubGlobal('window', { addEventListener() {} })
    vi.stubGlobal('document', { addEventListener() {} })
    const button = { setAttribute() {}, classList: { add() {}, remove() {}, toggle() {} } }
    soundtrack(button, {
      surroundings: { event: () => { calls.push('event'); return 'challenge' } },
      sky: () => { calls.push('sky'); return { period: 'day', speed: 1 } },
      load: () => new Promise(() => {}),
    })
    button.onclick()
    expect(calls.slice(0, 2)).toEqual(['event', 'sky'])
    button.onclick()
    calls.length = 0
    vi.advanceTimersByTime(30000)
    expect(calls).toEqual([])
    ctx.currentTime = 30
    button.onclick()
    expect(calls.slice(0, 2)).toEqual(['event', 'sky'])
    button.onclick()
  } finally {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  }
})
