import { expect, test } from 'vitest'
import { director } from '../src/soundtrack/director'

// Small made-up tracks: a 2 s bar at 120 bpm keeps the arithmetic readable.
const loop = (id, pools, extra = {}) => ({ id, pools, bpm: 120, bars: 16, artist: id, ...extra })
const tracks = [
  loop('m1', ['morning']), loop('m2', ['morning']),
  loop('d1', ['day']), loop('d2', ['day'], { artist: 'd1' }), loop('d3', ['day']),
  loop('both', ['day', 'evening']), loop('e1', ['evening']),
  { id: 'ending', pools: ['night'], bpm: 120, seconds: 60, artist: 'ending' },
  loop('n1', ['night']),
]
const fallback = loop('theme', [], { bars: 8 })

/** Drive a director with a fake clock. Recordings load after `delay` seconds. */
function play({ delay = 0.3, random = () => 0, broken = [], history } = {}) {
  const log = []
  const show = { period: 'day', speed: 1, jumped: false, choice: 'auto' }
  const loading = new Map()
  const it = director({ tracks, fallback, random, history })
  let now = 0
  function take(commands) {
    for (const command of commands) {
      // Like the player: a track already on its way is not fetched again,
      // and switching off abandons every download.
      if (command.type === 'silence') loading.clear()
      if (command.type !== 'load') log.push({ ...command, issued: now })
      else if (!loading.has(command.id))
        loading.set(command.id, now + (command.id === 'theme' ? 0.1 : typeof delay === 'function' ? delay(now) : delay))
    }
  }
  function settle() {
    for (const [id, at] of loading)
      if (at <= now) {
        loading.delete(id)
        take(broken.includes(id) ? it.failed(id, now) : it.ready(id, now))
      }
  }
  const tick = () => {
    take(it.tick(now, show))
    show.jumped = false
    settle()
  }
  return {
    it, show, log,
    get now() { return now },
    on() { take(it.start(now, show)); settle() },
    run(seconds) {
      for (const end = now + seconds; now < end - 1e-9;) {
        now = Math.min(end, now + 0.25)
        tick()
      }
    },
    /** The clock of the sky was moved by hand. */
    jump(period) { show.period = period; show.jumped = true },
    // The controls tick at once after a choice, without waiting for the timer.
    poke: tick,
    skip() { take(it.skip(now)); settle() },
    off() { take(it.stop(now)) },
    lose(voice) { take(it.lost(voice, now)); settle() },
    starts: () => log.filter((c) => c.type === 'start'),
    leaves: () => log.filter((c) => c.type === 'leave'),
    of: (type) => log.filter((c) => c.type === type),
  }
}

test('music switched on starts the track at its downbeat as soon as it is loaded', () => {
  const t = play()
  t.on()
  t.run(1)
  const [first] = t.starts()
  expect(first).toMatchObject({ offset: 0, loop: true })
  expect(first.at).toBeGreaterThanOrEqual(0.3)
  expect(first.at).toBeLessThan(0.7)
  expect(['d1', 'd2', 'd3', 'both']).toContain(first.id)
})

test('a loop plays twice, resolves onto its first beat, fades over that bar and rests', () => {
  const t = play()
  t.on()
  t.run(80)
  const [first, second] = t.starts()
  const [exit] = t.leaves()
  // Two passes of 32 s, then the fade is the repeat's first bar.
  expect(exit.voice).toBe(first.voice)
  expect(exit.from - first.at).toBeCloseTo(64, 5)
  expect(exit.to - exit.from).toBeCloseTo(2, 5)
  expect(second.at - exit.to).toBeGreaterThan(0.4)
  expect(second.at - exit.to).toBeLessThan(1.2)
  expect(second.id).not.toBe(first.id)
  // Written to the audio clock only shortly before it is due.
  expect(exit.from - exit.issued).toBeLessThanOrEqual(3.01)
  expect(exit.from - exit.issued).toBeGreaterThan(2)
})

test('every track of a pool is heard before any returns, and never twice running', () => {
  let seed = 1
  const t = play({ random: () => ((seed = (seed * 48271) % 2147483647) / 2147483647) })
  t.on()
  t.run(1500)
  const ids = t.starts().map((s) => s.id)
  expect(ids.length).toBeGreaterThan(12)
  for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1])
  expect(new Set(ids.slice(0, 4))).toEqual(new Set(['d1', 'd2', 'd3', 'both']))
})

