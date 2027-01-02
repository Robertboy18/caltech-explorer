import { expect, test, vi } from 'vitest'
import { gameScore, eligible } from '../src/soundtrack/gameScore'

const catalog = {
  games: [
    {key:'hoops', pools:['competitive','intense']},
    {key:'soccer', pools:['competitive','intense']},
    {key:'sprint', pools:['intense','competitive']},
    {key:'board', pools:['focus','adventure']},
  ],
  tracks: [
    {id:'a', category:'competitive', seconds:120},
    {id:'b', category:'intense', seconds:120, bpm:120, beat:2},
    {id:'c', category:'intense', seconds:120, bpm:120},
    {id:'d', category:'focus', seconds:60},
  ],
}
function setup(trial, auto = true, profile) {
  let game = null, time = -2, callbacks
  const ctx = { currentTime: 10 }, commands = [], heard = vi.fn(), pause = vi.fn(), resume = vi.fn()
  const score = gameScore(ctx, {
    catalog, profile, automatic: () => auto, activity: () => game, sprintTime: () => time, trial,
    pause, resume, heard, random: () => 0,
    createPlayer: (events) => {
      callbacks = events
      return { obey: command => commands.push(command) }
    },
  })
  const of = type => commands.filter(c=>c.type===type)
  return {score, ctx, of, pause, resume, heard, ...callbacks,
    manual() { auto = false },
    play(key) { game = key; score.tick() },
    elapse(t) { time += t; ctx.currentTime += t; score.tick() },
  }
}
test('sprint uses measured half-second pulses only', () => {
  expect(eligible(catalog,'sprint').map(t=>t.id)).toEqual(['b'])
  expect(eligible(catalog,'soccer').map(t=>t.id)).toEqual(['a','b','c'])
  expect(eligible(catalog,'other')).toEqual([])
})
test('campus continues through loading, resumes once after the activity', () => {
  const s=setup()
  s.play(null)
  expect(s.of('load')).toHaveLength(0)
  s.play('soccer')
  s.play('soccer')
  expect(s.of('load')).toHaveLength(1)
  expect(s.pause).not.toHaveBeenCalled()
  s.ready('a')
  expect(s.pause).toHaveBeenCalledOnce()
  expect(s.heard).toHaveBeenCalledOnce()
  s.play(null)
  s.play(null)
  expect(s.resume).toHaveBeenCalledOnce()
  expect(s.of('silence')).toHaveLength(1)
})
test('skip and a different sport share recent history', () => {
  const s=setup()
  s.play('soccer')
  s.ready('a')
  s.score.skip()
  s.ready('b')
  s.play('hoops')
  expect(s.of('load').map(c=>c.id)).toEqual(['a','b','c'])
})
test('a late load cannot take over after exit, mute or game change', () => {
  const s=setup()
  s.play('soccer')
  s.play('board')
  s.ready('a')
  s.play(null)
  s.ready('d')
  s.play('soccer')
  s.score.stop()
  s.ready('a')
  expect(s.of('start')).toHaveLength(0)
})
test('failed loads are bounded, then leave campus alone', () => {
  const s=setup()
  s.play('soccer')
  for (const id of ['a','b','c']) s.failed(id)
  s.elapse(60)
  expect(s.of('load')).toHaveLength(3)
  expect(s.pause).not.toHaveBeenCalled()
})
test('a one-game audition overrides the pool, then returns to rotation', () => {
  const s=setup({game:'soccer',id:'d'})
  s.play('soccer')
  s.ready('d')
  s.elapse(59.6)
  expect(s.of('load').map(c=>c.id)).toEqual(['d','a'])
  s.ready('a')
  expect(s.of('leave')).toHaveLength(1)
  s.score.stop()
  expect(s.resume).not.toHaveBeenCalled()
})
test('syncs the audio downbeat to Go, even when late, and corrects a stopped race clock', () => {
  const s=setup()
  s.play('sprint')
  s.elapse(2.25)
  s.ready('b')
  const first=s.of('start')[0]
  expect(first.offset-2).toBeCloseTo(0.25+first.at-s.ctx.currentTime)
  s.elapse(3)
  expect(s.of('start')).toHaveLength(1)
  s.ctx.currentTime+=1
  s.score.tick()
  expect(s.of('start')).toHaveLength(2)
  expect(s.of('load')).toHaveLength(1)
})
test('falls back to campus during a stalled handoff, then accepts the next song', () => {
  const s=setup()
  s.play('hoops')
  s.ready('a')
  s.elapse(119.5)
  s.elapse(8)
  expect(s.resume).toHaveBeenCalledOnce()
  s.ready('b')
  expect(s.pause).toHaveBeenCalledTimes(2)
})
test('a paused race does not keep restarting audio', () => {
  const s=setup()
  s.play('sprint')
  s.ready('b')
  for (let i=0;i<10;i++) {
    s.ctx.currentTime+=0.25
    s.score.tick()
  }
  expect(s.of('start').length).toBeLessThanOrEqual(2)
  s.elapse(.25)
  expect(s.of('start').length).toBeLessThanOrEqual(3)
})
test('a manual pick allows only the game selected for review', () => {
  const s=setup({game:'board',id:'a'},false)
  s.play('hoops')
  expect(s.of('load')).toHaveLength(0)
  s.play('board')
  s.ready('a')
  expect(s.of('start')).toHaveLength(1)
  s.play(null)
  s.play('board')
  expect(s.resume).toHaveBeenCalledOnce()
  expect(s.of('load')).toHaveLength(1)
})

test('ease into the game over the campus tail, start loading before the last bar, then blend back', () => {
  const s = setup()
  s.play('soccer')
  s.ready('a')
  const start = s.of('start')[0]
  expect(start.fadeIn).toBeGreaterThanOrEqual(2)
  expect(s.pause).toHaveBeenCalledWith(start.fadeIn)
  s.elapse(116.6)
  expect(s.of('load')).toHaveLength(2)
  s.ready('b')
  const next = s.of('start')[1]
  const exit = s.of('leave')[0]
  expect(exit.to - next.at).toBeCloseTo(next.fadeIn)
  expect(exit.to).toBeLessThanOrEqual(start.at + 120)
  s.play(null)
  expect(s.of('silence')[0].fade).toBeGreaterThanOrEqual(2)
  s.score.stop()
  expect(s.of('silence').at(-1).fade).toBeUndefined()
})

test('fade up through the sprint countdown without shifting the beat', () => {
  const s = setup()
  s.play('sprint')
  s.ready('b')
  const start = s.of('start')[0]
  expect(start.fadeIn).toBeGreaterThan(1)
  expect(start.offset + 12 - start.at).toBeCloseTo(2)
})

test('unapproved tracks can only be requested explicitly, even with a matching category', () => {
  const preview = { ...catalog, tracks: catalog.tracks.map(t => ({ ...t, reviewOnly: true })) }
  expect(eligible(preview, 'soccer')).toEqual([])
})

test('an automatic game track cannot take over after a manual pick while loading', () => {
  const s = setup()
  s.play('soccer')
  s.score.endTrial()
  s.manual()
  s.ready('a')
  expect(s.of('start')).toHaveLength(0)
})

test('the direct soundtrack API works without a persistent history writer', () => {
  const s = setup(null, true, { music: 1 })
  s.play('soccer')
  s.ready('a')
  expect(s.heard).toHaveBeenCalledOnce()
})
