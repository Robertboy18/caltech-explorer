import { afterEach, expect, test, vi } from 'vitest'
import { cartMotor } from '../src/cartMotor'

afterEach(() => vi.unstubAllGlobals())

function setup(open) {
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
        connect: vi.fn(connect), start: vi.fn(), stop: vi.fn(),
      }
      voices.push(source)
      return source
    }
  })
  if (open) {
    vi.stubGlobal('AudioContext', class extends AudioContext {
      constructor(options) {
        super()
        this.sinkId = options?.sinkId
      }
      setSinkId(id) { return open(id) }
      close() { this.state = 'closed'; return Promise.resolve() }
    })
  }
  return { motor: cartMotor(), voices }
}

test('open only the default output and never play a late ignition after parking', async () => {
  const port = Promise.withResolvers()
  const open = vi.fn(() => port.promise)
  const { motor, voices } = setup(open)
  const start = [motor.enter(), motor.drive(0)]
  expect(open.mock.calls).toEqual([['']])
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(voices).toHaveLength(0)
  motor.stop()
  port.resolve()
  await Promise.all(start)
  expect(voices).toHaveLength(0)
  await Promise.all([motor.enter(), motor.drive(1)])
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(open).toHaveBeenCalledOnce()
  expect(voices).toHaveLength(2)
})

test('an unavailable speaker stays silent until a later trip retries the output', async () => {
  const open = vi.fn().mockRejectedValue(Error('No output selection'))
  const { motor, voices } = setup(open)
  await Promise.all([motor.enter(), motor.drive(0)])
  expect(voices).toHaveLength(0)
  motor.stop()
  await Promise.all([motor.enter(), motor.drive(0)])
  expect(open.mock.calls).toEqual([['']])
  expect(voices).toHaveLength(2)
})

test('changing gear while the speaker opens starts only the final engine state', async () => {
  const port = Promise.withResolvers()
  const { motor, voices } = setup(() => port.promise)
  const start = [motor.enter(), motor.drive(0), motor.drive(-1), motor.drive(2)]
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(voices).toHaveLength(0)
  port.resolve()
  await Promise.all(start)
  const engines = voices.filter(source => source.loop)
  expect(engines).toHaveLength(1)
  expect(engines[0].playbackRate.setTargetAtTime.mock.calls[0][0]).toBeGreaterThan(1.2)
})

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

test('idle keeps the normal driving pitch at lower volume until parking', async () => {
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
  const levels = engine.connect.mock.calls[0][0].gain.setTargetAtTime.mock.calls
  expect(pitch).toHaveLength(3)
  expect(pitch[0][0]).toBe(pitch[1][0])
  expect(pitch[2][0]).toBeGreaterThan(pitch[1][0])
  expect(levels[0][0]).toBeGreaterThan(0)
  expect(levels[0][0]).toBeLessThan(levels[1][0])
  await motor.drive(0)
  expect(pitch[3][0]).toBe(pitch[0][0])
  expect(levels[3][0]).toBe(levels[0][0])
  await motor.drive(-1)
  expect(pitch[4][0]).toBeLessThan(pitch[1][0])
  expect(levels[4][0]).toBeGreaterThan(levels[0][0])
  expect(levels[4][0]).toBeLessThan(levels[1][0])
  expect(engine.stop).not.toHaveBeenCalled()
  motor.stop()
  expect(engine.stop.mock.calls[0][0]).toBeGreaterThan(1)
  await motor.drive(0)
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