test('a slow network only lengthens the current loop', () => {
  const t = play({ delay: (now) => (now < 1 ? 0.3 : 100) })
  t.on()
  t.run(200)
  const [first, second] = t.starts()
  const [exit] = t.leaves()
  // It still leaves at the end of an eight-bar phrase.
  expect(((exit.from - first.at) / 2) % 8).toBeCloseTo(0, 5)
  expect(exit.from - first.at).toBeGreaterThan(64)
  expect(second.at).toBeGreaterThan(exit.to)
})

test('the theme covers a first recording that is slow, then hands over on a bar line', () => {
  const t = play({ delay: 8 })
  t.on()
  t.run(20)
  const [bridge, recording] = t.starts()
  expect(bridge.id).toBe('theme')
  expect(bridge.at).toBeLessThan(3.5)
  expect(recording.id).toBe('d1')
  expect((recording.at - bridge.at) % (240 / 120)).toBeCloseTo(0, 5)
})

test('time passing never cuts a track: the new pool starts after the visit', () => {
  const t = play()
  t.on()
  t.run(20)
  t.show.period = 'evening'
  t.run(30)
  expect(t.starts()).toHaveLength(1)
  expect(t.leaves()).toHaveLength(0)
  t.run(30)
  expect(['e1', 'both']).toContain(t.starts()[1].id)
})

test('a jump to another time of day fades over a bar and starts on the line', () => {
  const t = play()
  t.on()
  t.run(20)
  expect(t.starts()[0].id).toBe('d1')
  t.jump('evening')
  const asked = t.now
  t.run(10)
  const [first, second] = t.starts()
  const [exit] = t.leaves()
  expect(exit.from).toBeGreaterThanOrEqual(asked + 1.5)
  expect(exit.to - asked).toBeLessThan(6)
  expect((exit.to - first.at) % 2).toBeCloseTo(0, 5)
  expect(exit.to - exit.from).toBeCloseTo(2, 5)
  expect(second.at).toBeCloseTo(exit.to, 5)
  expect(['e1', 'both']).toContain(second.id)
})

test('a jump there and back changes nothing', () => {
  const t = play()
  t.on()
  t.run(20)
  t.jump('night')
  t.run(1)
  t.jump('day')
  t.run(10)
  expect(t.starts()).toHaveLength(1)
  expect(t.leaves()).toHaveLength(0)
})

test('a racing clock holds the pool, and one change follows when it slows', () => {
  const t = play()
  t.on()
  t.run(20)
  t.show.speed = 3600
  for (const period of ['evening', 'night', 'morning', 'day', 'evening']) {
    t.show.period = period
    t.run(4)
  }
  expect(t.starts()).toHaveLength(1)
  t.show.speed = 1
  t.run(8)
  expect(t.starts()).toHaveLength(2)
})

test('a track that suits both times carries on through a jump', () => {
  const t = play({ history: ['d1', 'd2', 'd3'] })
  t.on()
  t.run(20)
  expect(t.starts()[0].id).toBe('both')
  t.jump('evening')
  t.run(20)
  expect(t.starts()).toHaveLength(1)
})

test('choosing a track answers on the next beat and holds it', () => {
  const t = play()
  t.on()
  t.run(10)
  t.show.choice = 'n1'
  const asked = t.now
  t.poke()
  expect(t.of('waiting')).toMatchObject([{ id: 'n1' }])
  t.run(600)
  const [first, second, ...rest] = t.starts()
  const [exit] = t.leaves()
  expect(second.id).toBe('n1')
  expect(exit.voice).toBe(first.voice)
  expect(exit.from - asked).toBeLessThan(1.1)
  expect((exit.from - first.at) % 0.5).toBeCloseTo(0, 5)
  expect(second.at - exit.from).toBeCloseTo(0.35, 5)
  // A held loop just keeps looping.
  expect(rest).toHaveLength(0)
})

test('two quick presses of next start one track', () => {
  const t = play({ delay: 1 })
  t.on()
  t.run(10)
  t.skip()
  t.run(0.25)
  t.skip()
  t.run(5)
  expect(t.starts()).toHaveLength(2)
  expect(t.leaves()).toHaveLength(1)
})

test('next during a scheduled handover takes the follower back first', () => {
  const t = play()
  t.on()
  t.run(62)
  const scheduled = t.starts()[1]
  expect(scheduled.at).toBeGreaterThan(t.now)
  t.skip()
  t.run(8)
  expect(t.of('cancel').map((c) => c.voice)).toEqual([scheduled.voice])
  const last = t.starts().at(-1)
  expect(last.voice).not.toBe(scheduled.voice)
  expect(last.at - 62).toBeLessThan(2)
  expect(last.id).not.toBe(t.starts()[0].id)
})

