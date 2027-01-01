// The room's frames as they arrive, and the moment between them that is drawn:
// a little behind the newest, so that uneven arrivals do not show.
import { unpackFrame } from '../match/wire.js'

// Ticks: how far behind the frames are drawn, and how far past the last one
// anything is run on.
const behind = 9, onward = 12
// Farther than this between two frames is a placement, not a run.
const placed = 4
// A clock further back than this has started again.
const rewound = 60
const kept = 60
// How quickly the delay follows a later frame, and how slowly it recovers.
const later = 0.5, sooner = 0.05
// Nothing moves on its own in these.
const still = ['lobby', 'halftime', 'fulltime']
const moving = ['u', 'v', 'du', 'dv', 'fu', 'fv']
const flying = ['u', 'v', 'h', 'du', 'dv', 'dh']

const mix = (a, b, keys, t) =>
  Math.hypot(b.u - a.u, b.v - a.v) > placed
    ? a
    : { ...a, ...Object.fromEntries(keys.map((k) => [k, a[k] + (b[k] - a[k]) * t])) }

const run = (a, seconds) => ({ ...a, u: a.u + a.du * seconds, v: a.v + a.dv * seconds })

export function frameBuffer() {
  // Oldest first; how late frames come, in ticks; and the tick last drawn.
  let frames = [], lag = 0, drawn = -Infinity

  const latest = () => frames.at(-1) ?? null

  return {
    get latest() {
      return latest()
    },
    get lag() {
      return lag
    },
    /**
     * @param {object} msg  a match message
     * @param {number} arrived  room time in ticks
     * @returns {null|{frame:object, fresh:boolean}} null if it is not newer;
     *   fresh: the first of a match, of a court that has changed size, or of a
     *   room that has started again
     */
    add(msg, arrived) {
      const unpacked = unpackFrame(msg)
      if (!unpacked) return null
      const frame = { ...unpacked, pending: Array.isArray(msg.pending) ? msg.pending : [] }
      const last = latest()
      if (last && frame.id === last.id && frame.n <= last.n) return null
      // A lobby that grows keeps its id, and its slots no longer line up.
      const fresh = !last || frame.id !== last.id || frame.players.length !== last.players.length ||
        frame.tick < last.tick - rewound
      const sample = arrived - frame.tick
      if (fresh) {
        frames = []
        drawn = -Infinity
        lag = sample
      } else lag += (sample - lag) * (sample > lag ? later : sooner)
      frames = [...frames.slice(1 - kept), frame]
      return { frame, fresh }
    },
    /** The tick to draw at, which never goes back while the clock holds. */
    renderTick(now) {
      const due = now - lag - behind
      drawn = due < drawn - rewound ? due : Math.max(drawn, due)
      return drawn
    },
    /**
     * @returns {{base:object, players:object[], ball:object}} the frame in
     *   force at a tick, and where its players and ball are by then
     */
    at(tick) {
      const i = Math.max(0, frames.findLastIndex((f) => f.tick <= tick))
      const base = frames[i], next = frames[i + 1]
      const past = tick - base.tick
      if (past <= 0) return { base, players: base.players, ball: base.ball }
      if (next && next.tick > base.tick) {
        const t = Math.min(1, past / (next.tick - base.tick))
        return {
          base,
          players: base.players.map((p, slot) => mix(p, next.players[slot], moving, t)),
          ball: mix(base.ball, next.ball, flying, t),
        }
      }
      const seconds = still.includes(base.phase) ? 0 : Math.min(past, onward) / 60
      const carried = base.owner >= 0
      return {
        base,
        players: base.players.map((p) => run(p, seconds)),
        ball: carried ? run(base.ball, seconds) : base.ball,
      }
    },
  }
}
