import { expect, test } from 'vitest'
import { press, puzzles, solved } from '../src/rules/stack'
import { scoreboard, wired } from '../src/rules/score'
import { launch } from '../src/rules/flight'
import { made, meter, shot } from '../src/rules/hoops'
import { relay, patrols, spots, depot } from '../src/rules/relay'
test('score bus XOR cancels duplicate connections', () => {
  expect(scoreboard(3, 1)).toEqual([3, 2])
  expect(wired(38, 9)).toBe(false)
  expect(wired(38, 47)).toBe(true)
})
test.each([
  [0, '11100'],
  [1, '10011'],
  [2, '33023'],
])('stack %i has a solution', (i, solution) => {
  let state = puzzles[i].initial
  expect(solved(i, state)).toBe(false)
  for (let [k, n] of [...solution].entries())
    for (let j = 0; j < +n; j++) state = press(i, state, k)
  expect(solved(i, state)).toBe(true)
})
test('relay enforces pickup, tagging, delivery and sunrise', () => {
  let r = { carrying: false, spot: 0, elapsed: 0, until: 1000 }
  expect(relay(r, ...depot).result).toBeUndefined()
  expect(relay(r, ...patrols(0)[0]).result).toContain('Tagged')
  expect(relay(r, ...spots[0]).carrying).toBe(true)
  expect(relay({ ...r, carrying: true }, ...depot).result).toContain('Back')
  expect(relay({ ...r, until: 0, carrying: true }, ...depot).result).toContain(
    'Time',
  )
})
test('flight has burnout, apogee, drag reversal and landing', () => {
  const { peak, track } = launch(1, 1, 1)
  expect(peak).toBeGreaterThan(launch(1, 0, 1).peak)
  expect(peak).toBeGreaterThan(launch(1, 1, 0).peak)
  expect(peak).toBeGreaterThan(launch(0, 1, 1).peak)
  expect(track.some((v) => v.thrust === 0 && v.v > 0 && v.drag > 0)).toBe(true)
  expect(track.at(-1).drag).toBeLessThan(0)
  expect(track.at(-1).h).toBe(0)
})
test('shot must descend through the rim', () => {
  expect(meter(1.25)).toBe(0.75)
  expect(made(0.75)).toBe(true)
  expect(shot(0.75, 0.95)[1]).toBeGreaterThan(shot(0.75, 1)[1])
  expect(made(0.4)).toBe(false)
  expect(made(1)).toBe(false)
})