test('choosing the track that is about to fade keeps it playing', () => {
  const t = play()
  t.on()
  t.run(62)
  const [first, scheduled] = t.starts()
  t.show.choice = first.id
  t.run(100)
  expect(t.of('cancel').map((c) => c.voice)).toEqual([scheduled.voice])
  expect(t.of('stay').map((c) => c.voice)).toEqual([first.voice])
  expect(t.starts()).toHaveLength(2)
})

test('a track with its own ending is not looped, and is followed after a rest', () => {
  const t = play({ history: ['n1'] })
  t.show.period = 'night'
  t.on()
  t.run(80)
  const [first, second] = t.starts()
  expect(first).toMatchObject({ id: 'ending', loop: false })
  expect(second.at - (first.at + 60)).toBeCloseTo(1.5, 5)
  expect(second.id).toBe('n1')
  // After a written ending the next one comes in softly.
  expect(second.gentle).toBe(true)
  expect(first.gentle).toBeFalsy()
  expect(t.leaves()).toHaveLength(0)
})

test('a recording that cannot be had is passed over, and the theme stands in for all', () => {
  const some = play({ broken: ['d1', 'd2'] })
  some.on()
  some.run(5)
  expect(['d3', 'both']).toContain(some.starts()[0].id)
  const none = play({ broken: tracks.map((x) => x.id) })
  none.on()
  none.run(120)
  expect(none.starts().map((s) => s.id)).toEqual(['theme'])
})

test('the first visit ever opens with the pool opener', () => {
  const chosen = tracks.map((x) => (x.id === 'd3' ? { ...x, opens: 'day' } : x))
  const it = director({ tracks: chosen, fallback, random: () => 0 })
  expect(it.start(0, { period: 'day', choice: 'auto' })).toContainEqual({ type: 'load', id: 'd3' })
})

test('switching off and soon on again returns to the same bar of the same track', () => {
  const t = play()
  t.on()
  t.run(11.1)
  const first = t.starts()[0]
  t.off()
  t.run(30)
  t.on()
  t.run(1)
  const again = t.starts().at(-1)
  expect(again.id).toBe(first.id)
  expect(again.offset).toBeCloseTo(Math.floor((11.1 - first.at) / 2) * 2, 5)
  t.off()
  t.run(700)
  t.on()
  t.run(1)
  expect(t.starts().at(-1).offset).toBe(0)
})

test('one tap off and on while a track is still loading starts it once', () => {
  const t = play({ delay: 2 })
  t.on()
  t.run(0.5)
  t.off()
  t.on()
  t.run(5)
  expect(t.starts()).toHaveLength(1)
})

// Run just past the end of the first fade, inside the pause before the follower.
function intoThePause(t) {
  const before = t.leaves().length
  while (t.leaves().length === before) t.run(0.25)
  const exit = t.leaves().at(-1)
  t.run(exit.to - t.now + 0.25)
  expect(t.starts().at(-1).at).toBeGreaterThan(t.now)
}
const heard = (t) => {
  const cancelled = new Set(t.of('cancel').map((c) => c.voice))
  return t.starts().filter((s) => !cancelled.has(s.voice))
}

test('choosing the track that just faded plays it again, never silence', () => {
  const t = play()
  t.on()
  intoThePause(t)
  const first = t.starts()[0]
  t.show.choice = first.id
  t.poke()
  t.run(10)
  expect(heard(t).at(-1).id).toBe(first.id)
  expect(heard(t).at(-1).at).toBeGreaterThan(64)
})

test('the sky turning back during the pause keeps the music going', () => {
  const t = play({ history: ['d1', 'd2', 'd3'] })
  t.on()
  t.run(20)
  t.jump('evening')
  intoThePause(t)
  t.jump('day')
  t.run(200)
  expect(heard(t).length).toBeGreaterThan(2)
})

test('a written ending that is kept after a jump still ends when it ends', () => {
  const t = play({ history: ['n1'] })
  t.show.period = 'night'
  t.on()
  t.run(40)
  t.jump('day')
  t.run(3)
  expect(t.starts()).toHaveLength(2)
  t.jump('night')
  t.run(40)
  const [first] = t.starts()
  expect(first.id).toBe('ending')
  expect(heard(t)[1].at - (first.at + 60)).toBeLessThan(3)
})

test('a load for a sky that has gone is replaced before it starts', () => {
  const t = play({ delay: (now) => (now < 1 ? 0.3 : 6) })
  t.on()
  t.run(20)
  t.jump('night')
  t.run(2)
  t.jump('morning')
  t.run(30)
  expect(heard(t).slice(1).map((s) => s.id[0])).toEqual(['m'])
})

