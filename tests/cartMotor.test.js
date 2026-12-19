import { afterEach, expect, test, vi } from 'vitest'
import { cartMotor } from '../src/cartMotor'

afterEach(() => vi.unstubAllGlobals())

function setup() {
  const voices = []
  const connect = target => target
  vi.stubGlobal('fetch', vi.fn(async url => ({ arrayBuffer: async () => url })))
  vi.stubGlobal('AudioContext', class {
    state = 'running'
    currentTime = 1
    decodeAudioData(bytes) { return bytes }
    createGain() {
      return { gain: { setTargetAtTime: vi.fn() }, connect }
    }
    createBufferSource() {
      const source = {
        playbackRate: { setTargetAtTime: vi.fn() },
        connect, start: vi.fn(), stop: vi.fn(),
      }
      voices.push(source)
      return source
    }
  })
  return { motor: cartMotor(), voices }
}

test('entering plays a single ignition even when W is already down', async () => {
  const { motor, voices } = setup()
  await Promise.all([motor.enter(), motor.drive(1)])
  const starter = voices.find(source => !source.loop)
  expect(starter.buffer).toContain('cart-ignition')
  expect(starter.start).toHaveBeenCalledOnce()
  expect(voices).toHaveLength(2)
  motor.stop()
  for (const source of voices) expect(source.stop).toHaveBeenCalledOnce()
})

test('W reuses a single loop, Shift revs it higher and release winds it down', async () => {
  const { motor, voices } = setup()
  await motor.enter()
  await motor.drive(0)
  expect(voices[0].stop).not.toHaveBeenCalled()
  await motor.drive(1)
  await motor.drive(1)
  await motor.drive(2)
  expect(voices).toHaveLength(2)
  const engine = voices[1]
  expect(engine.loop).toBe(true)
  expect(engine.buffer).toContain('cart-engine')
  const pitch = engine.playbackRate.setTargetAtTime.mock.calls
  expect(pitch).toHaveLength(2)
  expect(pitch[1][0]).toBeGreaterThan(pitch[0][0])
  await motor.drive(0)
  expect(pitch[2][0]).toBeLessThan(pitch[0][0])
  expect(engine.stop.mock.calls[0][0]).toBeGreaterThan(1)
  await motor.drive(1)
  expect(voices).toHaveLength(3)
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('parking during loading cancels both pending sounds', async () => {
  const { motor, voices } = setup()
  const pending = [motor.enter(), motor.drive(1)]
  motor.stop()
  await Promise.all(pending)
  expect(voices).toHaveLength(0)
})

test('driving still works when audio is unavailable', async () => {
  vi.stubGlobal('AudioContext', undefined)
  const motor = cartMotor()
  await motor.enter()
  await motor.drive(1)
  expect(() => motor.stop()).not.toThrow()
})
