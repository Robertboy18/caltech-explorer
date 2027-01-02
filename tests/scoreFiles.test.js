import { readdirSync, statSync } from 'node:fs'
import { expect, test } from 'vitest'
import { recordings, tracks } from '../src/soundtrack/tracks'

test('the published MP3s match their cache keys and supply credits', () => {
  const folder = new URL('../public/music/', import.meta.url)
  expect(readdirSync(folder).sort()).toEqual(recordings.map(t => t.id + '.mp3').sort())
  for (const t of recordings) {
    expect(statSync(new URL(t.id + '.mp3', folder)).size).toBe(t.bytes)
    expect(t.artist).toBeTruthy()
    if (t.studio) continue
    expect(t.source).toMatch(/^https:\/\//)
    expect(['CC0', 'CC BY 3.0', 'CC BY 4.0']).toContain(t.license)
  }
})

test('each period has one synchronized opener and alternatives', () => {
  for (const period of ['morning', 'day', 'evening', 'night']) {
    const openers = tracks.filter(t => t.opens === period)
    expect(openers).toHaveLength(1)
    expect(openers[0]).toMatchObject({ studio: true, bpm: 96, pools: [period] })
    expect(tracks.some(t => !t.studio && t.pools.includes(period))).toBe(true)
  }
})
