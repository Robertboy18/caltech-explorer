// How the music moves from one thing to the next, in seconds.
export const timing = {
  ahead: 30, // load the next track this long before it is due
  lead: 3, // and write the exit to the audio clock this long before its fade
  margin: 0.08, // the least notice anything can be scheduled with
  tail: 0.15, // the last drop to silence after a fade
  game: { enter: 2.6, sprint: 1.6, return: 3.4, ahead: 3.8 },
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
