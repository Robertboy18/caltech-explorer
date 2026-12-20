import { $, icon, dialog } from '../ui'
import { approaches, privateTerrace } from './approaches.js'
import { estimate } from './finder.js'
import { indoorTarget, roomPath } from './indoors.js'
import { journey, progress, heading, distance, angle } from './journey.js'
import { ribbon } from './line.js'
import './directions.css'

const xy = ({ x, z }) => [x, z]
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

export function directions({ p, scene, paths, rooms, world, origin, depart, invalidate, openMap, inCart }) {
  let request, network, cleanup, path, strip, remainder, pending
  let visible = true,
    next = 0,
    arrived,
    failed,
    busy = false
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
    if (path && visible) {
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
    request?.abort()
    busy = false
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
    if (bike) return 'No rideable path from here. Try Walk or start on an open path.'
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
    request?.abort()
    busy = false
    visible = line
    if (route !== path && !route.indoor) {
      if (!depart(route.bike)) return stop()
    }
    change(route)
  }
  function reroute(bike, now) {
    // A map opened during the search still needs a trip it can cancel.
    pending = { place: path.place, bike, search: replaceRoute(bike, now) }
  }
  async function replaceRoute(bike, now) {
    const ticket = (request = new AbortController())
    busy = true
    next = now + 1200
    if (strip) strip.mesh.visible = false
    remainder = null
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
  function tick(now, mode, hide) {
    if (!path) return
    if (hide || mode === 1) return stop()
    if (busy || dialog.open) return
    const local = rooms.location()
    if (local) {
      if (local.code !== path.place.code) return stop()
      const ticket = local.current.cafe?.service(now)
      if (path.pickup && ticket?.collected) return stop()
      if (path.room !== local.current || path.pickup !== !!(ticket && !ticket.collected)) {
        const inside = insidePath(local, path.place, p, now)
        if (!inside) return stop()
        change(inside)
      }
    } else if (path.indoor) return stop()
    const bike = mode === 2
    if (failed && now < next) return
    if (bike !== path.bike) {
      if (!bike && path.finish && distance(xy(p), path.line.at(-1)) < 3) {
        change({ ...path, line: path.finish, finish: null, bike: false })
      } else return void reroute(bike, now)
    }
    const point = xy(local?.here ?? p)
    const { gap, rest, metres } = progress(path.line, point)
    const off = gap > (path.indoor ? 1.25 : bike ? 6 : 4.2)
    if (now >= next && (off || failed)) return void reroute(bike, now)
    if (failed) return
    const radius = path.indoor ? 0.53 : bike ? 2.2 : (path.goal.walkRadius ?? 1.35)
    const near = distance(point, path.line.at(-1)) < radius
    if (near) arrived ??= now
    else arrived = undefined
    if (near && !path.goal.entry && !path.finish && !local?.current.cafe && now - arrived > 5000)
      return stop()
    walk.hidden = !(near && bike && (path.goal.entry || path.finish))
    if (!local) remainder = { line: rest, finish: path.finish }
    strip?.trim(metres)
    const nextPoint =
      rest.find((q) => distance(q, point) > (path.indoor ? 0.45 : 1.5)) ?? rest.at(-1)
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
    unavailable,
    start,
    stop,
    stopFor(destination) {
      // Preserve an unrelated trip even while a relay reroute is pending.
      if (path?.place === destination) stop()
    },
    tick,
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
