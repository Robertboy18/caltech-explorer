import { test, expect } from 'vitest'
import { hunts, nearby, goalFor, answer, decode, encode, begin } from '../src/rules/hunts'
import { approaches } from '../src/wayfinding/approaches'
import { readFileSync } from 'node:fs'
import { expand, network } from '../src/wayfinding/grid'
import { planner } from '../src/wayfinding/search'
import { stops, walkStart } from '../src/map/routes'
import landmarks from '../public/data/landmarks.json'

test('each clue accepts its own camera, and walk and bike routes get there', () => {
  const links = expand(
    new Uint8Array(readFileSync(new URL('../src/wayfinding/links.bin', import.meta.url))),
  )
  const find = planner(links, [])
  for (const h of hunts) {
    for (let i = 0; i < h.clues.length; i++) {
      const clue = h.clues[i]
      expect(clue.options[clue.right]).toBeTruthy()
      expect(new Set(clue.options).size).toBe(3)
      const goal = goalFor(clue)
      expect(nearby(clue, { x: goal.x, z: goal.z })).toBe(true)
      const approach = approaches(goal)[0]
      expect(approach.position).toEqual(goal.walk)
      expect(approach.face).toBeCloseTo(clue.face)
      const idx = stops.indexOf(clue.slug)
      if (idx >= 0) expect(walkStart(idx, landmarks[idx])).toEqual(goal.walk)
      const prev = h.clues.at(i - 1)
      for (const bike of [false, true]) {
        const to = network(links, goal.walk, bike, 1.5)
        const from = network(links, prev.walk, bike, 1.5)
        const line = find(from, to, bike)
        expect(to, clue.name).toContain(line?.at(-1))
      }
    }
  }
})
test('only a correct answer in range advances, once, with both chapters preserved', () => {
  let book = begin(decode(), 0)
  const first = hunts[0].clues[0]
  expect(answer(book, first, first.right, false)).toBe(book)
  expect(answer(book, first, (first.right + 1) % 3, true)).toBe(book)
  book = answer(book, first, first.right, true)
  expect(answer(book, first, first.right, true)).toBe(book)
  expect(book.counts).toEqual([1, 0])
  book = begin(book, 1)
  for (const clue of hunts[1].clues) book = answer(book, clue, clue.right, true)
  expect(book.counts).toEqual([1, 4])
  expect(book.active).toBe(-1)
  expect(encode(book).length).toBeLessThan(12)
  expect(decode(encode(book))).toEqual(book)
  expect(begin(book, 1).counts).toEqual([1, 0])
  expect(begin(book, 0).counts).toEqual([1, 4])
})
test('malformed cookies cannot activate a hunt or set impossible progress', () => {
  for (const invalid of [
    '-1.0.6',
    '2.0.0',
    '1.3.5',
    '1.1.4',
    '0.1.0.0',
    '__proto__',
    'coffee.1.1',
    '0.-1.4',
    '1.0.0\n',
  ]) {
    expect(decode(invalid)).toEqual(decode())
  }
})
test('adjoining clues have distinct spots, with no award from the opposite house', () => {
  const [, cannon, porch] = hunts[1].clues
  expect(nearby(cannon, { x: 197.7, z: 97.81 })).toBe(true)
  expect(nearby(cannon, { x: 205, z: 97 })).toBe(true)
  expect(nearby(cannon, { x: 205.01, z: 97 })).toBe(false)
  expect(nearby(porch, { x: 197.7, z: 97.81 })).toBe(false)
  expect(nearby(porch, { x: 209, z: 87 })).toBe(true)
  expect(nearby(cannon, { x: 209, z: 87 })).toBe(false)
  expect(nearby(porch, { x: NaN, z: 87 })).toBe(false)
})
