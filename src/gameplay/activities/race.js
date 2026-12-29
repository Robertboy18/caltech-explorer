// A visitor's side of a race: a line to where they go next, drawn with the
// simulator's own directions, and the card that follows the race through.
import { courses, radius } from './courses.js'

const modes = { walk: 'on foot', bike: 'by bike', cart: 'by cart' }
const out = { start: 'missed the start', jumped: 'jumped', quit: 'quit', left: 'left' }

export function clockText(ms) {
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)} s`
  return `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`
}

/**
 * @param {object} c
 * @param {(message:object) => unknown} c.send
 * @param {object} c.navigation  directions: plan, start, stopFor
 * @param {() => 'walk'|'bike'|'drive'|'fly'|null} c.ready  how a line could start now
 * @param {() => {x:number, z:number}|null|undefined} c.where  this visitor
 * @param {() => number} c.roomNow  the room's clock
 */
export function raceClient({ send, navigation, ready, where, roomNow, now = () => performance.now() }) {
  let race = null,
    self,
    step,
    target,
    destination,
    planning,
    retryAt = 0,
    dismissed

  const entered = () => !!race?.entrants.includes(self)
  const finished = () => race.time[self] !== undefined || !!race.out[self]

  function drop() {
    planning?.abort()
    planning = undefined
    if (destination) navigation.stopFor(destination)
    destination = undefined
  }

  // The next place to make for, if this visitor is still racing.
  function next() {
    if (!entered() || race.ended || finished()) return
    const course = courses[race.course]
    const gate = race.gate[self]
    if (gate === undefined) return { key: 'start', at: course.start, name: 'Start line' }
    const name = gate === course.gates.length - 1 ? 'Finish' : `Gate ${gate + 1}`
    return { key: gate, at: course.gates[gate], name }
  }

  const onLine = ({ at }) => {
    const here = where()
    const within = radius[courses[race.course].mode].start
    return !!here && Math.hypot(here.x - at[0], here.z - at[1]) <= within
  }

  async function plan(kind) {
    const { at, name } = target
    const place = (destination = { name, short: name, x: at[0], z: at[1], passing: true })
    const request = (planning = new AbortController())
    let path
    try {
      path = await navigation.plan(place, kind === 'bike', request.signal)
    } catch {
      // Path data can fail to load. The retry below covers it.
    }
    if (request.signal.aborted) return
    planning = undefined
    if (path) {
      target = undefined
      navigation.start(path, true, { stay: true })
    } else retryAt = now() + 3000
  }

  const command = (action, extra) => send({ type: 'race', action, ...extra })

  return {
    /** @param {object|null|undefined} state  the room's race */
    sync(state, id) {
      self = id
      race = state && courses[state.course] ? state : null
      const goal = race ? next() : undefined
      const key = goal ? `${race.id}:${goal.key}` : undefined
      if (key === step) return
      drop()
      step = key
      retryAt = 0
      target = goal && !(goal.key === 'start' && onLine(goal)) ? goal : undefined
    },
    tick() {
      if (!target || planning || now() < retryAt) return
      const kind = ready()
      if (kind && kind !== 'fly') plan(kind)
    },
    clear() {
      drop()
      race = null
      step = target = undefined
    },
    dismiss() {
      dismissed = race?.id
    },
    view() {
      if (!race) return null
      const course = courses[race.course]
      const time = roomNow()
      const phase = race.ended ? 'done' : race.go === null ? 'open' : time < race.go ? 'countdown' : 'running'
      const results = race.entrants
        .map((id) => ({ id, time: race.time[id], out: race.out[id] }))
        .sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity))
      return {
        id: race.id,
        name: course.name,
        mode: course.mode,
        phase,
        host: race.host,
        hosting: race.host === self,
        in: entered(),
        entrants: race.entrants,
        gate: race.gate[self],
        total: course.gates.length,
        time: race.time[self],
        out: race.out[self],
        countdown: phase === 'countdown' ? Math.ceil((race.go - time) / 1000) : 0,
        elapsed: phase === 'running' ? time - race.go : 0,
        results,
        dismissed: dismissed === race.id,
      }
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
  if (view.phase === 'open') return [`${view.entrants.length} racing · get to the line`]
  if (view.phase === 'countdown') return [`Go in ${view.countdown}`]
  if (view.phase === 'running') {
    if (view.time !== undefined) return [`Finished in ${clockText(view.time)}`]
    if (view.out) return [`Out: ${out[view.out]}`]
    return [`Gate ${Math.min((view.gate ?? 0) + 1, view.total)} of ${view.total} · ${clockText(view.elapsed)}`]
  }
  return view.results.map((r, i) =>
    r.time === undefined
      ? `${name(r.id)} · ${out[r.out] ?? 'did not finish'}`
      : `${i + 1}. ${name(r.id)} · ${clockText(r.time)}`,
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
  const key = `race-${view.id}-${view.phase}-${view.host}-${view.in}-${view.hosting}-${view.time !== undefined || !!view.out}`
  if (!view.in) {
    if (view.phase !== 'open' || view.dismissed) return null
    return {
      key,
      title: `${name(view.host)} opened a race`,
      lines: [`${view.name} · ${modes[view.mode]}`, `${view.entrants.length} racing`],
      buttons: [button('Join', actions.join, { primary: true }), dismiss],
    }
  }
  if (view.phase === 'done' && view.dismissed) return null
  const buttons =
    view.phase === 'done'
      ? [dismiss]
      : view.phase === 'open'
        ? [
            ...(view.hosting ? [button('Start', actions.start, { primary: true })] : []),
            button('Leave', actions.leave),
          ]
        : view.time === undefined && !view.out
          ? [button('Quit', actions.leave)]
          : []
  return {
    key,
    title: view.phase === 'done' ? `${view.name} · results` : view.name,
    lines: lines(view, name),
    buttons,
  }
}
