// A practice round against computer players. There is no screen or scene here:
// the caller steps it with the visitor's feet and draws `bots`.
import {
  bearingTo, gait, inTagReach, quarterName, scoreRound, times,
} from '../../rules/hide.js'
import { nicknames } from '../../together/protocol.js'
import { pathfinder } from './path.js'
import { alongWay, traceWay } from './trail.js'
import { foundText, hintText, missText, statusLine } from './hud.js'

const you = 1
// What the computer seeker can see, and how long it takes to believe it.
const sightReach = 20,
  sightHalf = (50 * Math.PI) / 180,
  reaction = 0.7
// Near enough to walk into someone, and how close it comes to a body.
const bump = 0.9,
  berth = 0.7
// A look all the way round where it stops.
const lookFor = 1.8,
  turnRate = 8
// The longest stride checked in one piece.
const stride = 0.2
// Closer in height than half a floor, there is no floor between two people.
const halfFloor = 1.4
const noteFor = 4000,
  whistleFor = 5000
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

export function canSee(seeker, player, sees, areaId) {
  if (apart(seeker, player) > sightReach) return false
  if (Math.abs(wrap(bearingTo(seeker, player) - seeker.yaw)) > sightHalf) return false
  return sees(areaId, seeker, player)
}

/**
 * @param {object} c
 * @param {{id:string,x:number,z:number,r:number}} c.area
 * @param {'seeker'|'hider'} c.role  the visitor's part
 * @param {(x:number,z:number)=>boolean} c.blocked
 * @param {(x:number,z:number)=>number} c.ground
 * @param {Function} c.sees  from sightOf()
 * @param {{x:number,z:number}[]} [c.spots]
 * @param {number[]} c.base  [x, z, yaw] where the seeker starts
 * @param {number[]} c.gather  [x, z, yaw] where the hiders start
 */
