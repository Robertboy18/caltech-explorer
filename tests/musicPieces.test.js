import { expect, test } from 'vitest'
import { pieces, periodOf, playlist, arrange, passes } from '../src/musicPieces'

const everything = (piece, pass) => {
  const events = []
  for (let bar = 0; bar < 8; bar++)
    for (let step = 0; step < piece.bar; step++)
      events.push(...arrange(piece, pass, bar, step).map((e) => ({ ...e, bar, step })))
  return events
}

test('every piece is eight well-formed bars in a comfortable range', () => {
  expect(Object.keys(pieces)).toEqual(['olive', 'morning', 'stroll', 'gold', 'night'])
  for (const piece of Object.values(pieces)) {
    expect(piece.name.length).toBeGreaterThan(3)
    expect(piece.bpm).toBeGreaterThanOrEqual(54)
    expect(piece.bpm).toBeLessThanOrEqual(110)
    expect(piece.chords).toHaveLength(8)
    expect(piece.lead.length % piece.bar).toBe(0)
    for (const { bass, notes } of piece.chords) {
      expect(notes).toHaveLength(4)
      expect(bass).toBeLessThan(Math.min(...notes))
    }
    for (let pass = 0; pass < passes; pass++)
      for (const { note, gain, len } of everything(piece, pass)) {
        expect(note, piece.name).toBeGreaterThanOrEqual(28)
        expect(note, piece.name).toBeLessThanOrEqual(96)
        expect(gain).toBeGreaterThan(0)
        expect(gain).toBeLessThan(0.2)
        expect(len).toBeGreaterThan(0)
      }
  }
})

test('the current theme is kept note for note', () => {
  const lead = everything(pieces.olive, 1).filter((e) => e.part === 'lead')
  expect(lead.slice(0, 4).map((e) => e.note)).toEqual([78, 76, 73, 69])
  expect(pieces.olive.bpm).toBe(84)
})

test('an arrangement builds, thins and returns rather than looping the same bar', () => {
  for (const piece of Object.values(pieces)) {
    const parts = Array.from({ length: passes }, (_, pass) =>
      new Set(everything(piece, pass).map((e) => e.part)))
    // Opens without the melody, then brings it in.
    expect(parts[0].has('lead'), piece.name).toBe(false)
    expect(parts[1].has('lead')).toBe(true)
    expect(parts[2].has('echo')).toBe(true)
    // The breakdown drops the arpeggio.
    expect(parts[3].has('arp')).toBe(false)
    expect(parts[4]).toEqual(parts[2])
  }
})

test('the time of day picks the pieces, and a chosen piece plays alone', () => {
  expect([6, 13, 18, 23, 2].map(periodOf)).toEqual(['morning', 'day', 'evening', 'night', 'night'])
  expect(playlist(8)).toEqual(['morning', 'olive'])
  expect(playlist(14)[0]).toBe('olive')
  expect(playlist(18)[0]).toBe('gold')
  expect(playlist(22)[0]).toBe('night')
  expect(playlist(8, 'night')).toEqual(['night'])
  // Something stored by an older or newer version falls back to the clock.
  expect(playlist(8, 'polka')).toEqual(['morning', 'olive'])
})
