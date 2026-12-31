// How the music moves from one thing to the next, in seconds.
export const timing = {
  ahead: 30, // load the next track this long before it is due
  lead: 3, // and write the exit to the audio clock this long before its fade
  margin: 0.08, // the least notice anything can be scheduled with
  tail: 0.15, // the last drop to silence after a fade
  game: { enter: 3.8, sprint: 1.6, return: 5.3, ahead: 5.5 },
  quick: 2.25, // the fade when a listener asks for something else
  overlap: 0.35, // and how soon after it begins the new track starts
  settle: 1.5, // a sky moved by hand must stay put this long
  young: 4, // and the playing track be at least this old
  fast: 600, // at this clock speed the music stops following the sky
  bridge: 2.5, // a first recording slower than this is covered by the theme
  resumable: 600,
  stall: 20, // give up on a download that sends nothing for this long
  limit: 180, // or has not finished at all in this long
  loopPad: 0.5, // every loop file carries this much of itself at each end
  passes: 2, // a loop is never played more often than this in a row
  visit: { night: 180, other: 150 },
  // After a written ending has died away, the next track starts this far down
  // and takes this many bars to reach full level.
  gentle: { floor: 0.4, bars: 4 },
  // Silence between one piece and the next; longer as the day winds down.
  // Chosen by ear: longer pauses sounded like the music had stopped.
  rest: { morning: 0.4, day: 0.4, evening: 0.8, night: 1.5 },
}

export const bar = (track) => 240 / track.bpm
export const beat = (track) => 60 / track.bpm
export const span = (track) => (track.bars ? track.bars * bar(track) : track.seconds)
// The longest phrase a loop divides into; exits land on these.
export const phrase = (track) =>
  track.bars % 8 === 0 ? 8 * bar(track) : track.bars % 4 === 0 ? 4 * bar(track) : span(track)
/** The first multiple of `step` after `origin` that is not before `time`. */
export const line = (origin, step, time) => origin + Math.ceil((time - origin) / step - 1e-6) * step

// Cross only distinct, level-matched recordings. Don't time-stretch either
// one: for dissimilar tempos keep just two beats of overlapping percussion.
export function crossover({ track, start, end, leaving }, next, reason, earliest) {
  if (leaving !== null || track === next || !track.bytes || !next.bytes) return
  const pulse = beat(track)
  const manual = reason === 'choice' || reason === 'skip'
  const natural = reason === 'rotate' || (!manual && end - earliest <= 2 * bar(track))
  const suite = track.opens && next.opens && natural && !track.bars
  const width = pulse * (suite || Math.abs(next.bpm / track.bpm - 1) > 0.09 ? 2 : 4)
  if (natural) {
    // A written ending may stop between beats, or end in a long reverb tail.
    const last = Math.floor((end - start - (track.tail ?? 0)) / pulse + 1e-6)
    const to = start + last * pulse
    const from = Math.max(to - width, line(start, pulse, earliest))
    if (to - from >= pulse - 1e-6) return { from, to }
  } else {
    const from = line(start, manual ? pulse : bar(track), earliest)
    const to = track.bars ? from + width : Math.min(end, from + width)
    if (to - from >= pulse - 1e-6) return { from, to }
  }
}
