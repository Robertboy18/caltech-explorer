import { afterEach, expect, test, vi } from 'vitest'
import { cartMotor } from '../src/audio/cartMotor'

afterEach(() => vi.unstubAllGlobals())

const param = () => ({ value: 0, setTargetAtTime: vi.fn() })
const lastTarget = value => value.setTargetAtTime.mock.calls.at(-1)?.[0]

// A stand-in for the context the soundtrack plays through.
function setup({ download } = {}) {
  const voices = []
  const node = extra => ({ ...extra, connect: vi.fn(target => target) })
  const ctx = {
    currentTime: 1,
    destination: {},
    decodeAudioData: bytes => bytes,
    createGain: () => node({ gain: param() }),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createBufferSource: () => {
      const source = node({ playbackRate: param(), start: vi.fn(), stop: vi.fn() })
      voices.push(source)
      return source
    },
  }
  const soundtrack = { playing: true }
  const fetcher = vi.fn(download ?? (async url => ({ ok: true, arrayBuffer: async () => url })))
  vi.stubGlobal('fetch', fetcher)
  const motor = cartMotor(() => (soundtrack.playing ? ctx : undefined))
  const filter = () => voices.at(-1).connect.mock.calls[0][0]
  const volume = () => filter().connect.mock.calls[0][0]
  return { motor, voices, ctx, soundtrack, fetcher, filter, level: () => lastTarget(volume().gain), volume }
}

test('without the music the cart makes no sound and downloads nothing', async () => {
  const { motor, voices, soundtrack, fetcher } = setup()
  soundtrack.playing = false
  for (const throttle of [0, 1, 2, -1]) await motor.drive(throttle)
  expect(voices).toHaveLength(0)
  expect(fetcher).not.toHaveBeenCalled()
})

test('the hum is heard only while the cart moves', async () => {
  const { motor, voices, level } = setup()
  await motor.drive(0)
  expect(level()).toBe(0)
  await motor.drive(1)
  expect(level()).toBeGreaterThan(0)
  await motor.drive(0)
  expect(level()).toBe(0)
  expect(voices).toHaveLength(1)
  expect(voices[0].loop).toBe(true)
  expect(voices[0].buffer).toContain('cart-engine')
})

test('every gear stays well under the music', async () => {
  const { motor, level } = setup()
  const levels = []
  for (const throttle of [-1, 1, 2]) {
    await motor.drive(throttle)
    levels.push(level())
  }
  const [reverse, cruise, boost] = levels
  expect(reverse).toBeLessThan(cruise)
  expect(cruise).toBeLessThan(boost)
  // The recording averages -9.6 dBFS and the music -33 dBFS, so a gain of
  // 0.03 leaves the loudest gear about 7 dB under the soundtrack.
  expect(boost).toBeLessThanOrEqual(0.03)
})

test('the harsh upper tones are filtered out and the pitch stays low', async () => {
  const { motor, voices, filter, ctx, volume } = setup()
  await motor.drive(2)
  expect(filter().type).toBe('lowpass')
  expect(filter().frequency.value).toBeLessThanOrEqual(800)
  expect(volume().connect.mock.calls[0][0]).toBe(ctx.destination)
  expect(lastTarget(voices[0].playbackRate)).toBeLessThanOrEqual(1)
  await motor.drive(-1)
  expect(lastTarget(voices[0].playbackRate)).toBeLessThan(0.82)
})

test('switching the music off mid-drive fades the hum, and on again brings it back', async () => {
  const { motor, voices, soundtrack, fetcher, level } = setup()
  await motor.drive(1)
  soundtrack.playing = false
  await motor.drive(1)
  expect(voices[0].stop).toHaveBeenCalledOnce()
  expect(voices[0].stop.mock.calls[0][0]).toBeGreaterThan(1)
  soundtrack.playing = true
  await motor.drive(1)
  expect(voices).toHaveLength(2)
  expect(level()).toBeGreaterThan(0)
  expect(fetcher).toHaveBeenCalledOnce()
})

test('parking stops the hum, including one still loading', async () => {
  const { motor, voices } = setup()
  const loading = motor.drive(1)
  motor.stop()
  await loading
  expect(voices).toHaveLength(0)
  await motor.drive(1)
  motor.stop()
  expect(voices[0].stop).toHaveBeenCalledOnce()
  expect(() => motor.stop()).not.toThrow()
})

test('changing gear while the recording loads starts one hum in the final gear', async () => {
  const port = Promise.withResolvers()
  const { motor, voices, level } = setup({ download: () => port.promise })
  const changes = [motor.drive(1), motor.drive(0), motor.drive(2)]
  port.resolve({ ok: true, arrayBuffer: async () => 'cart-engine' })
  await Promise.all(changes)
  expect(voices).toHaveLength(1)
  expect(level()).toBeGreaterThan(0)
})

test('a failed download is retried on the next gear change, not every frame', async () => {
  const download = vi.fn()
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValue({ ok: true, arrayBuffer: async () => 'cart-engine' })
  const { motor, voices, fetcher } = setup({ download })
  await motor.drive(1)
  for (let frame = 0; frame < 5; frame++) await motor.drive(1)
  expect(fetcher).toHaveBeenCalledOnce()
  await motor.drive(2)
  expect(voices).toHaveLength(1)
})
