import { expect, test } from 'vitest'
import { director } from '../src/soundtrack/director'
import { eligible } from '../src/soundtrack/gameScore'
import { theme } from '../src/soundtrack/theme'
import { tracks, recordings, withGameTracks } from '../src/soundtrack/tracks'
import { beat, span } from '../src/soundtrack/timing'

const campus = ['off-the-clock', 'shift-change', 'split-second', 'orange-court',
  'blue-hour', 'the-long-way-home', 'slipstream', 'quiet-hours']
const fast = ['after-hours', 'night-lanes']

test('the ten finished masters have written endings and the original nineteen remain', () => {
  const ids = recordings.map(t => t.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(tracks.filter(t => !campus.includes(t.id))).toHaveLength(19)
  expect(tracks.map(t => t.id)).toEqual(expect.arrayContaining(campus))
  expect(ids.filter(id => !tracks.some(t => t.id === id))).toEqual(fast)
  for (const id of [...campus, ...fast]) {
    const track = recordings.find(t => t.id === id)
    expect(track.seconds).toBeGreaterThan(100)
    expect(track.bars).toBeUndefined()
    expect(track).toMatchObject({ studio: true, lufs: -19.5 })
  }
})

test('games extend their existing pools without duplicates, private paths or sprint drift', () => {
  const pools = ['intense', 'competitive']
  const old = { games: ['sprint', 'hoops', 'soccer'].map(key => ({ key, pools })),
    tracks: [{ id: 'stride', category: 'intense', bpm: 120, beat: 0 }] }
  const catalog = withGameTracks(withGameTracks(old))
  expect(old.tracks).toHaveLength(1)
  for (const key of ['hoops', 'soccer']) {
    const list = eligible(catalog, key)
    expect(list.map(t => t.id)).toEqual(['stride', ...fast])
    expect(list.slice(1).every(t => t.folder === 'music')).toBe(true)
  }
  expect(eligible(catalog, 'sprint')).toEqual(old.tracks)
})

test('no competition music leaks into a walk even if every campus recording fails', () => {
  const plan = director({ tracks: recordings, fallback: theme })
  let [load] = plan.start(0, { period: 'day', choice: 'auto' })
  for (let i = 0; i < tracks.length; i++) {
    expect(fast).not.toContain(load.id)
    ;[load] = plan.failed(load.id, 0)
  }
  expect(load.id).toBe(theme.id)
})

function paired(commands) {
  const start = commands.find(c => c.type === 'start')
  const leave = commands.find(c => c.type === 'leave')
  expect(leave).toMatchObject({ pair: true, from: start.at })
  expect(start).toMatchObject({ pair: true, blend: true })
  expect(start.at + start.fadeIn).toBeCloseTo(leave.to)
  return start
}

test.each(['off-the-clock', 'the-long-way-home', 'slipstream', 'arcades-long', 'snowy-village'])(
  '%s hands off to a ready follower on the outgoing beat before the ending', id => {
    const track = tracks.find(t => t.id === id)
    const next = tracks.find(t => t.id !== id && t.pools.includes(track.pools[0]))
    const plan = director({ tracks: [track, next], fallback: theme, random: () => 0 })
    const show = { period: track.pools[0], choice: id }
    plan.start(0, show)
    const [first] = plan.ready(id, 0)
    show.choice = 'auto'
    plan.tick(1, show)
    const end = first.at + span(track)
    const [load] = plan.tick(end - 29, show)
    expect(load.id).toBe(next.id)
    expect(plan.ready(next.id, end - 27)).toEqual([])
    const start = paired(plan.tick(end - 2.95, show))
    const beats = (start.at - first.at) / beat(track)
    expect(beats).toBeCloseTo(Math.round(beats))
    expect(start.at).toBeLessThan(end - 1)
    expect(start.at + start.fadeIn).toBeLessThanOrEqual(end + 0.001)
  })

test('manual changes and a return to Auto from a game selection pair on a beat', () => {
  const plan = director({ tracks: recordings, fallback: theme })
  const show = { period: 'night', choice: 'quiet-hours' }
  plan.start(0, show)
  const [first] = plan.ready(show.choice, 0)
  show.choice = 'after-hours'
  plan.tick(10, show)
  const start = paired(plan.ready(show.choice, 10.1))
  expect(start.at).toBeCloseTo(first.at + 17 * 0.6)
  expect(start.fadeIn).toBeCloseTo(1.2)
  const events = plan.tick(18, { ...show, choice: 'auto' })
  const load = events.find(c => c.type === 'load')
  expect(load.id).toBe('late-long')
  paired(plan.ready(load.id, 18.3))
})

test('a long recording leaves the next decode until the end of the visit', () => {
  const plan = director({ tracks, fallback: theme })
  const show = { period: 'day', choice: 'shift-change' }
  plan.start(0, show)
  plan.ready(show.choice, 0)
  show.choice = 'auto'
  plan.tick(1, show)
  expect(plan.tick(100, show)).toEqual([])
  expect(plan.tick(138, show)[0]).toMatchObject({ type: 'load' })
})

test('a quiet tail is under the next recording even when a timer fires late', () => {
  const plan = director({ tracks, fallback: theme })
  const show = { period: 'day', choice: 'shift-change' }
  plan.start(0, show)
  plan.ready(show.choice, 0)
  show.choice = 'auto'
  plan.tick(1, show)
  const [load] = plan.tick(138, show)
  plan.ready(load.id, 138)
  const start = paired(plan.tick(164, show))
  expect(start.at + start.fadeIn).toBeLessThanOrEqual(168.485 - 1.5)
})

test('Auto cancels a queued game pick before its downbeat', () => {
  const plan = director({ tracks: recordings, fallback: theme })
  const show = { period: 'night', choice: 'quiet-hours' }
  plan.start(0, show)
  const [first] = plan.ready(show.choice, 0)
  show.choice = 'after-hours'
  plan.tick(10, show)
  const queued = paired(plan.ready(show.choice, 10.1))
  expect(queued.at).toBeGreaterThan(10.2)
  expect(plan.tick(10.2, { ...show, choice: 'auto' })).toEqual([
    { type: 'cancel', voice: queued.voice }, { type: 'stay', voice: first.voice },
  ])
})

test('leaving a game during its entrance restores the same campus voice on the original beat grid', () => {
  const plan = director({ tracks, fallback: theme })
  const show = { period: 'day', choice: 'auto' }
  const [first] = plan.start(0, show)
  const [voice] = plan.ready(first.id, 0)
  plan.stop(10)
  const back = plan.start(11, show, id => id === voice.voice)
  expect(back).toEqual([
    { type: 'stay', voice: voice.voice, fadeIn: 3.8 },
    { type: 'announce', id: first.id, at: 11 },
  ])
  plan.tick(16, { ...show, choice: 'blue-hour' })
  const start = paired(plan.ready('blue-hour', 16.05))
  const beats = (start.at - voice.at) / 0.625
  expect(beats).toBeCloseTo(Math.round(beats))
  plan.stop(20)
  expect(plan.start(30, show, () => false)[0].type).toBe('load')
})
