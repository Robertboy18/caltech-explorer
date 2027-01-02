// A visitor's side of a race: a line to where they go next, drawn with the
// simulator's own directions, and the card that follows the race through.
import { courses, onStart } from './courses.js'
import { placeFor } from '../navigation/places.js'

const modes = { walk: 'on foot', bike: 'by bike', cart: 'by cart', hoops: 'at the gym' }
const out = {
  start: 'missed the start',
  jumped: 'disqualified',
  quit: 'quit',
  left: 'left',
  noshow: 'did not shoot',
}

export function clockText(ms) {
  // Round first, so that sixty seconds is shown as the next minute.
  const tenths = Math.round(ms / 100)
  if (tenths < 600) return `${(tenths / 10).toFixed(1)} s`
  return `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`
}

// The server still decides whether a shot may start.
export function hoopsReserved(view) {
  if (view?.mode !== 'hoops') return false
  return view.phase === 'countdown' || (view.phase === 'running' && !underWay(view))
}

/** A race this visitor is still in, with the clock going or about to. */
export const underWay = (view) =>
  !!view?.in && (view.phase === 'countdown' || view.phase === 'running') &&
  view.time === undefined && !view.out

/**
 * @param {object} c
 * @param {(message:object) => unknown} c.send
 * @param {object} c.navigation  directions: plan, flight, start, stopFor, destination, resume
 * @param {() => 'walk'|'bike'|'drive'|'fly'|null} c.ready  how a line could start now
 * @param {() => {x:number, z:number}|null|undefined} c.where  this visitor
 * @param {() => number} c.roomNow  the room's clock
 * @param {(replaced:boolean) => void} [c.over]  the race's lines are done with and no trip of the
 *   visitor's is restored; `replaced` if a line that draws itself, such as a tour's, made way
 */
