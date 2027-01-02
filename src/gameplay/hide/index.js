// One round at a time, from a private room or from solo practice. The main
// loop, the map and the name tags ask here rather than either source.
//
// A source has round(), tag() and optionally tick(now, dt). round() returns null
// or { phase: 'lobby'|'hiding'|'seeking'|'reveal',
//      role: 'seeker'|'hider'|'watching'|null, area, left (ms), hiders (still
//      hidden), total, note, solo,
//      result: null | [{ name, seeker, found, points, you, out? }] }
import { gait, keepInArea } from '../../rules/hide.js'

let source = null
let screen = null

const playing = (round) =>
  !!round?.role && (round.phase === 'hiding' || round.phase === 'seeking')

export const hide = {
  use(next) {
    source = next
  },
  release(owner) {
    if (source === owner) source = null
  },
  /** @param {{ draw: (round: object | null) => void }} view */
  attach(view) {
    screen = view
  },
  round: () => source?.round() ?? null,
  /** In a round from the start of hiding to the end of the reveal. */
  active() {
    const round = this.round()
    return !!round?.role && round.phase !== 'lobby'
  },
  /** Movement, travel and markers are limited. */
  restricted() {
    return playing(this.round())
  },
  blind() {
    const round = this.round()
    return round?.phase === 'hiding' && round.role === 'seeker'
  },
  role() {
    return this.round()?.role ?? null
  },
  /** Walking speed in metres a second, or undefined to leave it alone. */
  speed(fast) {
    const round = this.round()
    if (!playing(round)) return
    if (this.blind()) return 0
    return fast && round.role === 'seeker' ? gait.run : gait.walk
  },
  /** Keeps a visitor inside the play area. Changes `p` and says whether it did. */
  constrain(p) {
    const round = this.round()
    if (!playing(round)) return false
    const [x, z] = keepInArea(round.area, p.x, p.z)
    if (x === p.x && z === p.z) return false
    p.x = x
    p.z = z
    return true
  },
  /** The context button during a round: tag, or nothing at all. */
  offer() {
    const round = this.round()
    if (!playing(round)) return null
    if (round.phase === 'seeking' && round.role === 'seeker') return ['Tag', () => source.tag()]
    return ['', () => {}]
  },
  tick(now, dt) {
    source?.tick?.(now, dt)
    screen?.draw(this.round())
  },
}
