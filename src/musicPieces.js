// Original music for the campus, written as data: eight bars of chords, an
// arpeggio figure and a melody for each piece. Notes are MIDI numbers, one
// melody entry per eighth note, and 0 is a rest.

const bars = (...rows) => rows.flat()
const chord = (bass, ...notes) => ({ bass, notes })
// The timbres: partials as [frequency ratio, level], seconds to reach full
// level, and how much of each note goes to the reverb.
const soft = { partials: [[1, 1]], attack: 0.035, room: 0.16 }
const warm = { wave: 'triangle', partials: [[1, 1]], attack: 0.035, room: 0.2 }
const mallet = { partials: [[1, 1], [3.93, 0.16]], attack: 0.008, room: 0.22 }
const electric = { partials: [[1, 0.8], [1.004, 0.5], [2, 0.12]], attack: 0.02, room: 0.26 }
const bell = { partials: [[1, 1], [2.76, 0.2], [5.4, 0.05]], attack: 0.006, room: 0.5 }
const box = { partials: [[1, 1], [3, 0.1]], attack: 0.01, room: 0.3 }

export const pieces = {
  // The campus theme as it has always been.
  olive: {
    name: 'Olive Walk', bpm: 84, bar: 8, hold: 5,
    voices: { pad: warm, bass: soft, arp: soft, lead: soft, echo: soft },
    levels: { pad: 0.035, bass: 0.16, arp: 0.043, lead: 0.068 },
    chords: [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 59, 61],
      [42, 49, 57, 61], [47, 54, 62, 66], [43, 50, 57, 59], [45, 52, 56, 62]]
      .map((notes) => chord(notes[0] - 12, ...notes)),
    arp: [[0, 1, 2, 3, 1, 3, 2, 1], [0, 1, 2, 3, 1, 3, 2, 1]],
    lead: bars(
      [78, 0, 76, 73, 0, 69, 73, 0], [74, 0, 0, 73, 71, 0, 69, 0],
      [66, 0, 71, 0, 74, 73, 71, 0], [69, 0, 73, 0, 76, 0, 0, 0]),
  },
  morning: {
    name: 'Millikan Morning', bpm: 96, bar: 8, hold: 3,
    voices: { pad: warm, bass: soft, arp: mallet, lead: mallet, echo: mallet },
    levels: { pad: 0.031, bass: 0.156, arp: 0.046, lead: 0.098 },
    chords: [chord(43, 55, 59, 62, 66), chord(42, 54, 57, 62, 66), chord(40, 55, 59, 62, 64),
      chord(48, 52, 55, 59, 64), chord(47, 55, 59, 62, 67), chord(45, 57, 60, 64, 67),
      chord(48, 52, 55, 59, 64), chord(38, 57, 62, 64, 69)],
    arp: [[0, 1, 2, 3, 2, 1, 2, 1], [0, 2, 1, 3, 1, 2, 0, 2]],
    lead: bars(
      [71, 0, 74, 0, 79, 0, 0, 76], [74, 0, 0, 0, 69, 0, 71, 0],
      [71, 0, 76, 0, 79, 0, 76, 0], [76, 0, 0, 74, 0, 0, 72, 0],
      [74, 0, 79, 0, 83, 0, 0, 81], [79, 0, 76, 0, 0, 0, 72, 74],
      [76, 0, 0, 0, 79, 0, 76, 0], [74, 0, 0, 0, 0, 0, 0, 0]),
  },
  // A waltz: the bass on one, the chord on two and three.
  stroll: {
    name: 'Arroyo Waltz', bpm: 104, bar: 6, hold: 4,
    voices: { pad: warm, bass: soft, arp: box, lead: box, echo: box },
    levels: { pad: 0.029, bass: 0.195, arp: 0.029, lead: 0.1 },
    chords: [chord(45, 57, 61, 64, 69), chord(42, 54, 57, 61, 66), chord(38, 57, 62, 66, 69),
      chord(40, 56, 59, 64, 68), chord(45, 57, 61, 64, 69), chord(37, 56, 61, 64, 68),
      chord(38, 57, 62, 66, 69), chord(40, 56, 59, 62, 68)],
    arp: [[-1, -1, [0, 1, 2], -1, [0, 1, 2], -1], [-1, -1, [1, 2, 3], -1, [1, 2, 3], -1]],
    lead: bars(
      [76, 0, 0, 0, 73, 0], [73, 0, 69, 0, 0, 0], [74, 0, 78, 0, 76, 0], [76, 0, 0, 0, 0, 0],
      [81, 0, 0, 0, 76, 0], [80, 0, 76, 0, 73, 0], [78, 0, 74, 0, 69, 0], [71, 0, 0, 0, 0, 0]),
  },
  gold: {
    name: 'Pasadena Gold', bpm: 72, bar: 8, hold: 5,
    voices: { pad: warm, bass: soft, arp: electric, lead: electric, echo: soft },
    levels: { pad: 0.029, bass: 0.168, arp: 0.038, lead: 0.074 },
    chords: [chord(41, 57, 60, 64, 69), chord(40, 55, 59, 62, 67), chord(38, 53, 57, 60, 65),
      chord(48, 52, 55, 59, 64), chord(46, 53, 57, 62, 65), chord(45, 52, 55, 60, 64),
      chord(43, 53, 58, 62, 65), chord(48, 52, 58, 62, 64)],
    arp: [[0, -1, 1, -1, 2, -1, 3, -1], [0, -1, 2, 1, -1, 3, -1, 2]],
    lead: bars(
      [0, 0, 76, 0, 0, 0, 72, 0], [74, 0, 0, 0, 71, 0, 0, 0],
      [0, 0, 72, 0, 74, 0, 77, 0], [76, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 74, 0, 77, 0, 81, 0], [79, 0, 0, 76, 0, 0, 0, 0],
      [0, 74, 0, 0, 77, 0, 74, 0], [72, 0, 0, 0, 0, 0, 0, 0]),
  },
  night: {
    name: 'Lily Pond', bpm: 58, bar: 8, hold: 8,
    voices: { pad: warm, bass: soft, arp: bell, lead: bell, echo: bell },
    levels: { pad: 0.028, bass: 0.127, arp: 0.03, lead: 0.058 },
    chords: [chord(45, 55, 59, 60, 64), chord(41, 53, 57, 60, 64), chord(48, 52, 55, 59, 64),
      chord(43, 50, 55, 59, 64), chord(45, 55, 59, 60, 64), chord(41, 53, 57, 60, 64),
      chord(38, 53, 57, 60, 65), chord(40, 52, 55, 59, 62)],
    arp: [[0, -1, -1, 1, -1, -1, 2, -1], [-1, 2, -1, -1, 3, -1, -1, 1]],
    lead: bars(
      [76, 0, 0, 0, 0, 0, 83, 0], [0, 0, 0, 0, 81, 0, 0, 0],
      [79, 0, 0, 0, 0, 76, 0, 0], [0, 0, 74, 0, 0, 0, 0, 0],
      [76, 0, 0, 0, 0, 0, 84, 0], [0, 0, 0, 0, 81, 0, 0, 0],
      [77, 0, 0, 0, 0, 74, 0, 0], [76, 0, 0, 0, 0, 0, 0, 0]),
  },
}

