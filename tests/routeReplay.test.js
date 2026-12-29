import assert from 'node:assert/strict'
import { test } from 'vitest'
import { parseReplay, replayPath } from '../scripts/route-trials.mjs'

const visits = [{ short: 'Door', code: '001' }, { short: 'Pond' }]
const door = { i: 0, name: 'Door', code: '001', from: [1.5, -2] }
const pond = { i: 1, name: 'Pond', from: [3, 4] }
const parse = (rows) => parseReplay(JSON.stringify(rows), visits)

test('replays every saved trial in order, including repeats', () => {
  assert.deepEqual(parse([pond, { ...door, results: [] }, pond]), [
    { i: 1, from: [3, 4] },
    { i: 0, from: [1.5, -2] },
    { i: 1, from: [3, 4] },
  ])
})

test('rejects files that are not a non-empty array', () => {
  assert.throws(() => parseReplay('{', visits), /REPLAY_ROUTES.*JSON/)
  for (const data of [{}, null, []]) assert.throws(() => parse(data), /non-empty array/)
})

test('rejects invalid starts and destinations', () => {
  for (const from of [undefined, [1], [1, 2, 3], ['1', 2], [null, 2]])
    assert.throws(() => parse([{ ...door, from }]), /row 0.*from/)
  assert.throws(() => parseReplay('[{"i":0,"from":[1e999,0]}]', visits), /row 0.*from/)
  for (const i of [undefined, -1, 0.5, 2, '0'])
    assert.throws(() => parse([{ ...door, i }]), /row 0.*index/)
  assert.throws(() => parse([door, null]), /row 1/)
})

test('rejects a destination whose identity changed', () => {
  for (const change of [{ name: 'Pond' }, { code: '002' }, { code: undefined }])
    assert.throws(() => parse([{ ...door, ...change }]), /row 0.*destination/)
})

test('refuses to mix replay with other trial selectors', () => {
  assert.equal(replayPath({ STOPS: 'all' }), null)
  assert.equal(replayPath({ REPLAY_ROUTES: 'routes.json' }), 'routes.json')
  for (const flag of ['FROM', 'STOPS', 'RANDOM_ROUTES'])
    assert.throws(
      () => replayPath({ REPLAY_ROUTES: 'routes.json', [flag]: '1' }),
      new RegExp(`REPLAY_ROUTES.*${flag}`),
    )
})

test('mounted departures retain their starting orientation across a replay', () => {
  assert.deepEqual(parse([{ ...door, yaw: .5 }]), [{ i: 0, from: door.from, yaw: .5 }])
  assert.deepEqual(parse([{ ...door, yaw: 0 }]), [{ i: 0, from: door.from, yaw: 0 }])
  for (const yaw of ['0', [], null]) assert.throws(() => parse([{ ...door, yaw }]), /yaw/)
})

test('replaying the same label cannot overwrite the input routes', () => {
  const flags = { REPLAY_ROUTES: './.cache/realism/one/routes.json' }
  assert.throws(() => replayPath(flags, '.cache/realism/one'), /different/)
  assert.equal(replayPath(flags, '.cache/realism/two'), flags.REPLAY_ROUTES)
})
