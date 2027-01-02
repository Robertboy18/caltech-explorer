import { describe, expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { jorgensen } from '../src/world/jorgensen/jorgensen'
import { jorgensenSign } from '../src/world/jorgensen/jorgensenRamp'

const ground = (x) => (x < 123 ? -0.1 : x > 124 ? 0.06 : 0)

function build() {
  const boxes = [],
    signs = [],
    contacts = createContacts()
  const b = { box: (...args) => boxes.push(args) }
  jorgensenSign(b, ground, (...args) => signs.push(args), contacts)
  return { boxes, signs, contacts }
}

describe('Jorgensen ground sign', () => {
  test('mounts one south-facing dark board with pale lettering', () => {
    const { signs } = build()
    expect(signs).toHaveLength(1)
    const [x, z, h, w, text, yaw, bg, ink, height] = signs[0]
    expect([x, z, h, w, yaw, height]).toEqual([123.65, -18.7, 0.51, 4.15, 0, 0.29])
    expect(text).toBe('EARLE M. JORGENSEN LABORATORY')
    expect(bg).toBe('#363536')
    expect(ink).toBe('#efece2')
  })

  test('seats two slim posts from grade to the panel bottom', () => {
    const { boxes } = build()
    expect(boxes).toHaveLength(2)
    for (const [i, px] of [121.84, 125.46].entries()) {
      const [x, y, z, w, h, d] = boxes[i]
      expect([x, z, w, d]).toEqual([px, -18.7, 0.08, 0.08])
      expect(y - h / 2).toBeCloseTo(ground(px))
      expect(y + h / 2).toBeCloseTo(0.51 - 0.145)
    }
  })

  test('is solid across the full board from the lowest foot to the top', () => {
    const { contacts } = build()
    for (const x of [121.6, 123.65, 125.7]) {
      expect(contacts.hits(x, -18.7, 0.01, -0.09, -0.08)).toBe(true)
      expect(contacts.hits(x, -18.7, 0.01, 0.64, 0.65)).toBe(true)
      expect(contacts.hits(x, -18.7, 0.01, 0.66, 1)).toBe(false)
    }
  })

  test('drops the old unsupported posts from the building', () => {
    const boxes = []
    const stub = new Proxy(
      { box: (...args) => boxes.push(args), contacts: createContacts() },
      { get: (target, key) => target[key] ?? (() => {}) },
    )
    jorgensen(stub, stub, { base: 0 }, () => 0)
    expect(boxes.filter(([x, , z]) => z === -23 && (x === 118 || x === 125))).toEqual([])
  })
})
