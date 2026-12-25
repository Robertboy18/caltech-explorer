import { expect, test } from 'vitest'
import { director } from '../src/soundtrack/director'
import { player } from '../src/soundtrack/player'
import { tracks } from '../src/soundtrack/tracks'
import { theme } from '../src/soundtrack/theme'

// The real sequencer driving the real player, so that what one asks for and
// the other still holds cannot drift apart.
function deck(seed, choose, requests, silent = [], lost = []) {
  let state = seed
  const random = () => (state = (state * 48271) % 2147483647) / 2147483647
  const any = (list) => list[Math.floor(random() * list.length)]
  const waiting = []
  const param = () => ({ setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
    cancelScheduledValues() {} })
  const node = () => ({ gain: param(), connect: (to) => to, disconnect() {} })
  const ctx = {
    currentTime: 0,
    createGain: node,
    createBufferSource: () => ({ ...node(), stop() {}, start() { if (!this.buffer) silent.push(this) } }),
  }
  const plan = director({ tracks, fallback: theme, random: choose ?? random })
  const show = { period: any(['morning', 'day', 'evening', 'night']), speed: 1, jumped: false, choice: 'auto' }
  const player_ = player(ctx, {}, {
    tracks: [...tracks, theme],
    // Downloads take their time and cannot be stopped once decoding.
    load: () => new Promise((resolve) =>
      (requests ?? waiting).push({ at: ctx.currentTime + random() * 8, resolve })),
    ready: (id) => obey(plan.ready(id, ctx.currentTime)),
    failed: (id) => obey(plan.failed(id, ctx.currentTime)),
    lost: (voice) => { lost.push(voice); obey(plan.lost(voice, ctx.currentTime)) },
  })
  function obey(commands) {
    for (const command of commands) player_.obey(command)
  }
  return { ctx, plan, show, obey, silent, lost, waiting, any, random }
}

test('no track is ever started without its recording', async () => {
  for (let seed = 1; seed < 20000; seed += 101) {
    const d = deck(seed)
    let on = true, back = null
    d.obey(d.plan.start(0, d.show))
    for (let now = 0.25; now < 700; now += 0.25) {
      d.ctx.currentTime = now
      for (const load of d.waiting.filter((w) => w.at <= now)) {
        d.waiting.splice(d.waiting.indexOf(load), 1)
        load.resolve({})
      }
      // Let the player hear of finished loads before the next tick.
      for (let i = 0; i < 4; i++) await Promise.resolve()
      const roll = d.random()
      // Looking at another time of day and coming straight back is a common move.
      if (back && now >= back.at) {
        Object.assign(d.show, { period: back.period, jumped: true })
        back = null
      } else if (roll < 0.04) {
        if (d.random() < 0.7) back = { at: now + 2 + d.random() * 6, period: d.show.period }
        Object.assign(d.show, { period: d.any(['morning', 'day', 'evening', 'night']), jumped: true })
      } else if (roll < 0.047) d.show.choice = d.random() < 0.5 ? 'auto' : d.any(tracks).id
      else if (roll < 0.055) d.obey(d.plan.skip(now))
      else if (roll < 0.06) {
        on = !on
        d.obey(on ? d.plan.start(now, d.show) : d.plan.stop(now))
      }
      d.obey(d.plan.tick(now, d.show))
      d.show.jumped = false
    }
    expect({ seed, silent: d.silent.length, lost: d.lost.length }).toEqual({ seed, silent: 0, lost: 0 })
  }
}, 60000)

// Glance at another time of day just before a change of track: the download
// that glance started must not push out the follower already in memory.
test('a download abandoned by looking back does not evict the waiting follower', async () => {
  const picks = [0, 0.5]
  const requests = [], silent = [], lost = []
  const d = deck(1, () => picks.shift() ?? 0, requests, silent, lost)
  Object.assign(d.show, { period: 'day' })
  let now = 0
  async function run(until, deliver = true) {
    for (; now < until; now += 0.25) {
      d.ctx.currentTime = now
      if (deliver) for (const request of requests.splice(0)) request.resolve({})
      for (let i = 0; i < 4; i++) await Promise.resolve()
      d.obey(d.plan.tick(now, d.show))
      d.show.jumped = false
    }
  }
  d.obey(d.plan.start(0, d.show))
  await run(115) // the next day track is in memory, waiting for the visit to end
  Object.assign(d.show, { period: 'evening', jumped: true })
  await run(118, false)
  expect(requests).toHaveLength(1)
  Object.assign(d.show, { period: 'day', jumped: true })
  await run(119, false)
  await run(140)
  expect({ silent: silent.length, lost: lost.length }).toEqual({ silent: 0, lost: 0 })
})
