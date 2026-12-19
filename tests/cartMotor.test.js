import { afterEach, expect, test, vi } from 'vitest'
import { cartMotor } from '../src/cartMotor'

afterEach(() => vi.unstubAllGlobals())

test('holding the throttle reuses the motor, then fades and stops both voices', () => {
  const voices = [], gains = []
  const connect = target => target
  vi.stubGlobal('AudioContext', class {
    state = 'running'
    currentTime = 1
    createPeriodicWave() {}
    createGain() {
      const gain = { setTargetAtTime: vi.fn() }
      gains.push(gain)
      return { gain, connect }
    }
    createOscillator() {
      const voice = {
        frequency: { setTargetAtTime: vi.fn() },
        setPeriodicWave() {}, connect, start: vi.fn(), stop: vi.fn(),
      }
      voices.push(voice)
      return voice
    }
  })
  const drive = cartMotor()
  drive()
  expect(voices).toHaveLength(0)
  drive(1)
  drive(1)
  drive(2)
  expect(voices).toHaveLength(2)
  for (const voice of voices) {
    expect(voice.start).toHaveBeenCalledOnce()
    const pitch = voice.frequency.setTargetAtTime.mock.calls
    expect(pitch).toHaveLength(2)
    expect(pitch[1][0]).toBeGreaterThan(pitch[0][0])
  }
  drive()
  expect(gains[0].setTargetAtTime).toHaveBeenLastCalledWith(0, 1, expect.any(Number))
  for (const voice of voices) expect(voice.stop.mock.calls[0][0]).toBeGreaterThan(1)
  drive(1)
  expect(voices).toHaveLength(4)
})

test('driving still works when audio is unavailable', () => {
  vi.stubGlobal('AudioContext', undefined)
  const drive = cartMotor()
  expect(() => { drive(1); drive() }).not.toThrow()
})