export function raceClient({ send, navigation, ready, where, roomNow, over, now = () => performance.now() }) {
  let race = null,
    self,
    roomHost,
    // The trip the race's line replaced, to take up again afterwards.
    before,
    // Whether it drew a line at all, and whether it replaced one that draws
    // itself again, as a tour's does.
    drew = false,
    passing = false,
    step,
    // Where the visitor is to go next, and whether that line is still wanted.
    goal,
    target,
    // Its line came down because they reached the start.
    reached = false,
    destination,
    planning,
    retryAt = 0,
    dismissed

  const entered = () => !!race?.entrants.includes(self)
  const finished = () => race.time[self] !== undefined || !!race.out[self]

  // Nothing chosen since the race's own line went up.
  const ours = () => !navigation.destination || navigation.destination === destination

  function drop() {
    planning?.abort()
    planning = undefined
    if (destination) navigation.stopFor(destination)
    destination = undefined
  }

  // Only the visitor's own trip comes back. A tour or relay draws its own line
  // again, for wherever it has moved on to.
  function takeUpAgain(untouched) {
    if (untouched && before && !before.stale) navigation.resume(before)
    else if (untouched && drew) over?.(passing)
    before = undefined
    drew = passing = false
  }

  // The next place to make for, if this visitor is still racing.
  function next() {
    if (!entered() || race.ended || finished()) return
    const course = courses[race.course]
    if (course.mode === 'hoops') return { key: 'gym', name: 'Braun Gym' }
    const gate = race.gate[self]
    if (gate === undefined) return { key: 'start', at: course.start, name: 'Start line' }
    const name = gate === course.gates.length - 1 ? 'Finish' : `Gate ${gate + 1}`
    return { key: gate, at: course.gates[gate], name }
  }

  // Already where the line would lead, before there is anything to pass.
  const there = ({ key }) => {
    const here = where()
    if (key === 'gym') return !!here?.room?.startsWith('003')
    // Somebody flying over the line has not arrived on it.
    return (
      key === 'start' && !!here && !here.room && ready() !== 'fly' &&
      onStart(courses[race.course], here)
    )
  }

  async function plan(kind) {
    const { key, at, name } = target
    const spot = key === 'gym' ? placeFor('braun') : { name, short: name, x: at[0], z: at[1] }
    // A cart race is driven through; anywhere else the racer gets out.
    const atWheel = courses[race.course].mode === 'cart'
    const place = (destination = { ...spot, passing: true, race: true, ...(atWheel && { atWheel }) })
    const request = (planning = new AbortController())
    let path
    try {
      path = kind === 'fly'
        ? navigation.flight(place)
        : await navigation.plan(place, kind === 'bike', request.signal)
    } catch {
      // Path data can fail to load. The retry below covers it.
    }
    if (request.signal.aborted) return
    planning = undefined
    if (path) {
      target = undefined
      const current = navigation.destination
      if (current && !current.race) {
        if (current.passing) passing = true
        else before = current
      }
      drew = true
      navigation.start(path, true, { stay: true })
    } else retryAt = now() + 3000
  }

  const command = (action, extra) => send({ type: 'race', action, ...extra })

  function view() {
    if (!race) return null
    const course = courses[race.course]
    const time = roomNow()
    const phase = race.ended ? 'done' : race.go === null ? 'open' : time < race.go ? 'countdown' : 'running'
    // A shoot-out keeps baskets where a race keeps a time, and more is better.
    const rank = course.mode === 'hoops' ? (r) => -(r.time ?? -1) : (r) => r.time ?? Infinity
    const results = race.entrants
      .map((id) => ({ id, time: race.time[id], out: race.out[id] }))
      .sort((a, b) => rank(a) - rank(b))
    return {
      id: race.id,
      name: course.name,
      mode: course.mode,
      phase,
      host: race.host,
      hosting: race.host === self,
      canStart: race.host === self || roomHost === self,
      in: entered(),
      entrants: race.entrants,
      gate: race.gate[self],
      total: course.gates?.length,
      time: race.time[self],
      out: race.out[self],
      countdown: phase === 'countdown' ? Math.ceil((race.go - time) / 1000) : 0,
      elapsed: phase === 'running' ? time - race.go : 0,
      // Somewhere to go and no line to it, as after a jump from the map.
      lost:
        !!goal && !target && !planning && !there(goal) &&
        !(destination && navigation.destination === destination),
      // A shoot-out's station, while it stands free: how long it still waits,
      // and whether this visitor has yet to get to it.
      left: race.due === undefined ? undefined : Math.max(0, race.due - time),
      away: course.mode === 'hoops' && !where()?.room?.startsWith('003'),
      results,
      dismissed: dismissed === `${race.id}:${phase}`,
    }
  }

  return {
    /** @param {object|null|undefined} state  the room's race */
    sync(state, id, host) {
      self = id
      roomHost = host
      race = state && courses[state.course] ? state : null
      goal = race ? next() : undefined
      const key = goal ? `${race.id}:${goal.key}` : undefined
      if (key === step) return
      const untouched = ours()
      drop()
      step = key
      retryAt = 0
      reached = !!goal && there(goal)
      target = reached ? undefined : goal
      if (!goal) takeUpAgain(untouched)
    },
    tick() {
      // A trip they have set off on since replaces the one from before the race.
      const chosen = navigation.destination
      if (chosen && !chosen.race && !chosen.passing && chosen !== before) before = undefined
      // On the start line the way there has done its job, and would only say
      // to get out and walk.
      if (goal && there(goal)) {
        if (goal.key === 'start' && (target ?? destination)) {
          // A line the visitor had closed stays closed when they move off.
          if (target || navigation.destination === destination) reached = true
          drop()
          target = undefined
        }
      } else if (reached) {
        reached = false
        // Back to it, unless they have since chosen somewhere of their own.
        // A line that only draws itself, as a tour's does, is not their choice.
        const current = navigation.destination
        if (!current || (current.passing && !current.race)) target = goal
      }
      if (!target || planning || now() < retryAt) return
      const kind = ready()
      if (kind) plan(kind)
    },
    /** @param {boolean} [rejoining]  the link dropped and is being made again */
    clear(rejoining) {
      const untouched = ours()
      drop()
      takeUpAgain(untouched)
      race = null
      step = goal = target = undefined
      reached = false
      if (!rejoining) dismissed = undefined
    },
    // Put away what is on screen now; a later stage of the race shows again.
    dismiss() {
      const shown = view()
      if (shown) dismissed = `${shown.id}:${shown.phase}`
    },
    view,
    /** Draw the line to the next place again, after something took it down. */
    show() {
      target = goal
      reached = false
      retryAt = 0
    },
    /** The visitor has asked for another line, which is what should come back. */
    supersede() {
      if (!goal) return
      before = undefined
      passing = true
    },
    join() {
      dismissed = undefined
      return command('join')
    },
    leave: () => command('leave'),
    start: () => command('start'),
    cancel: () => command('cancel'),
    create: (course) => command('create', { course }),
  }
}

