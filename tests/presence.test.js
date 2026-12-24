import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { presence } from '../src/together/presence'

const name = (id) => ({ b: 'Comet', c: 'Nova' })[id]
const me = { id: 'a' }, comet = { id: 'b' }, nova = { id: 'c' }
const away = { id: 'b', away: true }
let said, mates
const see = (...players) => mates.update([me, ...players], 'a', name)

beforeEach(() => {
  vi.useFakeTimers()
  said = []
  mates = presence((text) => said.push(text))
})
afterEach(() => vi.useRealTimers())

test('whoever is already there is not announced, and arrivals are', () => {
  see(comet)
  see(comet)
  expect(said).toEqual([])
  see(comet, nova)
  expect(said).toEqual(['Nova joined'])
})

test('a teammate who stays away is announced, held seat or not', () => {
  see(comet, nova)
  see(away)
  vi.advanceTimersByTime(4999)
  expect(said).toEqual([])
  see(away)
  vi.advanceTimersByTime(1)
  expect(said.sort()).toEqual(['Comet left', 'Nova left'])
  see(comet)
  expect(said.at(-1)).toBe('Comet joined')
})

test('a quick reconnect is silent', () => {
  see(comet)
  see(away)
  vi.advanceTimersByTime(3000)
  see(comet)
  vi.advanceTimersByTime(60000)
  expect(said).toEqual([])
})

test('after our own connection drops, the room is taken as found', () => {
  see(comet)
  see()
  mates.reset()
  vi.advanceTimersByTime(60000)
  see(comet, nova)
  expect(said).toEqual([])
})
