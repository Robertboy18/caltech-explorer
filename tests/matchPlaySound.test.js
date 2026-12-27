// What a match sounds like: which events make which sound, and the mute.
import { describe, expect, test } from 'vitest'
import { matchSound, MUTE_KEY } from '../src/matchPlay/sound.js'
import { memory } from './matchPlayRig.js'

/** An AudioContext that counts the voices started. */
function fakeContext() {
  const ctx = { currentTime: 1, sampleRate: 100, state: 'running', voices: 0, resumes: 0, suspends: 0, gains: [] }
  const param = () => ({
    value: 0,
    setValueAtTime() { return this },
    exponentialRampToValueAtTime() { return this },
    linearRampToValueAtTime() { return this },
  })
  const node = (more) => ({ connect: (to) => to, disconnect() { this.cut = true }, ...more })
  const voice = () => node({ start: () => ctx.voices++, stop() {}, frequency: param() })
  ctx.destination = node({})
  ctx.createGain = () => {
    const gain = node({ gain: param() })
    ctx.gains.push(gain)
    return gain
  }
  ctx.createOscillator = voice
  ctx.createBufferSource = voice
  ctx.createBiquadFilter = () => node({ frequency: param(), Q: param() })
  ctx.createBuffer = (channels, length) => ({ getChannelData: () => new Float32Array(length) })
  ctx.resume = async () => {
    ctx.resumes++
    ctx.state = 'running'
  }
  ctx.suspend = async () => {
    ctx.suspends++
    ctx.state = 'suspended'
  }
  return ctx
}

function rig({ storage = memory(), ...more } = {}) {
  const made = [], buzzed = []
  const sound = matchSound({
    open: () => {
      const ctx = fakeContext()
      made.push(ctx)
      return { ctx, connecting: null }
    },
    storage,
    vibrate: (pattern) => buzzed.push(pattern),
    ...more,
  })
  /** How many voices an update starts. */
  const heard = (view) => {
    const before = made[0]?.voices ?? 0
    sound.update(view)
    return (made[0]?.voices ?? 0) - before
  }
  return { sound, made, buzzed, storage, heard }
}

const event = (n, kind, more = {}) => ({ n, kind, slot: -1, team: -1, u: 0, v: 0, power: 0, ...more })
const view = (events = [], more = {}) =>
  ({ id: 'a', tick: 0, phase: 'live', until: 0, me: 1, players: [{ team: 0 }, { team: 0 }], events, ...more })

describe('matchSound', () => {
  test('makes nothing until unlocked, then one context for good', () => {
    const { sound, made, heard } = rig()
    expect(heard(view([event(1, 'shot')]))).toBe(0)
    expect(made).toHaveLength(0)
    sound.unlock()
    sound.unlock()
    expect(made).toHaveLength(1)
  })

  test('plays each new event once, never those already there', () => {
    const { sound, heard } = rig()
    sound.unlock()
    const old = event(1, 'goal', { team: 0 })
    expect(heard(view([old]))).toBe(0)
    expect(heard(view([old]))).toBe(0)
    const kicked = [old, event(2, 'shot', { power: 1 })]
    expect(heard(view(kicked))).toBeGreaterThan(0)
    expect(heard(view(kicked))).toBe(0)
    expect(heard(view(kicked, { id: 'b' }))).toBe(0)
  })

  test.each([
    'shot', 'pass', 'lob', 'throw', 'trap', 'steal', 'block', 'save', 'catch', 'tackle', 'slide',
    'call', 'bounce', 'post', 'kickoff', 'goal', 'throwin', 'corner', 'goalkick', 'freekick',
    'penalty', 'drop', 'offside', 'foul', 'card', 'halftime', 'fulltime', 'whistle',
  ])('has a sound for %s', (kind) => {
    const { sound, heard } = rig()
    sound.unlock()
    sound.update(view())
    expect(heard(view([event(1, kind, { power: 1, team: 0 })]))).toBeGreaterThan(0)
  })

  test('counts down to the kickoff, one beep a second', () => {
    const { sound, heard } = rig()
    sound.unlock()
    const at = (tick) => view([], { phase: 'countdown', tick, until: 180 })
    expect(heard(at(1))).toBeGreaterThan(0)
    expect(heard(at(30))).toBe(0)
    expect(heard(at(61))).toBeGreaterThan(0)
    expect(heard(at(121))).toBeGreaterThan(0)
  })

  test('remembers being muted, and says nothing then', () => {
    const storage = memory()
    const first = rig({ storage })
    first.sound.unlock()
    first.sound.update(view())
    expect(first.sound.muted).toBe(false)
    first.sound.setMuted(true)
    expect(first.sound.muted).toBe(true)
    expect(first.heard(view([event(1, 'goal', { team: 0 })]))).toBe(0)
    expect(first.buzzed).toEqual([])
    const next = rig({ storage })
    expect(next.sound.muted).toBe(true)
    next.sound.setMuted(false)
    expect(storage.getItem(MUTE_KEY)).toBe('0')
    expect(next.made).toHaveLength(1)
    // What happened while muted is not played late.
    expect(first.heard(view([event(1, 'goal', { team: 0 })]))).toBe(0)
  })

  test('buzzes for a goal and for my own kick', () => {
    const { sound, buzzed } = rig()
    sound.unlock()
    sound.update(view())
    sound.update(view([event(1, 'pass', { slot: 0 })]))
    expect(buzzed).toHaveLength(0)
    sound.update(view([event(2, 'shot', { slot: 1 }), event(3, 'goal', { team: 0 })]))
    expect(buzzed).toHaveLength(2)
  })

  test('goes quiet when the match ends, and starts afresh with the next', () => {
    const { sound, made, heard } = rig()
    sound.unlock()
    sound.update(view())
    sound.update(view([event(1, 'goal', { team: 0 })]))
    const master = made[0].gains[0]
    sound.stop()
    expect(master.cut).toBe(true)
    expect(made[0].suspends).toBe(1)
    sound.unlock()
    expect(made[0].resumes).toBeGreaterThan(0)
    expect(heard(view([event(9, 'shot')]))).toBe(0)
    expect(heard(view([event(9, 'shot'), event(10, 'shot')]))).toBeGreaterThan(0)
  })

  test('asks again inside a press when an earlier resume is still waiting', () => {
    const { sound, made, heard } = rig()
    sound.unlock()
    const ctx = made[0]
    ctx.state = 'suspended'
    ctx.resume = () => {
      ctx.resumes++
      return new Promise(() => {})
    }
    sound.update(view())
    heard(view([event(1, 'shot')]))
    const waiting = ctx.resumes
    sound.unlock()
    expect(ctx.resumes).toBe(waiting + 1)
  })

  test('is silent, not broken, where there is no sound device or storage', () => {
    const broken = { getItem() { throw Error('no') }, setItem() { throw Error('no') } }
    const sound = matchSound({
      open: () => {
        throw Error('no audio')
      },
      storage: broken,
    })
    expect(() => {
      sound.unlock()
      sound.update(view())
      sound.update(view([event(1, 'goal', { team: 0 })]))
      sound.setMuted(true)
      sound.stop()
    }).not.toThrow()
    expect(sound.muted).toBe(true)
    expect(() => matchSound().unlock()).not.toThrow()
  })
})
