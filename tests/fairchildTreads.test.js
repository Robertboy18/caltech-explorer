import { afterEach, expect, test, vi } from 'vitest'
import { Vector3, Euler } from 'three'
import { roomKit } from '../src/interiors/roomKit'
import { envelope, onPlan } from '../src/world/fairchild/fairchildFrame'
import { stubRoomCanvas } from './roomCanvas'

afterEach(() => vi.unstubAllGlobals())

test('the lobby stair has ten narrow dark safety strips and a return against the wall', () => {
  stubRoomCanvas()
  const kit = roomKit(431)
  try {
    const frame = onPlan(kit, 1)
    const parts = vi.spyOn(frame, 'box')
    envelope(frame)
    const strips = parts.mock.calls.filter(
      ([x, y, z, w, h, d, c]) =>
        z > 4.75 &&
        z < 7.6 &&
        x < 0 &&
        w > 1.77 &&
        w < 2.2 &&
        h < 0.03 &&
        d < 0.09 &&
        parseInt(c.slice(1, 3), 16) < 90,
    )
    expect(strips).toHaveLength(10)
    for (const [i, [x, y, z, w, h, d]] of strips.entries()) {
      const top = 0.17 * (i + 1),
        edge = 4.781 + i * 0.288
      expect(y - h / 2).toBeLessThanOrEqual(top + 0.00001)
      expect(y + h / 2).toBeGreaterThan(top + 0.001)
      expect(z - d / 2).toBeGreaterThan(edge)
      expect(z + d / 2).toBeLessThan(edge + 0.12)
      expect(x - w / 2).toBeGreaterThanOrEqual(-2.2)
      expect(x + w / 2).toBeLessThan(0)
      expect(
        parts.mock.calls.some(
          ([a, b, c, u, v, l]) =>
            Math.abs(a - u / 2 + 2.2) < 0.002 &&
            a + u / 2 >= x - w / 2 &&
            c - l / 2 <= z &&
            c + l / 2 >= z &&
            b + v / 2 > top + 0.05 &&
            b - v / 2 < top,
        ),
      ).toBe(true)
    }
  } finally {
    kit.dispose()
  }
})

test('the trailing plant grows from the divider with each blade touching a stem', () => {
  stubRoomCanvas()
  const kit = roomKit(431)
  const stems = [],
    leaves = []
  try {
    const frame = onPlan(kit, 1)
    const at = frame.at
    frame.at = (x, z, ...rest) => {
      const f = at(x, z, ...rest)
      if (x === 0 && z === 0) {
        const part =
          (fn, record) =>
          (...args) => {
            record.push(args)
            fn(...args)
          }
        f.box = part(f.box, stems)
        f.oval = part(f.oval, leaves)
      }
      return f
    }
    envelope(frame)
    const vines = stems.filter(
      ([x, y, z, w, , d]) => x > 0 && x < 0.6 && z > 4.4 && z < 5.1 && w < 0.02 && d < 0.02,
    )
    expect(leaves.length).toBeGreaterThanOrEqual(20)
    for (const [x, y, z, , length, , , , a, p, r = 0] of leaves) {
      const along = new Vector3(0, 1, 0).applyEuler(new Euler(p, a, r, 'YXZ'))
      const connected = vines.some(([u, v, t, w, h, d, , , yaw = 0, pitch = 0]) => {
        const direction = new Vector3(0, 1, 0).applyEuler(new Euler(pitch, yaw, 0, 'YXZ'))
        for (let k = -9; k <= 9; k++) {
          const q = new Vector3(x - u, y - v, z - t).addScaledVector(along, (k * length) / 20)
          q.addScaledVector(direction, -Math.max(-h / 2, Math.min(h / 2, q.dot(direction))))
          if (q.length() <= Math.min(w, d) / 2) return true
        }
        return false
      })
      expect(connected, [x, y, z].join(',')).toBe(true)
    }
  } finally {
    kit.dispose()
  }
})
