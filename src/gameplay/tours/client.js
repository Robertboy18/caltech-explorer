// The visitor's side of a hosted tour. It points the way to the current stop
// with the simulator's own directions, and never over a trip the visitor chose.
import stops from './stops.json' with { type: 'json' }
import { placeFor } from '../navigation/places.js'

export const stopName = (key) => stops[key]?.name ?? 'Stop'

/** A stop as a place to route to. It is the tour's, so only passing. */
export function destinationFor(key) {
  const place = placeFor(key)
  return place && { ...place, passing: true, pointLabel: 'Tour stop' }
}

/**
 * @param {object} c
 * @param {(message:object) => unknown} c.send
 * @param {object} c.navigation  directions: plan, flight, start, stopFor, active, running
 * @param {() => 'walk'|'bike'|'fly'|null} c.ready  how a line could start now
 */
export function tourClient({ send, navigation, ready, now = () => performance.now() }) {
  let tour = null,
    self,
    step,
    destination,
    planning,
    wanted = false,
    asked = false,
    retryAt = 0,
    dismissed,
    // The trip that was running when a line was asked for that could not start.
    over,
    // The stop at which arriving took the line down.
    met

  const member = () => !!tour?.members.includes(self)
  const mine = () => !!destination && navigation.active?.place === destination
  const command = (action, extra) => send({ type: 'tour', action, ...extra })

  function drop() {
    planning?.abort()
    planning = undefined
    if (destination) navigation.stopFor(destination)
    destination = undefined
  }

  // A trip chosen by the visitor, which the line must leave alone.
  const busy = () => navigation.running && !mine() && !(over && navigation.destination === over)

  async function plan(kind) {
    wanted = false
    const had = navigation.destination
    const place = (destination = destinationFor(tour.stops[tour.index]))
    const request = (planning = new AbortController())
    let path
    try {
      path =
        kind === 'fly'
          ? navigation.flight(place)
          : await navigation.plan(place, kind === 'bike', request.signal)
    } catch {
      // Path data can fail to load. The retry below covers it.
    }
    if (request.signal.aborted) return
    planning = undefined
    // They may have set off somewhere of their own while we looked. A race's
    // or relay's line only stands in for a while, so ours is still wanted.
    const current = navigation.destination
    if (current && current !== had && !mine()) {
      if (current.passing) wanted = true
      return
    }
    if (!asked && busy()) return
    if (path && ready() === kind) {
      asked = false
      over = undefined
      navigation.start(path, true, { stay: true })
    } else {
      // Only the request itself may replace their trip, not a later retry.
      wanted = true
      asked = false
      retryAt = now() + 3000
    }
  }

  return {
    /** @param {object|null|undefined} next  the room's tour */
    sync(next, id) {
      self = id
      tour = next ?? null
      const key = member() ? `${tour.id}:${tour.index}` : undefined
      if (key !== step) {
        drop()
        step = key
        wanted = !!key
        asked = false
        over = undefined
        retryAt = 0
      }
      if (key && tour.here.includes(self)) {
        met = step
        drop()
        wanted = false
      }
    },
    tick() {
      if (!wanted || planning || !member() || now() < retryAt) return
      if (!asked && busy()) return
      const kind = ready()
      if (kind) plan(kind)
    },
    /** Show the line again, even over another trip. False if it cannot start yet. */
    show() {
      if (!member()) return false
      dismissed = undefined
      drop()
      wanted = true
      retryAt = 0
      asked = !!ready()
      over = asked ? undefined : navigation.destination
      return asked
    },
    /** @param {boolean} [rejoining]  the link dropped and is being made again */
    clear(rejoining) {
      drop()
      tour = null
      step = met = undefined
      wanted = asked = false
      if (!rejoining) dismissed = undefined
    },
    dismiss() {
      dismissed = tour?.id
    },
    /**
     * Draw the line to the current stop again, after a race has had the map.
     * @param {boolean} replaced  the race's line stood where ours had
     */
    again(replaced) {
      // A line the visitor closed themselves stays closed.
      if (!step || tour.here.includes(self) || !(replaced || met === step)) return
      wanted = true
      asked = false
      retryAt = 0
    },
    view() {
      if (!tour) return null
      return {
        id: tour.id,
        index: tour.index,
        total: tour.stops.length,
        stops: tour.stops.map(stopName),
        name: stopName(tour.stops[tour.index]),
        leader: tour.leader,
        leading: tour.leader === self,
        member: member(),
        paused: tour.paused,
        members: tour.members,
        here: tour.here,
        arrived: tour.here.includes(self),
        dismissed: dismissed === tour.id,
        following: mine(),
      }
    },
    join() {
      dismissed = undefined
      return command('join')
    },
    leave: () => command('leave'),
    next: () => command('next'),
    back: () => command('back'),
    pause: () => command('pause'),
    resume: () => command('resume'),
    end: () => command('end'),
    lead: (id) => command('lead', { id }),
    /** @param {string[]|'caltech'} route */
    create: (route) =>
      command('create', route === 'caltech' ? { preset: 'caltech' } : { stops: route }),
  }
}
