import { $, icon, dialog } from '../app/ui'
import { routeApproaches, arrivalRadius, privateTerrace, walkArrivalRadius } from './approaches.js'
import { estimate } from './finder.js'
import { indoorTarget, roomPath } from './indoors.js'
import { journey, progress, lookAhead, heading, distance, angle, frameBudget } from './journey.js'
import { roadGraph, cartFits } from '../gameplay/navigation/drive.js'
import { driveToEntrance } from './cartAccess.js'
import { destinationMemory } from '../gameplay/navigation/places.js'
import { flightMarkers, flightPath } from './flight.js'
import { ribbon } from './line.js'
import './directions.css'

const xy = ({ x, z }) => [x, z]
const walkRadius = goal => goal.walkRadius ?? walkArrivalRadius
// A walk outdoors is done a few steps short of its end.
const closeBy = 3
// How long they are there before the line goes. Longer where they are also told
// which way to look.
const linger = goal => (goal.face === undefined ? 2000 : 5000)
// Past this, a door they walked to is no longer the one to offer.
const leftBehind = 7
function floorPlan(room) {
  const canvas = document.createElement('canvas')
  canvas.width = 250
  canvas.height = 325
  const c = canvas.getContext('2d')
  c.fillStyle = '#faf4e6'
  for (let a = 0; a < 250; a++)
    for (let b = 0; b < 325; b++) {
      if (!room.blocked(a * 0.2 - 25, b * 0.2 - 30)) c.fillRect(a, b, 1, 1)
    }
  return canvas
}

function insidePath(location, place, player, now) {
  const { code, current, here } = location
  const coffee = current.cafe?.service(now)
  const pickup = !!coffee && !coffee.collected
  const goal = indoorTarget(code, pickup, current.level)
  if (!goal) return
  const path = roomPath(current, xy(here), goal)
  if (!path) return
  let plan
  return {
    ...path,
    place,
    pickup,
    room: current,
    marker: { ...here, yaw: player.yaw },
    get floorPlan() {
      return (plan ??= floorPlan(current))
    },
  }
}