export function practice({
  area, role, blocked, ground, sees, spots = [], base, gather, random = Math.random,
}) {
  const ways = pathfinder({ area, blocked, ground })
  const seeking = role === 'seeker'
  const home = ways.nearest(base[0], base[1]) ?? { x: base[0], z: base[1] }
  const meet = ways.nearest(gather[0], gather[1]) ?? home
  const start = seeking ? { ...home, yaw: base[2] } : { ...meet, yaw: gather[2] }

  const shuffled = (list) =>
    list
      .map((item) => [random(), item])
      .sort((a, b) => a[0] - b[0])
      .map(([, item]) => item)
  // Somewhere to stand, well apart, and if asked somewhere one can walk to.
  function wander(taken, from) {
    for (let tries = 0; tries < 200; tries++) {
      const r = (area.r - 2) * Math.sqrt(random()),
        angle = random() * 2 * Math.PI
      const q = { x: area.x + r * Math.cos(angle), z: area.z + r * Math.sin(angle) }
      if (!ways.free(q.x, q.z) || apart(q, home) < 15) continue
      if (taken.some((o) => apart(o, q) < 8) || (from && !ways.path(from, q))) continue
      return q
    }
  }
  function fill(list, count, from) {
    const out = list.slice(0, count)
    while (out.length < count) {
      const q = wander(out, from)
      if (!q) break
      out.push(q)
    }
    return out
  }

  // A hider takes its spot exactly: nudged clear of the wall or hedge a walker
  // keeps off, it could be left in plain view.
  const places = seeking ? fill(shuffled(spots), 3 + Math.floor(random() * 3), home) : [home]
  const bots = places.map((at, i) => ({
    id: i + 2,
    name: nicknames[i],
    x: at.x,
    y: ground(at.x, at.z),
    z: at.z,
    yaw: seeking ? (at.yaw ?? wrap(random() * 2 * Math.PI)) : base[2],
    crouch: seeking,
    travel: 0,
  }))
  // Where the computer seeker goes to look: beside each spot, and about.
  const rounds = seeking
    ? []
    : shuffled(spots)
        .map((s) => ways.nearest(s.x, s.z, 3))
        .filter(Boolean)
        .concat(fill([], 24))

  const found = {}
  let elapsed = 0,
    since = 0,
    phase = 'hiding',
    note = null,
    whistle = null,
    hint = null,
    result = null,
    missed = -Infinity,
    calls = 0,
    hinted = false,
    nextWhistle = times.whistleFrom
  // The computer seeker's own memory.
  let plan = [],
    search = null,
    // Where `search` is headed, and where a chase last found no way to.
    sought = null,
    noWay = null,
    goal = null,
    look = lookFor,
    noticed = 0,
    chasing = false,
    last = null,
    heard = null
  const visited = new Set()
  // The visitor's way up off the ground, that way as the seeker last saw it,
  // and how far the seeker has gone along it.
  let way = [],
    lead = [],
    climbed = []

  const name = (id) => (id === you ? 'You' : bots.find((b) => b.id === id)?.name)
  const say = (text) => (note = { text, until: elapsed + noteFor })

  function finish() {
    phase = 'reveal'
    since = elapsed
    for (const bot of bots) bot.crouch = false
    const players = [you, ...bots.map((b) => b.id)]
    const first = seeking ? [you] : [bots[0].id]
    const points = scoreRound({ players, first, found, seekFrom: times.hiding, end: elapsed })
    result = players
      .map((id) => ({
        name: name(id),
        seeker: first.includes(id),
        found: !!found[id],
        points: points[id],
        you: id === you,
      }))
      .sort((a, b) => b.points - a.points)
  }

  function catchOne(id, by) {
    found[id] = { by, at: elapsed }
    say(foundText(id, by, you, name))
    const hiders = seeking ? bots.map((b) => b.id) : [you]
    if (hiders.every((h) => found[h])) finish()
  }

  // The hints everyone gets. The computer seeker hears them too.
  function hints(player) {
    const passed = elapsed - since
    const left = bots.filter((b) => !found[b.id])
    const someone = () => (seeking ? left[Math.floor(random() * left.length)] : player)
    if (!hinted && passed >= times.quarterHint) {
      hinted = true
      const target = someone()
      hint = quarterName(area, target.x, target.z)
      if (seeking) say(hintText(hint))
    }
    if (passed < nextWhistle) return
    nextWhistle += times.whistleEvery
    const target = someone(),
      from = seeking ? player : bots[0]
    const bearing = bearingTo(from, target),
      near = apart(from, target) < sightReach
    if (seeking) whistle = { key: ++calls, bearing, near, until: elapsed + whistleFor }
    else {
      heard = { x: from.x, z: from.z, bearing, near }
      if (!chasing) drop()
    }
  }

  function turn(bot, to, seconds) {
    const most = turnRate * seconds
    bot.yaw = wrap(bot.yaw + Math.max(-most, Math.min(most, wrap(to - bot.yaw))))
  }

  function drop() {
    plan = []
    search = null
  }
  // Head for a point, finding a way round over the next few frames if need be.
  function go(bot, to) {
    if (ways.clear(bot, to)) {
      plan = [to]
      search = null
    } else if (!search) {
      search = ways.seek(bot, to)
      sought = to
    }
  }
  function think() {
    const step = search?.next()
    if (!step?.done) return
    search = null
    plan = step.value ?? []
    if (!step.value) noWay = sought
  }

  // Not through a person, though someone a floor away is not in the way.
  function crowds(bot, to, player) {
    const gap = apart(to, player)
    return Math.abs(player.y - bot.y) < 1 && gap < berth && gap < apart(bot, player)
  }

  // Off the ground there is only the way up and the way back down.
  function climb(bot, seconds, player, visible) {
    const { x, z } = bot
    climbed = alongWay(bot, climbed, lead, gait.run * seconds, (to) => crowds(bot, to, player))
    const moved = apart(bot, { x, z }) > 1e-6
    if (moved && !visible) turn(bot, bearingTo({ x, z }, bot), seconds)
    if (!lead.length && climbed.length === 1) climbed = []
    // As far as it can go, and nobody in sight: back down.
    else if (!moved && !visible) lead = []
  }

  function walk(bot, speed, seconds, player) {
    if (plan.length) turn(bot, bearingTo(bot, plan[0]), seconds)
    let left = speed * seconds
    while (left > 1e-6 && plan.length) {
      const next = plan[0],
        d = apart(bot, next)
      if (d < 0.05) {
        plan.shift()
        continue
      }
      const step = Math.min(left, d, stride)
      const to = { x: bot.x + ((next.x - bot.x) * step) / d, z: bot.z + ((next.z - bot.z) * step) / d }
      // Not through a wall, and not through a person.
      if (crowds(bot, to, player) || !ways.clear(bot, to)) {
        plan = []
        break
      }
      Object.assign(bot, to)
      bot.travel += step
      left -= step
    }
    bot.y = ground(bot.x, bot.z)
  }

  // The next place to look: unvisited, close by, and where the hints point.
  function choose(bot) {
    let pool = rounds.map((at, i) => ({ ...at, i })).filter((w) => !visited.has(w.i))
    if (!pool.length) {
      visited.clear()
      pool = rounds.map((at, i) => ({ ...at, i }))
    }
    const narrow = (keep) => {
      const fewer = pool.filter(keep)
      if (fewer.length) pool = fewer
    }
    if (hint) narrow((w) => quarterName(area, w.x, w.z) === hint)
    if (heard) {
      narrow((w) => Math.abs(wrap(bearingTo(heard, w) - heard.bearing)) < 0.6)
      if (heard.near) narrow((w) => apart(heard, w) < sightReach)
    }
    const [next] = pool
      .map((w) => [apart(bot, w) + random() * 20, w])
      .sort((a, b) => a[0] - b[0])
      .map(([, w]) => w)
    if (!next) return
    visited.add(next.i)
    go(bot, next)
  }

  function hunt(seconds, player) {
    const bot = bots[0]
    const visible =
      canSee(bot, player, sees, area.id) ||
      (apart(bot, player) < bump && sees(area.id, bot, player))
    if (visible) {
      noticed += seconds
      last = { x: player.x, z: player.z }
    } else noticed = Math.max(0, noticed - seconds)
    if (!chasing && noticed >= reaction - 1e-9) {
      chasing = true
      noWay = null
      drop()
    }
    think()
    if (chasing && visible) {
      lead = way.length > 1 ? way : []
      turn(bot, bearingTo(bot, player), seconds)
      // Up a stair, it has to get to their floor: the reach of a tag goes further.
      const level = way.length < 2 || Math.abs(player.y - bot.y) < halfFloor
      if (level && inTagReach(bot, player)) return catchOne(you, bot.id)
    }
    if (climbed.length) return climb(bot, seconds, player, visible)
    if (chasing) {
      // Up a stair, the chase makes for the foot of the way they took.
      const up = lead.length > 1
      const foot = up && ways.nearest(lead[0].x, lead[0].z, 3)
      if (foot && apart(bot, foot) < 0.5) {
        drop()
        return climb(bot, seconds, player, visible)
      }
      const mark = up ? lead[0] : last
      if (visible) {
        if ((!plan.length && !search) || apart(goal ?? bot, mark) > 1) {
          goal = mark
          const near = ways.nearest(mark.x, mark.z, 3)
          // Searching the same yard again would only fail again.
          if (near && !(noWay && apart(noWay, near) <= 1)) go(bot, near)
        }
      } else if (!plan.length && !search) {
        chasing = false
        noticed = 0
        goal = null
        lead = []
        look = lookFor
        return
      }
      return walk(bot, gait.run, seconds, player)
    }
    if (look > 0) {
      look -= seconds
      bot.yaw = wrap(bot.yaw + ((2 * Math.PI) / lookFor) * seconds)
      return
    }
    if (!plan.length) {
      // Glance about while the way is worked out.
      if (search) bot.yaw = wrap(bot.yaw + seconds)
      else choose(bot)
      return
    }
    walk(bot, gait.walk, seconds, player)
    if (!plan.length) look = lookFor
  }

  return {
    start,
    bots,
    found,
    get over() {
      return phase === 'done'
    },
    /** @param {{x:number,y:number,z:number,yaw:number,crouch?:boolean}} player  feet */
    step(seconds, player) {
      if (phase === 'done') return
      elapsed += Math.round(seconds * 1000)
      for (const bot of bots) bot.travel = 0
      if (!seeking) way = traceWay(way, player, ground)
      if (phase === 'hiding') {
        if (elapsed - since >= times.hiding) {
          phase = 'seeking'
          since += times.hiding
        }
      } else if (phase === 'seeking') {
        hints(player)
        if (!seeking) hunt(seconds, player)
        if (phase === 'seeking' && elapsed - since >= times.seeking) finish()
      } else if (elapsed - since >= times.reveal) phase = 'done'
    },
    /** The visitor, seeking, tags whoever is in reach and in sight. */
    tag(player) {
      if (phase !== 'seeking' || !seeking || elapsed - missed < times.missWait) return
      const bot = bots.find(
        (b) => !found[b.id] && inTagReach(player, b) && sees(area.id, player, b),
      )
      if (!bot) {
        missed = elapsed
        return say(missText)
      }
      bot.crouch = false
      catchOne(bot.id, you)
    },
    /** @param {number} yaw  the way the camera faces */
    round(yaw) {
      if (phase === 'done') return null
      const part = seeking ? 'seeker' : found[you] ? 'watching' : 'hider'
      const hiders = seeking ? bots.map((b) => b.id) : [you]
      return {
        key: 'practice-' + area.id + '-' + role,
        phase,
        role: part,
        area,
        left: Math.max(0, times[phase] - (elapsed - since)),
        hiders: hiders.filter((id) => !found[id]).length,
        total: hiders.length,
        note: statusLine({ phase, role: part, hint: seeking ? hint : null }),
        solo: true,
        result,
        message: note && note.until > elapsed ? { text: note.text } : null,
        whistle:
          whistle && whistle.until > elapsed
            ? { key: whistle.key, near: whistle.near, turn: wrap(whistle.bearing - yaw) }
            : null,
      }
    },
  }
}
