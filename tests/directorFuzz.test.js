import { expect, test } from 'vitest'
import { director } from '../src/soundtrack/director'
import { tracks } from '../src/soundtrack/tracks'
import { theme } from '../src/soundtrack/theme'
import { span, timing } from '../src/soundtrack/timing'

const periods = ['morning', 'day', 'evening', 'night']
const byId = new Map([...tracks, theme].map((t) => [t.id, t]))
const slowest = 6 // the longest a simulated download takes

// A listener doing anything at all, with downloads that take their time and
// sometimes fail. The model keeps what would be heard from the commands alone.
function session(seed, { quiet = false } = {}) {
  let state = seed
  const random = () => (state = (state * 48271) % 2147483647) / 2147483647
  const any = (list) => list[Math.floor(random() * list.length)]
  const broken = new Set()
  if (!quiet && random() < 0.4) for (let i = 0; i < 4; i++) broken.add(any(tracks).id)
  const it = director({ tracks, fallback: theme, random })
  const show = { period: any(periods), speed: 1, jumped: false, choice: 'auto' }
  const voices = new Map(), loading = new Map(), late = [], onSpans = []
  let now = 0, on = false

  function take(commands) {
    for (const c of commands) {
      if (c.type === 'load' && !loading.has(c.id)) loading.set(c.id, now + 0.1 + random() * slowest)
      if (c.type === 'silence') {
        loading.clear()
        for (const v of voices.values()) v.until = Math.min(v.until, now + 0.25)
      }
      if (c.type === 'start') {
        if (c.at < now - 1e-9) late.push(c)
        const track = byId.get(c.id)
        const until = c.loop ? Infinity : c.at - c.offset + span(track)
        voices.set(c.voice, { id: c.id, at: c.at, until, natural: until })
      }
      if (c.type === 'leave') {
        if (c.from < now - 1e-9) late.push(c)
        const v = voices.get(c.voice)
        if (v) v.until = Math.min(v.until, c.to + timing.tail)
      }
      if (c.type === 'stay') {
        const v = voices.get(c.voice)
        // A source that has already stopped cannot be brought back.
        if (v && v.until > now) v.until = v.natural
      }
      if (c.type === 'cancel') voices.delete(c.voice)
    }
  }
  function settle() {
    for (const [id, at] of loading)
      if (at <= now) {
        loading.delete(id)
        take(broken.has(id) ? it.failed(id, now) : it.ready(id, now))
      }
  }
  function act() {
    const roll = random()
    if (roll < 0.25) Object.assign(show, { period: any(periods), jumped: random() < 0.7 })
    else if (roll < 0.45) show.choice = random() < 0.5 ? 'auto' : any([...tracks, theme]).id
    else if (roll < 0.65) take(it.skip(now))
    else if (roll < 0.72) show.speed = any([0, 1, 60, 600, 3600])
    else if (roll < 0.8) show.held = !show.held
    else if (roll < 0.9) {
      on = !on
      if (on) onSpans.push({ from: now })
      else onSpans.at(-1).to = now
      take(on ? it.start(now, show) : it.stop(now))
    }
  }
  on = true
  onSpans.push({ from: 0 })
  take(it.start(0, show))
  const step = 0.25
  const busy = 900, calm = 1500
  for (now = step; now <= busy + calm; now += step) {
    // Late timers happen: a hidden tab may tick once a second or less.
    if (random() < 0.02) now += random() * 3
    if (!quiet && now < busy && random() < 0.03) act()
    if (now >= busy && !on) {
      on = true
      onSpans.push({ from: now })
      take(it.start(now, show))
    }
    take(it.tick(now, show))
    show.jumped = false
    settle()
  }
  if (!onSpans.at(-1).to) onSpans.at(-1).to = busy + calm - 5
  return { voices: [...voices.values()], onSpans, late, show, busy, calm, broken }
}

/** Stretches of at least `least` seconds in [from, to] with nothing sounding. */
function silences(voices, from, to, least) {
  const heard = voices.filter((v) => v.until > from && v.at < to).sort((a, b) => a.at - b.at)
  const gaps = []
  let covered = from
  for (const v of heard) {
    if (v.at - covered > least) gaps.push([covered, v.at])
    covered = Math.max(covered, v.until)
  }
  if (to - covered > least) gaps.push([covered, to])
  return gaps
}

const seeds = Array.from({ length: 300 }, (_, i) => i * 7919 + 17)

test('whatever a listener does, the music never goes quiet for long', () => {
  // A rest, a slow download and its retries are all the silence there may be.
  const allowed = timing.rest.night + 4 * slowest
  for (const seed of seeds) {
    const s = session(seed)
    for (const { from, to } of s.onSpans)
      expect({ seed, gaps: silences(s.voices, from, to, allowed) }).toEqual({ seed, gaps: [] })
  }
}, 60000)

test('nothing is ever scheduled in the past, and only a change of track overlaps', () => {
  for (const seed of seeds) {
    const s = session(seed)
    expect({ seed, late: s.late }).toEqual({ seed, late: [] })
    const sorted = [...s.voices].sort((a, b) => a.at - b.at)
    for (let i = 2; i < sorted.length; i++)
      // A third voice may not start while two are still sounding.
      expect({ seed, three: sorted[i].at < Math.min(sorted[i - 1].until, sorted[i - 2].until) - 1e-6 })
        .toEqual({ seed, three: false })
    for (let i = 1; i < sorted.length; i++) {
      const overlap = Math.min(sorted[i - 1].until, sorted[i].until) - sorted[i].at
      // Two tracks together only across a change: never longer than a bar or so.
      expect({ seed, overlap: overlap > 4 }).toEqual({ seed, overlap: false })
    }
  }
}, 60000)

test('left alone, each pool plays on with tracks that suit it', () => {
  for (const seed of seeds.slice(0, 40)) {
    const s = session(seed, { quiet: true })
    const later = s.voices.filter((v) => v.at > 400)
    expect(later.length).toBeGreaterThan(5)
    for (const v of later) expect({ seed, fits: byId.get(v.id).pools.includes(s.show.period) })
      .toEqual({ seed, fits: true })
    expect(silences(s.voices, 10, 2300, 4)).toEqual([])
  }
}, 60000)