export function directions({
  p,
  cam,
  scene,
  paths,
  rooms,
  world,
  origin,
  depart,
  onViewpoint,
  invalidate,
  openMap,
  inCart,
  memory = destinationMemory(),
}) {
  let request, network, cleanup, path, strip, remainder, pending
  let visible = true,
    next = 0,
    arrived,
    // The door a finished walk led to.
    reached,
    failed,
    busy = false,
    // The line a photo is hiding.
    framed,
    // The mapped ways as a network, made the first time someone drives.
    roads
  const aerial = flightMarkers(cam, world.ground)
  // The place they were headed before a reload, taken up on the first frame.
  let restore = memory.recall()
  function flight(place) {
    if (inCart()) return
    const { x, z, yaw } = { ...p, ...rooms.location()?.origin }
    return flightPath(place, { x, z, yaw })
  }
  const hud = document.createElement('div')
  hud.id = 'directions'
  hud.hidden = true
  hud.className = 'glass'
  hud.innerHTML = `<button id="routeReadout" title="Route on map"><i>${icon('arrow')}</i><span><b></b><em></em></span></button><button id="walkLast">Dismount</button><button aria-label="End route">${icon('close')}</button>`
  $('#hud').append(hud)
  const readout = hud.firstElementChild
  const arrow = hud.querySelector('i'),
    title = hud.querySelector('b'),
    summary = hud.querySelector('em')
  const walk = $('#walkLast')
  hud.lastElementChild.onclick = stop
  readout.onclick = openMap
  walk.onclick = () => depart(false)
  function change(stripPath) {
    request?.abort()
    request = undefined
    busy = false
    aerial.hide()
    strip?.dispose()
    strip = undefined
    const leaving = path?.place
    path = stripPath
    pending = undefined
    // A race line coming down says nothing about where the visitor was headed.
    if (path || !leaving?.race) memory.keep(path?.place)
    remainder = undefined
    arrived = undefined
    next = 0
    failed = false
    reached = undefined
    walk.hidden = true
    hud.hidden = !path
    if (path?.line && !path.flight && visible) {
      const room = path.room
      const level = room
        ? (x, z) =>
            room.eyeHeight ? room.eyeHeight(x, z) - (room.lookout === 'cahill' ? 1.68 : 1.66) : 0
        : world.ground
      strip = ribbon(room?.scene ?? scene, path.line, level, !!room)
    }
    if (path) title.textContent = path.indoor ? path.goal.name : path.place.short || path.place.name
    invalidate()
  }
  function stop() {
    if (!path && !busy) return
    change(null)
  }
  // Ends the trip once they have been close for a moment, keeping which door it
  // was. A tour's or race's line is the room's to take down.
  function arrive(now, close) {
    if (!close || path.place.passing) return void (arrived = undefined)
    arrived ??= now
    if (now - arrived < linger(path.goal)) return
    const { place, goal } = path
    stop()
    if (goal.entry) reached = { place, goal }
    return true
  }
  async function routing() {
    clearTimeout(cleanup)
    network ??= import('./engine.js').then(({ engine }) => engine(paths))
    const current = network
    try {
      const ready = await current
      if (current === network) {
        cleanup = setTimeout(() => {
          if (current !== network) return
          ready.stop()
          network = undefined
        }, 90000)
      }
      return ready
    } catch (e) {
      if (current === network) network = undefined
      throw e
    }
  }
  function unavailable(place, bike, fly) {
    if (privateTerrace(place))
      return 'Public paths stop outside Bechtel. This private terrace is a separate view.'
    if (inCart())
      return fly ? 'Park the cart to fly.' : 'No drive from here. Park the cart to walk there.'
    if (bike && place.code && rooms.location()?.code === place.code)
      return 'Indoor routes are on foot. Choose Walk.'
    if (bike) return 'No rideable path from here. Walk a few metres into the open and try again.'
    return 'No clear route from this spot. Step onto a nearby path and try again.'
  }
  async function planDrive(place, signal) {
    const goals = routeApproaches(place)
    if (!goals.length) return null
    roads ??= roadGraph(paths)
    // The cart's own collision rule where given. Failing that the rider's,
    // which on its own keeps 10 cm less from buildings than a cart does, so the
    // probes reach that much further out. In a room the rider keeps far more
    // than the cart, and a margin would only close drives the cart can make.
    const solid = world.cartBlocked ?? ((x, z) => world.bikeBlocked(x, z, false))
    const wide = !!world.cartBlocked || document.body.classList.contains('room-joined')
    const fits = cartFits(solid, wide ? 0 : 0.1, world.cartRolls)
    const found = await driveToEntrance(roads, [p.x, p.z], place, goals, fits, frameBudget(signal))
    if (found) return { ...found, place, drive: true, marker: { x: p.x, z: p.z, yaw: p.yaw } }
    return null
  }
  async function plan(place, bike, signal) {
    // At the wheel, every trip is a drive.
    if (inCart()) return planDrive(place, signal)
    const room = rooms.location()
    if (room && room.code === place.code && indoorTarget(room.code)) {
      return bike ? null : insidePath(room, place, p, performance.now())
    }
    const goals = routeApproaches(place)
    if (!goals.length) return null
    const marker = origin(bike)
    if (!marker) return null
    const graph = await routing()
    signal.throwIfAborted()
    const result = await journey(
      graph,
      marker.mounted ? { ...world, yaw: marker.yaw } : world,
      xy(marker),
      goals,
      bike,
      signal,
    )
    if (result) return { ...result, place, marker }
  }
  function currentTrip() {
    if (!path || failed || busy) return null
    const here = rooms.location()?.here ?? p
    if (path.paused) return path
    if (path.flight)
      return {
        ...flightPath(path.place, { x: p.x, z: p.z, yaw: p.yaw }, path.goal),
        original: path,
      }
    const { rest, metres } = progress(path.line, xy(here))
    // Avoid constructing a room schematic when only the HUD is visible.
    return {
      drive: path.drive,
      walk: path.walk,
      place: path.place,
      goal: path.goal,
      marker: { x: here.x, z: here.z, yaw: p.yaw },
      line: rest,
      metres,
      bike: path.bike,
      indoor: path.indoor,
      finish: path.finish,
      get floorPlan() {
        return this.original.floorPlan
      },
      original: path,
    }
  }
  // `stay`: already travelling this way, so don't move or turn them.
  function start(route, line, { stay = false } = {}) {
    if (route.original) {
      if (route.original !== path) return
      route = path
    }
    visible = line
    if (route !== path && !route.indoor && !route.drive && !stay) {
      if (!depart(route.bike, route.flight)) return stop()
    }
    change(route)
  }
  function reroute(bike, now) {
    // A map opened during the search still needs a trip it can cancel.
    pending = { place: path.place, bike, search: replaceRoute(bike, now) }
  }
  async function replaceRoute(bike, now) {
    request?.abort()
    const ticket = (request = new AbortController())
    busy = true
    next = now + 1200
    if (strip) strip.mesh.visible = false
    remainder = null
    arrow.hidden = walk.hidden = true
    summary.textContent = 'Finding a new path…'
    invalidate()
    try {
      const route = await plan(path.place, bike, ticket.signal)
      if (ticket.signal.aborted) return
      if (route) {
        change(route)
        return
      }
    } catch {
      if (ticket.signal.aborted) return
    } finally {
      if (ticket === request) busy = false
    }
    failed = true
    summary.textContent = 'Move to a clear path'
    next = performance.now() + 3200
  }
  // A teammate jump may arrive on a different floor or at another
  // building. Never route indoor coordinates through the campus network.
  function relocate() {
    if (!path) return
    change({ place: path.place, paused: true })
    arrow.hidden = true
    summary.textContent = 'Step outside to continue'
  }
  async function drive(place) {
    const ticket = (request = new AbortController())
    busy = true
    summary.textContent = 'Finding a drive…'
    let found
    try {
      found = await planDrive(place, ticket.signal)
    } catch {
      // Nothing to drive; the walk waits.
    }
    if (ticket.signal.aborted) return
    busy = false
    // How soon to look again outlives the change of line.
    const wait = next
    if (found && inCart()) change(found)
    // A cart racer cannot get out, so their line stays to show the way back.
    else if (!(place.atWheel && path.drive && inCart())) {
      // The old line no longer leads anywhere from here.
      if (path.drive) change({ place, paused: true, cart: true, from: xy(p) })
      arrow.hidden = true
      summary.textContent = place.atWheel ? 'Drive back to a road' : 'Park to walk there'
    }
    next = wait
  }
  // A cart ride keeps the place and drives there if it can. Parking plans a
  // walk again from wherever the cart was left.
  function ride(now) {
    // Only the driver is given a drive. A passenger's own place waits for them.
    if (document.body.classList.contains('cart-passenger')) {
      if (path.riding) return
      change({ place: path.place, paused: true, cart: true, riding: true })
      arrow.hidden = true
      summary.textContent = 'Riding along'
      return
    }
    if (!path.drive) {
      const here = xy(p)
      // A walk still being planned is dropped by the change below. After a
      // failed drive search, look again once the cart is somewhere else.
      if (path.cart && (busy || now < next || distance(here, path.from) < 8)) return
      const place = path.place
      change({ place, paused: true, cart: true, from: here })
      arrow.hidden = true
      summary.textContent = 'Park to walk there'
      next = now + 2500
      drive(place)
      return
    }
    if (dialog.open) return
    const point = xy(p)
    const { gap, rest, metres } = progress(path.line, point)
    // Well off the line: look for another way from here.
    if (gap > 9 && now >= next && !busy) {
      next = now + 2500
      return void drive(path.place)
    }
    remainder = { line: rest }
    strip?.trim(metres)
    // A cart racer stays at the wheel: the gate counts from the cart.
    const there = !path.place.atWheel && distance(point, path.line.at(-1)) < 6
    arrow.hidden = there
    arrow.style.transform =
      'rotate(' + (heading(point, lookAhead(rest, point, true)) - p.yaw - Math.PI / 2) + 'rad)'
    const message = there
      ? 'Park here and walk ' + Math.ceil(path.walk) + ' m'
      : 'Drive · ' + Math.ceil(metres + path.walk) + ' m'
    if (summary.textContent !== message) summary.textContent = message
    // Beside it, at the end of the road or having driven right up.
    const beside = (there && path.walk <= 12) || distance(point, path.goal.position) < 8
    arrive(now, beside && !path.place.atWheel)
  }
  // A photo only hides the line. Anything else hiding directions ends the trip.
  function frame() {
    if (!strip?.mesh.visible) return
    strip.mesh.visible = false
    framed = strip
  }
  // A paused trip: the next frames find the way from wherever they now stand.
  function resume(place) {
    change({ place, paused: true })
    arrow.hidden = true
    summary.textContent = rooms.location() ? 'Step outside to continue' : ''
  }
  function tick(now, mode, hide) {
    if (restore) {
      if (!path) resume(restore)
      restore = undefined
    }
    if (!path) return
    if (hide && document.body.classList.contains('photo')) return frame()
    if (framed) {
      if (framed === strip && !busy) strip.mesh.visible = true
      framed = undefined
    }
    if (inCart()) return ride(now)
    if (hide) return stop()
    // Out of the cart: the rest is on foot, and another ride looks afresh.
    if (path.drive || path.cart) change({ place: path.place, paused: true })
    if (dialog.open) return
    const local = rooms.location()
    if (!local && mode === 1) {
      if (!path.flight || busy || failed) {
        const route = flightPath(path.place, p, path.indoor ? undefined : path.goal)
        if (!route) return stop()
        change(route)
      }
      const from = xy(p)
      const { turn, metres, overhead } = aerial.show(path.goal, from)
      if (arrive(now, overhead)) return
      remainder = { line: [from, path.goal.position], flight: true }
      arrow.hidden = overhead
      arrow.style.transform = 'rotate(' + (turn - Math.PI / 2) + 'rad)'
      const message = overhead ? 'Over destination' : Math.ceil(metres) + ' m direct'
      if (summary.textContent !== message) summary.textContent = message
      return
    }
    const bike = !local && mode === 2
    if (busy && pending?.bike === bike && (!local || local.current === path.room)) return
    if (local) {
      if (local.code !== path.place.code) {
        if (!path.paused) relocate()
        return
      }
      const ticket = local.current.cafe?.service(now)
      if (path.pickup && ticket?.collected) return stop()
      if (path.room !== local.current || path.pickup !== !!(ticket && !ticket.collected)) {
        if (path.paused && now < next) return
        const inside = insidePath(local, path.place, p, now)
        if (!inside) {
          if (path.paused) {
            next = now + 1500
            return
          }
          return stop()
        }
        change(inside)
      }
    } else if (path.indoor) return stop()
    if (failed && pending?.bike === bike && now < next) return
    if (path.flight || path.paused) {
      aerial.hide()
      return void reroute(bike, now)
    }
    if (busy || bike !== path.bike) {
      // Replan an early dismount outside the stair mouth so that the
      // new line reaches the foot from the rider's actual position.
      const join = path.goal.walkIns ? 0.12 : 3
      if (!bike && path.finish && distance(xy(p), path.line.at(-1)) < join) {
        change({ ...path, line: path.finish, finish: null, bike: false })
      } else return void reroute(bike, now)
    }
    const point = xy(local?.here ?? p)
    const { gap, rest, metres } = progress(path.line, point)
    const off = gap > (path.indoor ? 1.25 : bike ? 6 : 4.2)
    if (now >= next && (off || failed)) return void reroute(bike, now)
    if (failed) return
    const end = distance(point, path.line.at(-1))
    // Not in a room, which is too small for it, nor short of a last leg.
    const close = !path.goal.walkIns && !bike && !path.indoor && !path.finish && end < closeBy && metres < closeBy + 1 && gap < 2
    const near = close || end < arrivalRadius(path)
    // A viewpoint can be nearer a different landmark than its own
    // entrance. Only the chosen walk takes priority over that landmark.
    const viewpoint = !local && !bike && !path.goal.entry && !path.finish && !path.place.passing
    if (viewpoint && near && arrived === undefined) onViewpoint?.(path.place)
    // A rider still has to get off at a door, and a coffee has to be collected.
    const done = near && !path.finish && !local?.current.cafe && !(bike && path.goal.entry)
    if (arrive(now, done)) return
    walk.hidden = !(near && bike && (path.goal.entry || path.finish))
    if (!local) remainder = { line: rest, finish: path.finish }
    strip?.trim(metres)
    const nextPoint = lookAhead(rest, point, bike, path.indoor)
    const turn =
      near && !path.finish && path.goal.face !== undefined ? angle(path.goal.face - p.yaw) : 0
    const facing = Math.abs(turn) > 0.6
    arrow.style.transform =
      'rotate(' + ((facing ? turn : heading(point, nextPoint) - p.yaw) - Math.PI / 2) + 'rad)'
    arrow.hidden = near && !facing
    const message = facing
      ? Math.abs(turn) > 2.64
        ? 'Look behind you'
        : turn > 0
          ? 'Look right'
          : 'Look left'
      : near
        ? path.finish
          ? 'Continue on foot'
          : path.indoor
            ? 'Arrived'
            : path.goal.name
        : estimate(path, metres)
    if (summary.textContent !== message) summary.textContent = message
  }
  return {
    plan,
    flight,
    relocate,
    unavailable,
    start,
    stop,
    resume,
    stopFor(destination) {
      // Preserve an unrelated trip even while a relay reroute is pending.
      if (path?.place === destination) stop()
    },
    tick,
    // Test the current position even between ticks (for example after a jump).
    get reachedEntrance() {
      if (!path && reached) {
        const d = distance(xy(p), reached.goal.position)
        if (d < walkRadius(reached.goal)) return reached.place
        if (d > leftBehind) reached = undefined
        return
      }
      if (!path?.goal?.entry || path.flight || path.indoor || path.bike || path.drive ||
          path.finish || busy || failed) return
      if (distance(xy(p), path.goal.position) < walkRadius(path.goal)) return path.place
    },
    get visible() {
      return visible
    },
    get active() {
      return currentTrip() ?? pending
    },
    get running() {
      return !!path
    },
    // Where they are headed, also while the way there is still being found.
    get destination() {
      return path?.place ?? pending?.place
    },
    get line() {
      return remainder
    },
  }
}
