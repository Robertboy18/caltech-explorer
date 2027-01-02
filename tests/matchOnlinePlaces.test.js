// online.js: when a place in the match moves my player, and when it does not.
import { describe, expect, test } from 'vitest'
import { rig, state, withPlayer } from './matchOnlineRig.js'
import { assign } from '../src/match/state.js'

const vacated = () => withPlayer(state(), 1, { human: null })

function seat(options = {}, at = [-6, 3]) {
  const calls = { absent: 0 }
  const r = rig({ absent: () => calls.absent++, ...options })
  r.stand(...at)
  return { ...r, calls }
}

test('a place taken back into the same slot moves me again', () => {
  const r = seat()
  r.send(state())
  r.run(50)
  r.stand(0, 40)
  // Both frames arrive between two of my own.
  r.send(vacated())
  r.send(state())
  r.run(50)
  expect(r.world.placed).toHaveLength(2)
})

describe('a place I did not just ask for', () => {
  test('is given up, unmoved, when I am far from the court', () => {
    const r = seat({ wanted: () => false }, [0, 200])
    r.send(state())
    r.run(200)
    expect(r.world.placed).toEqual([])
    expect(r.calls.absent).toBe(1)
  })

  test('is given up when I am indoors or cannot play', () => {
    const r = seat({ wanted: () => false })
    r.world.away = true
    r.send(state())
    r.run(200)
    expect(r.world.placed).toEqual([])
    expect(r.calls.absent).toBe(1)
  })

  test('is taken up when I am still about the court', () => {
    const r = seat({ wanted: () => false }, [0, 30])
    r.send(state())
    r.run(200)
    expect(r.world.placed).toHaveLength(1)
    expect(r.calls.absent).toBe(0)
  })

  test('a slot renumbered under me leaves me where I am', () => {
    const calls = { wanted: true }
    const r = seat({ wanted: () => calls.wanted })
    const s = state({ phase: 'lobby' })
    r.send(s)
    r.run(50)
    calls.wanted = false
    r.world.away = true
    r.send(assign(withPlayer(s, 1, { human: null }), 2, '7'))
    r.run(50)
    expect(r.world.placed).toHaveLength(1)
    expect(r.calls.absent).toBe(0)
  })
})

test('one I asked for is taken from anywhere', () => {
  const r = seat({}, [0, 200])
  r.send(state())
  r.run(50)
  expect(r.world.placed).toHaveLength(1)
})
