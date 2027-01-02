// What main.js asks of a match about the stick and keys, the prompt and the mouse.
import { describe, expect, test } from 'vitest'
import { game } from './matchPlayWiringRig.js'
import { page } from './matchPlayRig.js'

describe('steering', () => {
  test('leaves the stick and keys alone without a match', () => {
    const { match, keys, p } = game()
    keys.ArrowUp = true
    expect(match.steer(1, 1)).toEqual([1, 1])
    match.face(1, 0)
    expect(p.yaw).not.toBeCloseTo(Math.PI / 2)
  })

  test('under the match camera the arrows move too, never faster on a diagonal', () => {
    const { match, start, bag, keys } = game()
    start()
    bag.yaw = 0.3
    keys.ArrowUp = true
    expect(match.steer(0, 0)).toEqual([1, 0])
    keys.ArrowRight = true
    const [f, s] = match.steer(1, 1)
    expect(Math.hypot(f, s)).toBeCloseTo(1)
    expect(f).toBeCloseTo(s)
    expect(match.steer(-1, 0)).toEqual([0, 1])
  })

  test('in the follow view the arrows only look, and diagonals are still capped', () => {
    const { match, start, keys } = game()
    start()
    keys.ArrowUp = true
    expect(match.steer(0, 0.5)).toEqual([0, 0.5])
    expect(Math.hypot(...match.steer(1, 1))).toBeCloseTo(1)
  })

  test('faces the way it runs under the match camera only', () => {
    const { match, start, bag, p } = game()
    start()
    const before = p.yaw
    match.face(0, -1)
    expect(p.yaw).toBe(before)
    bag.yaw = 0.3
    match.face(0, 0)
    expect(p.yaw).toBe(before)
    match.face(1, 0)
    expect(p.yaw).toBeCloseTo(Math.PI / 2)
    match.face(0, 1)
    expect(p.yaw).toBeCloseTo(Math.PI)
  })

  test('does not turn a player who is paused', () => {
    const { match, start, bag, press, frame, p } = game()
    start()
    bag.yaw = 0.3
    press('Escape')
    frame()
    const before = p.yaw
    match.face(1, 0)
    expect(p.yaw).toBe(before)
  })
})

describe('around a match', () => {
  test('does not offer another match while the setup card is open', () => {
    let open = false
    const { match } = game({
      parts: {
        setup: () => ({
          get isOpen() {
            return open
          },
          open: () => (open = true),
          close: () => (open = false),
          offerResume() {},
          key: () => false,
        }),
      },
    })
    match.offer()[1]()
    expect(match.offer()).toBeUndefined()
  })

  test('frees a captured mouse for the card and the match buttons', () => {
    let freed = 0
    const { match, start } = game({ parts: { doc: { ...page(), exitPointerLock: () => freed++ } } })
    match.setup()
    expect(freed).toBe(1)
    start()
    expect(freed).toBeGreaterThan(1)
  })
})
