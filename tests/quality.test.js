import { expect, test, vi } from 'vitest'
import { pixelRatio, qualityController, readQuality } from '../src/quality'

function stream() {
  const q = qualityController('auto')
  let now = 0
  const feed = (ms, n, active = true) => {
    let changes = 0
    for (let i = 0; i < n; i++) if (q.observe((now += ms), active)) changes++
    return changes
  }
  return { q, feed }
}

test('Auto starts at High and ignores menus, warmup, single stalls and reused canvases', () => {
  const { q, feed } = stream()
  q.reset(0)
  feed(50, 21)
  feed(120, 200, false)
  for (let i = 0; i < 6; i++) {
    feed(16.7, 28)
    feed(140, 1)
    feed(820, 1)
  }
  expect(q.level).toBe('high')
})

test('two bad windows lower quality, a cooldown prevents thrashing, stable frames recover', () => {
  const { q, feed } = stream()
  expect(feed(35, 80)).toBe(1)
  expect(q.level).toBe('balanced')
  expect(feed(43, 55)).toBe(0)
  expect(feed(44, 91)).toBe(1)
  expect(q.level).toBe('performance')
  expect(feed(44, 145)).toBe(1)
  expect(q.level).toBe('low')
  feed(36, 210)
  expect(q.target).toBe(30)
  expect(feed(16.7, 475)).toBe(1)
  expect(q.target).toBe(60)
  expect(q.level).toBe('performance')
  expect(feed(40, 200)).toBe(1)
  expect(feed(16.7, 1100)).toBe(0)
  expect(q.level).toBe('low')
})

test('sustained headroom can reach maximum, manual choices stay fixed with or without storage', () => {
  const { q, feed } = stream()
  feed(16.67, 820)
  expect(q.level).toBe('maximum')
  const data = new Map()
  vi.stubGlobal('localStorage', { getItem: (k) => data.get(k), setItem: (k, v) => data.set(k, v) })
  try {
    for (const value of ['low', 'performance', 'balanced', 'high', 'maximum', 'auto']) {
      q.select(value, 0)
      expect(readQuality()).toBe(value)
      if (value !== 'auto') {
        expect(feed(67, 1200)).toBe(0)
        expect(feed(8, 4000)).toBe(0)
        expect(q.level).toBe(value)
      }
    }
  } finally {
    vi.unstubAllGlobals()
  }
  expect(readQuality()).toBe('auto')
})

test('the graphics ladder bounds high-DPI buffers without enlarging Low on huge canvases', () => {
  expect(pixelRatio('high', 2, 1200, 740)).toBe(1.5)
  expect(pixelRatio('low', 2, 1200, 740)).toBe(0.66)
  expect(pixelRatio('maximum', 3, 1200, 740)).toBe(2)
  let previous = 0
  for (const level of ['low', 'performance', 'balanced', 'high', 'maximum']) {
    const ratio = pixelRatio(level, 2, 3840, 2160)
    expect(ratio).toBeGreaterThan(previous)
    previous = ratio
  }
})

test('a capped display can regain High without a 60 Hz burst', () => {
  const { q, feed } = stream()
  expect(feed(1000 / 30, 100)).toBe(1)
  expect(q.level).toBe('balanced')
  feed(1000 / 30, 190)
  expect(q.target).toBe(30)
  feed(1000 / 30, 430)
  expect(q.level).toBe('high')
  feed(16.67, 95)
  expect(q.target).toBe(60)
})

test('severe persistent active stalls still trigger a reduction', () => {
  const { q, feed } = stream()
  feed(480, 1)
  feed(16.67, 100)
  expect(q.level).toBe('high')
  expect(feed(480, 18)).toBe(1)
  expect(q.level).toBe('balanced')
  feed(600, 25)
  expect(q.level).toBe('low')
})

test.each([[1, 420], [3, 390], [8, 420], [15, 420]])('Auto detects %i smooth frames between recurring pauses', (frames, pause) => {
  const { q, feed } = stream()
  for (let i = 0; i < 5; i++) {
    feed(16.67, frames)
    feed(pause, 1)
  }
  expect(q.level).toBe('balanced')
  feed(16.67, 620)
  expect(q.level).toBe('high')
})

test('compact Auto stays lightweight and respects manual overrides', () => {
  const q = qualityController('auto', true)
  expect(q.level).toBe('low')
  for (let i = 0; i < 3000; i++) q.observe(i * 16, true)
  expect(q.level).toBe('performance')
  q.select('high', 50000)
  expect(q.level).toBe('high')
  q.select('auto', 51000)
  expect(q.level).toBe('low')
})
