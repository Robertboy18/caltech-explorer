import { test, expect } from 'vitest'
import { arrivalBlock, ground, nearDetail } from '../rooms/playfield'
import { lobby, enter, handle } from '../rooms/state'

test.each([
  [207.69, 111.31],
  [-5.23, -72.06],
  [-106.9, 459.2],
  [215.99, 110.86],
  [-341.9, -212.38],
  [-334.91, -289.73],
])('a guest cannot appear in furniture beside an occupied seat at %f, %f', (x, z) => {
  expect(nearDetail(x, z, 0)).toBe(true)
  expect(arrivalBlock(x, z)).toBe(true)
})

test.each([
  [-125.96, 80.45, 1.18],
  [-126.11, 80.42, 0.98],
  [-125.71, 80.45, 1.18],
  [-125.86, 80.42, 0.98],
  [-125.46, 80.45, 1.18],
  [-125.61, 80.42, 0.98],
  [-125.3, 80.45, 1.18],
  [-125.45, 80.42, 0.98],
  [-127.77, 80.42, 0.98],
  [-127.36, 80.42, 0.98],
  [-128.42, 80.45, -1.18],
  [-128.26, 80.45, -1.18],
])('a teammate facing a narrow garden path can still receive visitors at %f, %f', (x, z, yaw) => {
  const now = 120000,
    key = crypto.randomUUID(),
    s = lobby(key, now)
  const p = enter(s, key, null, now),
    target = enter(s, key, null, now)
  const pose = (x, z) => ({ room: '', x, z, mode: 0, yaw, pitch: 0, y: ground(x, z) })
  p.pose = pose(-11, 103)
  target.pose = pose(x, z)
  const result = handle(s, p, { type: 'teleport', id: target.id, seq: 1 }, now + 400)
  expect(result.event.type).toBe('move')
  expect(Math.hypot(p.pose.x - x, p.pose.z - z)).toBeLessThan(3.51)
  expect(Math.abs(p.pose.y - target.pose.y)).toBeLessThanOrEqual(0.55)
  expect(arrivalBlock(p.pose.x, p.pose.z)).toBe(false)
})
