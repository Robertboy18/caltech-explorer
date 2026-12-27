// Tuning and fixed lists shared by the match sim, its hosts and the views.
// Distances are metres, speeds m/s, angles radians. Durations are whole ticks.

export const V = 1
export const TICK = 1000 / 60
export const DT = 1 / 60
export const ticks = (seconds) => Math.round(seconds * 60)

const deep = (o) => {
  for (const value of Object.values(o)) if (value && typeof value === 'object') deep(value)
  return Object.freeze(o)
}
const radians = (degrees) => (degrees * Math.PI) / 180

// side counts the keeper. A null length or width means the painted pitch.
export const FORMATS = deep({
  2: { side: 2, length: 26, width: 18, goalWidth: 4, goalHeight: 2, netDepth: 1.2, boxDepth: 4, boxHalf: 6, circle: 3, spot: 5, gap: 3 },
  3: { side: 3, length: 36, width: 24, goalWidth: 4.8, goalHeight: 2.2, netDepth: 1.5, boxDepth: 6, boxHalf: 9, circle: 4, spot: 7, gap: 4 },
  5: { side: 5, length: 50, width: 32, goalWidth: 6, goalHeight: 2.2, netDepth: 1.5, boxDepth: 9, boxHalf: 12, circle: 5, spot: 9, gap: 5 },
  full: { side: 5, length: null, width: null, goalWidth: 7.32, goalHeight: 2.44, netDepth: 2, boxDepth: 16.5, boxHalf: 20.16, circle: 9.15, spot: 11, gap: 9.15 },
})

// Running speeds. charging and stunned multiply whatever else applies.
export const SPEED = deep({ jog: 5.5, sprint: 8, carry: 7, charging: 0.7, stunned: 0.3, dive: 4.5 })

// How near the ball or a body something has to be, and how fast it may arrive.
export const REACH = deep({
  trap: 1, trapHeight: 0.7, trapSpeed: 13, steal: 0.6,
  body: 0.5, bodySpeed: 12, bodyHeight: 1.8,
  tackle: 1.4, slide: 2.2,
})

// Contact between bodies. A tackle or slide touches an opponent within contact
// and the ball within foot; once it has had the ball, a later contact with the
// ball beyond playing is a foul again. behind is the least dot of the two
// facings that is from behind (60 degrees); reckless the ball distance that
// makes a sprinting slide from behind a red; sprint the speed that counts.
export const FOULS = deep({ contact: 0.7, foot: 0.75, playing: 1.2, behind: 0.5, reckless: 1.5, sprint: 6.5 })

// Kicks each side takes in a shootout before sudden death.
export const SHOOTOUT = 5

// Indexed by level. speed scales the CPU opponents of the people playing;
// guard is how long a CPU holds a new ball off a person and mark how closely
// one shadows a person, 0 to 1. A keeper's set is his reach before he has read
// the shot, dive the speed of his dive, both for a 3 a side goal;
// tackles is 0 never, 1 sometimes, 2 often; protect is for a person's new ball;
// reach is how far a diving keeper's hands get, sight how many ticks a keeper
// takes to read a shot (much quicker than anyone's choice of what to do), and
// hold the fastest shot, in m/s, a keeper catches rather than pushes away.
// fooled is the share of his dive he manages against a person's placed shot.
// clumsy is the chance a CPU goes in though the man is nearer than the ball,
// judge how far offside a team mate must be for a CPU passer to see it, and
// guess how often a keeper goes the right way at a penalty.
export const LEVELS = deep([
  { name: 'easy', reaction: ticks(0.4), noise: radians(8), tackles: 0, speed: 0.85, assist: 0.9, protect: ticks(1), guard: ticks(0.5), mark: 0.3, reach: 1, sight: 12, hold: 18, set: 0.74, dive: 3.9, fooled: 0.9, clumsy: 0, judge: 1.4, guess: 0.2 },
  { name: 'normal', reaction: ticks(0.28), noise: radians(5), tackles: 1, speed: 1, assist: 0.6, protect: ticks(0.7), guard: ticks(0.7), mark: 0.65, reach: 1.05, sight: 12, hold: 20, set: 0.85, dive: 4.2, fooled: 0.9, clumsy: 0.4, judge: 0.8, guess: 0.25 },
  { name: 'hard', reaction: ticks(0.18), noise: radians(2.5), tackles: 2, speed: 1.06, assist: 0.2, protect: ticks(0.7), guard: ticks(0.9), mark: 0.85, reach: 1.12, sight: 11, hold: 21, set: 0.92, dive: 4.4, fooled: 0.85, clumsy: 0.25, judge: 0.35, guess: 0.3 },
])

export const TIMES = deep({
  lobby: ticks(20), countdown: ticks(3), celebration: ticks(3), halftime: ticks(5), fulltime: ticks(20),
  restartReady: ticks(1), autoTake: ticks(6), cpuTake: ticks(1.2), dropped: ticks(8), endCap: ticks(10),
  cooldown: ticks(0.3), buffer: ticks(0.25), charge: ticks(0.7),
  protect: ticks(0.7), contest: ticks(0.3), reclaim: ticks(0.5),
  tackleCooldown: ticks(1), lunge: ticks(0.35), slide: ticks(0.6), stun: ticks(0.8),
  advantage: ticks(2), offsideLine: ticks(1.5), sinBin: ticks(60),
  // A card stops play for this much added time.
  booking: ticks(3), stumble: ticks(0.4), encroach: ticks(1),
  // The least wait before a penalty, and before a CPU's shot at a wall.
  penaltyReady: ticks(2), wall: ticks(2.2),
  extraTime: ticks(60), shootoutStart: ticks(3), shootoutPause: ticks(1.5), shootoutFlight: ticks(3),
  keeperHold: ticks(1.5), think: 10, call: ticks(0.5), callGap: ticks(1), ownPass: ticks(1.2), reserve: ticks(60), history: 20,
})

export const PHASES = deep(['lobby', 'countdown', 'restart', 'live', 'goal', 'halftime', 'shootout', 'fulltime'])
export const RESTARTS = deep(['kickoff', 'throwin', 'corner', 'goalkick', 'freekick', 'penalty', 'drop'])
// What a player can ask for.
export const KINDS = deep(['shot', 'pass', 'lob', 'tackle', 'slide', 'call'])
// How a player can last have touched the ball.
export const TOUCHES = deep(['shot', 'pass', 'lob', 'throw', 'trap', 'steal', 'tackle', 'block', 'save', 'catch'])
// What the views and sounds are told about.
export const EVENTS = deep([
  'shot', 'pass', 'lob', 'throw', 'trap', 'steal', 'block', 'save', 'catch', 'tackle', 'slide', 'call',
  'bounce', 'post', 'kickoff', 'goal', 'throwin', 'corner', 'goalkick', 'freekick', 'penalty', 'drop',
  'offside', 'foul', 'card', 'advantage', 'double', 'halftime', 'fulltime', 'whistle',
])
