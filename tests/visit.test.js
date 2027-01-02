import { afterEach, expect, test, vi } from 'vitest'
import { cafe, resetCafeOrder } from '../src/gameplay/cafe'
import { campusShifts } from '../src/gameplay/walkers'
import { soundtrack } from '../src/audio/music'

afterEach(() => {
  resetCafeOrder()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('restore the pending ticket across room eviction without extending preparation', () => {
  let cookie = ''
  vi.stubGlobal('document', {
    get cookie() { return cookie },
    set cookie(value) { cookie = value.split(';')[0] },
  })
  vi.stubGlobal('location', { href: 'https://example.org/campus/#inside-051' })
  vi.useFakeTimers()
  const register = {x: 3.5, z: -4.2}, pickup = {x: 1, z: 1}
  cafe([]).action(register, 0)[1](true)
  vi.advanceTimersByTime(3000)
  const next = cafe([])
  expect(next.label(5100)).toMatch(/Making/)
  expect(next.label(5200)).toMatch(/Pick up/)
  const [label, collect] = next.action(pickup, 5300)
  expect(label).toContain('croissant')
  collect()
  expect(cafe([]).label(5400)).toBe('Red Door · Café')
  next.action(register, 5400)[1]()
  vi.advanceTimersByTime(86400001)
  expect(cafe([]).label(performance.now())).toBe('Red Door · Café')
})

test('use only available footways and retain the Mall meeting point', () => {
  const route = (x,z) => ({ x, z, dx: 1, dz: 0, length: 18 })
  const people = Array.from({ length: 16 }, (_, i) => route(-290, i*25))
  const routes = [route(-30,-65), route(128,34), route(-128,310), route(200,100)]
  campusShifts(people, routes).forEach((group,i) => {
    expect(group[0]).toBe(people[0])
    expect(group.filter(r => !people.includes(r))).toEqual([routes[i]])
  })
})

test('a second tap cancels music even while the default output opens', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', { addEventListener() {} })
  vi.stubGlobal('document', { addEventListener() {} })
  const output = Promise.withResolvers()
  const volume = vi.fn()
  vi.stubGlobal('AudioContext', class {
    state = 'running'
    constructor(options) { this.sinkId = options.sinkId }
    setSinkId() { return output.promise }
    createGain() { return { gain: { setTargetAtTime: volume }, connect() {} } }
  })
  const button = { classList: { toggle() {} }, setAttribute: vi.fn() }
  soundtrack(button)
  button.onclick()
  button.onclick()
  output.resolve()
  await vi.advanceTimersByTimeAsync(1000)
  expect(volume).not.toHaveBeenCalled()
  expect(button.setAttribute).toHaveBeenLastCalledWith('aria-pressed', 'false')
})

// A context that records what the soundtrack schedules.
function audio(sources) {
  const param = () => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} })
  const node = (extra) => ({ connect: (target) => target, disconnect() {}, ...extra })
  return class {
    currentTime = 2
    state = 'running'
    sampleRate = 48000
    createGain() { return node({ gain: param() }) }
    createBufferSource() {
      const source = node({ start: vi.fn(), stop: vi.fn() })
      sources.push(source)
      return source
    }
  }
}

function soundtrackWith(sources) {
  vi.useFakeTimers()
  vi.stubGlobal('window', { addEventListener() {} })
  vi.stubGlobal('document', { addEventListener() {} })
  vi.stubGlobal('AudioContext', audio(sources))
  const button = { classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {} }
  const output = soundtrack(button, { load: async () => ({}) })
  return { button, output }
}

test('the cart can use the soundtrack output only while music plays', async () => {
  const { button, output } = soundtrackWith([])
  expect(output()).toBeUndefined()
  button.onclick()
  expect(output()).toBeInstanceOf(AudioContext)
  button.onclick()
  expect(output()).toBeUndefined()
})

test('switching the music off stops what was scheduled, and on starts it again', async () => {
  const sources = []
  const { button } = soundtrackWith(sources)
  button.onclick()
  await vi.advanceTimersByTimeAsync(500)
  expect(sources).toHaveLength(1)
  expect(sources[0].start).toHaveBeenCalledWith(2.1, 0.5)
  button.onclick()
  expect(sources[0].stop).toHaveBeenLastCalledWith(2.27)
  button.onclick()
  await vi.advanceTimersByTimeAsync(500)
  expect(sources).toHaveLength(2)
  button.onclick()
})

test('a game clears the loading indicator if its recording arrives before the campus music', async () => {
  const { gameScore } = await import('../src/soundtrack/gameScore')
  vi.useFakeTimers()
  vi.stubGlobal('window', { addEventListener() {} })
  vi.stubGlobal('document', { addEventListener() {} })
  vi.stubGlobal('AudioContext', audio([]))
  const remove = vi.fn()
  const button = { classList: { toggle() {}, add() {}, remove }, setAttribute() {} }
  soundtrack(button, {
    games: {
      create: gameScore, activity: () => 'board', heard: vi.fn(),
      catalog: {
        games: [{ key: 'board', pools: ['focus'] }],
        tracks: [{ id: 'focus', category: 'focus', seconds: 60, lufs: -20 }],
      },
    },
    load: (t) => t.id === 'focus' ? Promise.resolve({}) : new Promise(() => {}),
  })
  button.onclick()
  await vi.advanceTimersByTimeAsync(500)
  expect(remove).toHaveBeenCalledWith('loading')
  button.onclick()
})
