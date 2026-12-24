import { test, expect, beforeEach, vi } from 'vitest'
import { closedOn, remember, savedWorlds, visited, lastVisit } from '../src/together/owned'

const world = () => ({ room: crypto.randomUUID(), key: crypto.randomUUID() })
beforeEach(() => {
  const store = {}
  vi.stubGlobal('localStorage', new Proxy(store, {
    get: (s, k) => ({
      getItem: (n) => s[n] ?? null,
      setItem: (n, v) => { s[n] = String(v) },
      removeItem: (n) => { delete s[n] },
    })[k] ?? s[k],
  }))
})

test('removing a second tab of your own keeps the owner key saved here', () => {
  const mine = world()
  remember(mine, crypto.randomUUID())
  visited(mine)
  closedOn(mine.room, 4007)
  expect(savedWorlds().map((w) => w.room)).toEqual([mine.room])
  expect(lastVisit()).toBeUndefined()
})

test('a deleted world is forgotten altogether', () => {
  const mine = world()
  remember(mine, crypto.randomUUID())
  visited(mine)
  closedOn(mine.room, 4004)
  expect(savedWorlds()).toEqual([])
  expect(lastVisit()).toBeUndefined()
})

test('other closes and other rooms change nothing', () => {
  const mine = world()
  visited(mine)
  closedOn(mine.room, 4010)
  closedOn(crypto.randomUUID(), 4007)
  expect(lastVisit()?.room).toBe(mine.room)
})
