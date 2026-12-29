// A chosen place, known by its key, and kept across a reload of this tab.
import { expect, test, vi } from 'vitest'
import stops from '../src/gameplay/tours/stops.json'
import { approaches } from '../src/wayfinding/approaches'
import { destinationMemory, listed, placeFor } from '../src/gameplay/navigation/places'

function storage(start = {}) {
  const items = new Map(Object.entries(start))
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
  }
}

test('every listed place leads to the doors the room counts', () => {
  const metre = (v) => Math.round(v * 100) / 100
  const off = Object.keys(stops).filter((key) => {
    const goals = approaches(placeFor(key)).map((g) => g.position.map(metre))
    return !stops[key].at.some(([x, z]) => goals.some(([a, b]) => Math.hypot(a - x, b - z) < 0.5))
  })
  expect(off).toEqual([])
})

test('a kept destination comes back after a reload', () => {
  const store = storage()
  destinationMemory(store, false).keep({ slug: 'beckman' })
  const place = destinationMemory(store, true).recall()
  expect(place).toMatchObject({ name: 'Beckman Auditorium', code: '091' })
  expect(listed(place)).toBe('beckman')
})

test('a new visit forgets it', () => {
  const store = storage({ 'caltech.destination': 'beckman' })
  expect(destinationMemory(store, false).recall()).toBeUndefined()
  expect(store.items.size).toBe(0)
})

test('ending the trip or choosing an unlisted place leaves nothing kept', () => {
  for (const place of [undefined, { name: 'A pin of my own' }]) {
    const store = storage({ 'caltech.destination': 'chen' })
    destinationMemory(store, true).keep(place)
    expect(store.items.size).toBe(0)
  }
})

test('a tour stop or a race gate passing by leaves the kept destination as it was', () => {
  const store = storage({ 'caltech.destination': 'chen' })
  destinationMemory(store, true).keep({ stop: 'beckman', passing: true })
  expect(store.items.get('caltech.destination')).toBe('chen')
})

test('a new visit forgets as soon as the module loads, before anything can reload', async () => {
  const store = storage({ 'caltech.destination': 'chen' })
  vi.stubGlobal('sessionStorage', store)
  vi.resetModules()
  await import('../src/gameplay/navigation/places')
  expect(store.items.size).toBe(0)
  vi.unstubAllGlobals()
})

test('damaged or missing storage is no trouble', () => {
  expect(destinationMemory(storage({ 'caltech.destination': '<b>' }), true).recall()).toBeUndefined()
  const broken = {
    getItem() { throw Error('no') },
    setItem() { throw Error('no') },
    removeItem() { throw Error('no') },
  }
  const memory = destinationMemory(broken, true)
  expect(() => memory.keep({ slug: 'beckman' })).not.toThrow()
  expect(memory.recall()).toBeUndefined()
})

test('a restored place keeps its whole name', () => {
  expect(placeFor('aws')).toMatchObject({ name: 'AWS Center for Quantum Computing' })
  expect(placeFor('aws').short).toBeUndefined()
})
