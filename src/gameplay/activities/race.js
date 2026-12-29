// A visitor's side of a race: a line to where they go next, drawn with the
// simulator's own directions, and the card that follows the race through.
import { courses, radius } from './courses.js'
import { placeFor } from '../navigation/places.js'

const modes = { walk: 'on foot', bike: 'by bike', cart: 'by cart', hoops: 'at the gym' }
const out = { start: 'missed the start', jumped: 'disqualified', quit: 'quit', left: 'left' }

export function clockText(ms) {
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)} s`
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`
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
 */
export function raceClient({ send, navigation, ready, where, roomNow, now = () => performance.now() }) {
  let race = null,
    self,
    roomHost,
    // The trip the race's line replaced, to take up again afterwards.
    before,
    step,
    target,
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

  function takeUpAgain(untouched) {
    if (before && untouched) navigation.resume(before)
    before = undefined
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
  const there = ({ key, at }) => {
    const here = where()
    if (key === 'gym') return !!here?.room?.startsWith('003')
    if (key !== 'start' || !here) return false
    return Math.hypot(here.x - at[0], here.z - at[1]) <= radius[courses[race.course].mode].start
  }

  async function plan(kind) {
    const { key, at, name } = target
    const spot = key === 'gym' ? placeFor('braun') : { name, short: name, x: at[0], z: at[1] }
    const place = (destination = { ...spot, passing: true, race: true })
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
      if (current && !current.race) before = current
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
      const goal = race ? next() : undefined
      const key = goal ? `${race.id}:${goal.key}` : undefined
      if (key === step) return
      const untouched = ours()
      drop()
      step = key
      retryAt = 0
      target = goal && !there(goal) ? goal : undefined
      if (!goal) takeUpAgain(untouched)
    },
    tick() {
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
      step = target = undefined
      if (!rejoining) dismissed = undefined
    },
    // Put away what is on screen now; a later stage of the race shows again.
    dismiss() {
      const shown = view()
      if (shown) dismissed = `${shown.id}:${shown.phase}`
    },
    view,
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
    if (hoops) return [`Shoot five at Braun Gym · ${clockText(view.elapsed)}`]
    return [`Gate ${Math.min((view.gate ?? 0) + 1, view.total)} of ${view.total} · ${clockText(view.elapsed)}`]
  }
  return view.results.map((r, i) =>
    r.time === undefined
      ? `${name(r.id)} · ${out[r.out] ?? 'did not finish'}`
      : `${i + 1}. ${name(r.id)} · ${score(r.time)}`,
  )
}

/**
 * The card for the room's race, or null when this visitor has no use for one.
 * @param {ReturnType<ReturnType<typeof raceClient>['view']>} view
 * @param {(id:number) => string} name
 * @param {{join():void, leave():void, start():void, dismiss():void}} actions
 */
export function raceCard(view, name, actions) {
  if (!view) return null
  const button = (label, press, extra) => ({ label, press, ...extra })
  const dismiss = button('×', actions.dismiss, { name: 'Dismiss', small: true })
  const settled = view.time !== undefined || !!view.out
  const key = `race-${view.id}-${view.phase}-${view.host}-${view.in}-${view.canStart}-${settled}`
  if (!view.in) {
    if (view.phase !== 'open' || view.dismissed) return null
    return {
      key,
      title: `${name(view.host)} opened a ${view.mode === 'hoops' ? 'shoot-out' : 'race'}`,
      lines: [`${view.name} · ${modes[view.mode]}`, `${view.entrants.length} racing`],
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
            button('Leave', actions.leave),
          ]
        : settled
          ? [dismiss]
          : [button('Quit', actions.leave)]
  return {
    key,
    title: view.phase === 'done' ? `${view.name} · results` : view.name,
    lines: lines(view, name),
    buttons,
  }
}