// One piece plays its eight bars this many times before the next begins: an
// opening, the melody, the full band, a breakdown and the full band again.
export const passes = 5
const full = ['pad', 'bass', 'arp', 'lead', 'echo']
const layers = [['pad', 'arp'], ['pad', 'bass', 'arp', 'lead'], full, ['pad', 'bass', 'lead'], full]

/** The notes starting on one eighth, with offsets and lengths in eighths. */
export function arrange(piece, pass, bar, step) {
  const on = layers[pass]
  const { bass, notes } = piece.chords[bar]
  const { levels } = piece
  const events = []
  const add = (part, note, len, gain, at = 0) =>
    on.includes(part) && events.push({ part, note, len, gain, at })
  if (step === 0) {
    for (const note of notes) add('pad', note, piece.bar * 1.4, levels.pad)
    add('bass', bass, piece.bar * 0.7, levels.bass)
  }
  // A waltz keeps its single bass note; four-time walks to the half bar.
  if (piece.bar === 8 && step === 4) add('bass', bass, piece.bar * 0.7, levels.bass * 0.8)
  const figure = piece.arp[pass === 2 || pass === 4 ? 1 : 0][step]
  for (const index of [figure].flat())
    if (index >= 0) add('arp', notes[index] + 12, 3, pass ? levels.arp : levels.arp * 0.8)
  const melody = piece.lead[(bar * piece.bar + step) % piece.lead.length]
  if (melody) {
    add('lead', melody, piece.hold, levels.lead)
    add('echo', melody + 12, 1, levels.lead * 0.2)
    add('echo', melody, 3.4, levels.lead * 0.26, 1.43)
  }
  return events
}

export function periodOf(hour) {
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'day'
  return hour >= 17 && hour < 20 ? 'evening' : 'night'
}

const sets = {
  morning: ['morning', 'olive'],
  day: ['olive', 'stroll', 'morning'],
  evening: ['gold', 'olive'],
  night: ['night', 'gold'],
}

/** The pieces to take turns at this Pasadena hour, unless one was chosen. */
export const playlist = (hour, choice) =>
  Object.hasOwn(pieces, choice ?? '') ? [choice] : sets[periodOf(hour)]