test('a sky moved while the first track loads is followed by that first track', () => {
  const t = play({ delay: 1 })
  t.on()
  t.run(0.5)
  t.jump('night')
  t.run(10)
  expect(['n1', 'ending']).toContain(t.starts().at(-1).id)
  expect(t.starts().filter((s) => s.id !== 'theme')).toHaveLength(1)
})

test('choosing the queued track drops a slower choice made before it', () => {
  const t = play({ delay: (now) => (now < 60 ? 0.3 : 4) })
  t.on()
  t.run(62)
  const queued = t.starts()[1]
  t.show.choice = 'n1'
  t.poke()
  t.show.choice = queued.id
  t.run(30)
  expect(t.starts().map((s) => s.id)).not.toContain('n1')
})

test('recordings that fail slowly do not keep the theme waiting', () => {
  const t = play({ delay: 2, broken: tracks.map((x) => x.id) })
  t.on()
  t.run(8)
  expect(t.starts()[0]?.id).toBe('theme')
  expect(t.starts()[0].at).toBeLessThan(3.5)
})

test('with nothing but the theme it loops on without fading or restarting', () => {
  const t = play({ broken: tracks.map((x) => x.id) })
  t.on()
  t.run(400)
  expect(t.starts().map((s) => s.id)).toEqual(['theme'])
  expect(t.leaves()).toHaveLength(0)
})

test('a chosen track that cannot be had leaves the music as it was', () => {
  const t = play({ broken: ['n1'] })
  t.on()
  t.run(10)
  t.show.choice = 'n1'
  t.run(5)
  expect(t.of('unavailable')).toMatchObject([{ id: 'n1' }])
  expect(t.starts()).toHaveLength(1)
  expect(t.leaves()).toHaveLength(0)
})

test('a clock held by a game does not move the music', () => {
  const t = play()
  t.on()
  t.run(20)
  t.show.held = true
  t.jump('night')
  t.run(20)
  t.show.held = false
  t.jump('day')
  t.run(10)
  expect(t.starts()).toHaveLength(1)
})

test('a loop that restarts bare fades out before its own end', () => {
  const own = tracks.map((x) => (x.id === 'd1' ? { ...x, restarts: true } : x))
  const it = director({ tracks: own, fallback, random: () => 0 })
  const show = { period: 'day', choice: 'auto' }
  it.start(0, show)
  const [start] = it.ready('d1', 0.1).filter((c) => c.type === 'start')
  const commands = []
  for (let now = 0.25; now < 70; now += 0.25) {
    for (const c of it.tick(now, show)) {
      commands.push(c)
      if (c.type === 'load') commands.push(...it.ready(c.id, now))
    }
  }
  const exit = commands.find((c) => c.type === 'leave')
  expect(exit.to - start.at).toBeCloseTo(64, 5)
  expect(exit.to - exit.from).toBeCloseTo(2, 5)
})

test('the only recording to be had plays even when its hour has passed', () => {
  const t = play({ broken: tracks.map((x) => x.id).filter((id) => id !== 'd1') })
  t.show.period = 'night'
  t.on()
  t.run(30)
  expect(t.starts().at(-1).id).toBe('d1')
})

test('a follower whose recording went missing during the pause is fetched again', () => {
  const t = play()
  t.on()
  intoThePause(t)
  const gone = t.starts().at(-1)
  t.lose(gone.voice)
  t.run(3)
  expect(t.starts().at(-1)).toMatchObject({ id: gone.id })
  expect(t.starts().at(-1).voice).not.toBe(gone.voice)
  expect(t.starts().at(-1).at).toBeLessThan(t.now)
})

test('a follower chosen for the old sky does not get to play out its whole visit', () => {
  const t = play({ history: ['d1', 'd2', 'd3'] })
  t.on()
  t.run(20)
  t.jump('evening')
  intoThePause(t)
  t.jump('day')
  t.run(20)
  expect(tracks.find((x) => x.id === heard(t).at(-1).id).pools).toContain('day')
})

test('the next button overlaps the two tracks and the sky eases into unsynchronised pieces', () => {
  const t = play()
  t.on()
  t.run(10)
  t.skip()
  t.run(8)
  const second = t.starts()[1]
  expect(second.fadeIn).toBeGreaterThan(1)
  expect(t.leaves()[0].to - second.at).toBeGreaterThan(1)
  t.jump('night')
  t.run(12)
  expect(t.starts()[2].fadeIn).toBeGreaterThan(0.5)
})