function lines(view, name) {
  const hoops = view.mode === 'hoops'
  const score = (value) => (hoops ? `${value} of 5` : clockText(value))
  if (view.phase === 'open')
    return [`${view.entrants.length} ${hoops ? 'shooting · head to the gym' : 'racing · get to the line'}`]
  if (view.phase === 'countdown') return [`Go in ${view.countdown}`]
  if (view.phase === 'running') {
    if (view.time !== undefined)
      return [hoops ? `${score(view.time)} · waiting for the rest` : `Finished in ${score(view.time)}`]
    if (view.out) return [`Out: ${out[view.out]}`]
    if (hoops && view.left === undefined) return ['Shoot five at Braun Gym']
    if (hoops) {
      const wait = `${Math.ceil(view.left / 1000)} s to start`
      return view.away ? [`Braun Gym · ${wait}`, 'Games › Quantum Hoops goes there'] : [`Shoot five · ${wait}`]
    }
    return [`Gate ${Math.min((view.gate ?? 0) + 1, view.total)} of ${view.total} · ${clockText(view.elapsed)}`]
  }
  // Equal results share a place.
  const beats = (a, b) => (hoops ? a > b : a < b)
  const place = (time) => 1 + view.results.filter((o) => o.time !== undefined && beats(o.time, time)).length
  return view.results.map((r) =>
    r.time === undefined
      ? `${name(r.id)} · ${out[r.out] ?? 'did not finish'}`
      : `${place(r.time)}. ${name(r.id)} · ${score(r.time)}`,
  )
}

/**
 * The card for the room's race, or null when this visitor has no use for one.
 * @param {ReturnType<ReturnType<typeof raceClient>['view']>} view
 * @param {(id:number) => string} name
 * @param {{join():void, leave():void, start():void, dismiss():void, show():void}} actions
 */
export function raceCard(view, name, actions) {
  if (!view) return null
  const button = (label, press, extra) => ({ label, press, ...extra })
  const dismiss = button('×', actions.dismiss, { name: 'Dismiss', small: true })
  const settled = view.time !== undefined || !!view.out
  const key = `race-${view.id}-${view.phase}-${view.host}-${view.in}-${view.canStart}-${settled}-${!!view.lost}`
  const route = view.lost ? [button('Show route', actions.show)] : []
  if (!view.in) {
    if (view.phase !== 'open' || view.dismissed) return null
    return {
      key,
      title: `${name(view.host)} opened a ${view.mode === 'hoops' ? 'shoot-out' : 'race'}`,
      lines: [
        `${view.name} · ${modes[view.mode]}`,
        `${view.entrants.length} ${view.mode === 'hoops' ? 'shooting' : 'racing'}`,
      ],
      buttons: [button('Join', actions.join, { primary: true }), dismiss],
    }
  }
  if (view.dismissed && (view.phase === 'done' || settled)) return null
  const buttons =
    view.phase === 'done'
      ? [dismiss]
      : view.phase === 'open'
        ? [
            ...(view.canStart ? [button('Start', actions.start, { primary: true })] : []),
            ...route,
            button('Leave', actions.leave),
          ]
        : settled
          ? [dismiss]
          : [...route, button('Quit', actions.leave)]
  return {
    key,
    title: view.phase === 'done' ? `${view.name} · results` : view.name,
    lines: lines(view, name),
    buttons,
  }
}
