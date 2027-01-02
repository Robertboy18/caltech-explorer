import { expect, test } from 'vitest'
import { kickSounds } from '../src/audio/kickSounds'

// Just enough of Web Audio to count what is started and where it goes.
function fakeContext() {
  const started = []
  const param = () => ({
    value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
  })
  const node = (extra = {}) => ({ ...extra, connect: (to) => to })
  const source = (kind) => node({
    frequency: param(), start() { started.push(kind) }, stop() {},
  })
  return {
    started,
    currentTime: 0,
    sampleRate: 8000,
    destination: {},
    createGain: () => node({ gain: param() }),
    createOscillator: () => source('tone'),
    createBufferSource: () => source('noise'),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createBuffer: (channels, length) => ({ getChannelData: () => new Float32Array(length) }),
  }
}

test('silent while the app’s sound is off', () => {
  const sound = kickSounds(() => undefined)
  expect(() => {
    sound.kick(14)
    sound.goal()
  }).not.toThrow()
})

test('a kick is a thud and a goal is a whistle and a cheer', () => {
  const ctx = fakeContext()
  const sound = kickSounds(() => ctx)
  sound.kick(14)
  expect(ctx.started).toContain('tone')
  ctx.started.length = 0
  sound.goal()
  expect(ctx.started.filter(k => k === 'tone').length).toBeGreaterThanOrEqual(2)
  expect(ctx.started).toContain('noise')
})
