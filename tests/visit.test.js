import { afterEach, expect, test, vi } from 'vitest'
import { cafe, resetCafeOrder } from '../src/cafe'
import { campusShifts } from '../src/walkers'
import { soundtrack } from '../src/music'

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

test('the cart can use the soundtrack output only while music plays', () => {
  vi.useFakeTimers()
  const connect = target => target
  vi.stubGlobal('window', {addEventListener() {}})
  vi.stubGlobal('document', {addEventListener() {}})
  vi.stubGlobal('AudioContext', class {
    currentTime = 0
    state = 'running'
    createGain() {
      return { connect, gain: {setValueAtTime(){}, setTargetAtTime(){}, exponentialRampToValueAtTime(){}} }
    }
    createOscillator() {
      return { connect, frequency: {}, start() {}, stop() {} }
    }
  })
  const button = {classList:{toggle(){}}, setAttribute(){}}
  const output = soundtrack(button)
  expect(output()).toBeUndefined()
  button.onclick()
  expect(output()).toBeInstanceOf(AudioContext)
  button.onclick()
  expect(output()).toBeUndefined()
})

test('stop every scheduled note before the next playback starts', () => {
  vi.useFakeTimers()
  const voices = []
  const connect = target => target
  vi.stubGlobal('window', {addEventListener() {}})
  vi.stubGlobal('document', {addEventListener() {}})
  vi.stubGlobal('AudioContext', class {
    currentTime = 2
    state = 'running'
    createGain() {
      return { connect, gain: {setValueAtTime(){}, setTargetAtTime(){}, exponentialRampToValueAtTime(){}} }
    }
    createOscillator() {
      const voice = { connect, frequency: {}, start: vi.fn(), stop: vi.fn() }
      voices.push(voice)
      return voice
    }
  })
  const button = {classList:{toggle(){}}, setAttribute(){}}
  soundtrack(button)
  button.onclick()
  const scheduled = voices.slice()
  expect(scheduled.length).toBeGreaterThan(1)
  button.onclick()
  button.onclick()
  for (const voice of scheduled) expect(voice.stop).toHaveBeenLastCalledWith(2.05)
  expect(voices[scheduled.length].start).toHaveBeenCalledWith(2.06)
  button.onclick()
})
