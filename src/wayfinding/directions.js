import { $, icon, dialog } from '../ui'
import { approaches, arrivalRadius, privateTerrace, walkArrivalRadius } from './approaches.js'
import { estimate } from './finder.js'
import { indoorTarget, roomPath } from './indoors.js'
import { journey, progress, lookAhead, heading, distance, angle } from './journey.js'
import { flightMarkers, flightPath } from './flight.js'
import { ribbon } from './line.js'
import './directions.css'

const xy = ({ x, z }) => [x, z]
const walkRadius = goal => goal.walkRadius ?? walkArrivalRadius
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
}) {
  let request, network, cleanup, path, strip, remainder, pending
  let visible = true,
    next = 0,
    arrived,
    failed,
    busy = false,
    // The line a photo is hiding.
    framed
  const aerial = flightMarkers(cam, world.ground)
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
    path = stripPath
    pending = undefined
    remainder = undefined
    arrived = undefined
    next = 0
    failed = false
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
  function unavailable(place, bike) {
    if (privateTerrace(place))
      return 'Public paths stop outside Bechtel. This private terrace is a separate view.'
    if (inCart()) return 'Park the cart or leave your seat to start a walk or bike ride.'
    if (bike && place.code && rooms.location()?.code === place.code)
      return 'Indoor routes are on foot. Choose Walk.'
    if (bike) return 'No rideable path from here. Walk a few metres into the open and try again.'
    return 'No clear route from this spot. Step onto a nearby path and try again.'
  }
  async function plan(place, bike, signal) {
    const room = rooms.location()
    if (room && room.code === place.code && indoorTarget(room.code)) {
      return bike ? null : insidePath(room, place, p, performance.now())
    }
    const goals = approaches(place)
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
  function start(route, line) {
    if (route.original) {
      if (route.original !== path) return
      route = path
    }
    visible = line
    if (route !== path && !route.indoor) {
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
  // A cart ride puts the walk on hold: keep the place, drop the line. Parking
  // plans again from wherever the cart was left.
  function wait() {
    if (path.cart && !busy && !failed) return
    change({ place: path.place, paused: true, cart: true })
    arrow.hidden = true
    summary.textContent = 'Park to walk there'
  }
  // A photo only hides the line. Anything else hiding directions ends the trip.
  function frame() {
    if (!document.body.classList.contains('photo')) return stop()
    if (!strip?.mesh.visible) return
    strip.mesh.visible = false
    framed = strip
  }
  function tick(now, mode, hide) {
    if (!path) return
    if (inCart()) return wait()
    if (hide) return frame()
    if (framed) {
      if (framed === strip && !busy) strip.mesh.visible = true
      framed = undefined
    }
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
      if (!bike && path.finish && distance(xy(p), path.line.at(-1)) < 3) {
        change({ ...path, line: path.finish, finish: null, bike: false })
      } else return void reroute(bike, now)
    }
    const point = xy(local?.here ?? p)
    const { gap, rest, metres } = progress(path.line, point)
    const off = gap > (path.indoor ? 1.25 : bike ? 6 : 4.2)
    if (now >= next && (off || failed)) return void reroute(bike, now)
    if (failed) return
    const radius = arrivalRadius(path)
    const near = distance(point, path.line.at(-1)) < radius
    if (!near) arrived = undefined
    else if (arrived === undefined) {
      arrived = now
      // A viewpoint can be nearer a different landmark than its own
      // entrance. Only the chosen walk takes priority over that landmark.
      if (!local && !bike && !path.goal.entry && !path.finish) onViewpoint?.(path.place)
    }
    if (near && !path.goal.entry && !path.finish && !local?.current.cafe && now - arrived > 5000)
      return stop()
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
    stopFor(destination) {
      // Preserve an unrelated trip even while a relay reroute is pending.
      if (path?.place === destination) stop()
    },
    tick,
    // Test the current position even between ticks (for example after a jump).
    get reachedEntrance() {
      if (!path?.goal?.entry || path.flight || path.indoor || path.bike ||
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
    get line() {
      return remainder
    },
  }
}
