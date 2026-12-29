import { expect, test } from 'vitest'
import { musicContext } from '../src/app/musicContext'

test('listening context respects the room, even above a pitch, and clears on takeoff', () => {
  let code, flying = false
  const listener = { x: -99.4, z: 333.3 }
  const { location } = musicContext(listener, () => code, () => flying, () => false, () => false)
  expect(location()).toBe('athletic')
  for (const [id, expected] of [
    ['051', 'social'], ['051-3', null], ['052', 'social'], ['014-3', 'quiet'],
    ['014-7', null], ['043', 'quiet'], ['003', 'athletic'], ['096C', 'social'],
  ]) {
    code = id
    expect(location()).toBe(expected)
  }
  code = undefined
  flying = true
  expect(location()).toBeNull()
  flying = false
  listener.x = 100
  expect(location()).toBeNull()
})

test('activity bias follows local traditions and active challenges only', () => {
  let activity, tradition = false
  const { event } = musicContext({}, () => undefined, () => false, () => activity, () => tradition)
  expect(event()).toBeNull()
  tradition = true
  expect(event()).toBe('celebration')
  activity = 'soccer'
  expect(event()).toBe('challenge')
  tradition = false
  activity = null
  expect(event()).toBeNull()
})
