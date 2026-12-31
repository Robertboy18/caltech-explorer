import { Vector3 } from 'three'
import { routeApproaches } from './approaches.js'
import { angle, distance, heading } from './journey.js'

// Preserve the chosen entrance at takeoff. A new trip uses the nearest
// public approach, locked until landing even if another entrance gets closer.
export function flightPath(place, marker, goal) {
  const from = [marker.x, marker.z]
  goal ??= routeApproaches(place).sort(
    (a, b) => distance(from, a.position) - distance(from, b.position),
  )[0]
  if (!goal) return
  const line = [from, goal.position]
  return { place, goal, marker, flight: true, line, metres: distance(...line) }
}

export function flightBearing(from, to, headingYaw) {
  const metres = distance(from, to)
  const turn = angle(heading(from, to) - headingYaw)
  return { metres, turn, overhead: metres < 3 }
}

// The compass and arrow use horizontal bearings, independent of altitude
// and pitch. Only the beacon at the goal projects into the 3D view.
export function flightMarkers(cam, ground) {
  const compass = document.querySelector('#compass')
  const mark = document.createElement('i')
  mark.id = 'flightBearing'
  mark.hidden = true
  compass.append(mark)
  const beacon = document.createElement('i')
  beacon.id = 'flightBeacon'
  beacon.hidden = true
  document.querySelector('#hud').append(beacon)
  const anchor = new Vector3()
  return {
    hide() {
      mark.hidden = beacon.hidden = true
      compass.classList.remove('flight-guide')
    },
    show(goal, from) {
      const axes = cam.matrixWorld.elements
      const { turn, metres, overhead } = flightBearing(
        from,
        goal.position,
        Math.atan2(axes[2], axes[0]),
      )
      compass.classList.add('flight-guide')
      mark.hidden = overhead
      const offset = ((turn * 4) / Math.PI) * 57
      mark.style.left = 'clamp(16%, calc(50% + ' + offset + 'px), 84%)'
      const [x, z] = goal.position
      anchor.set(x, ground(x, z) + 1, z).project(cam)
      beacon.hidden =
        metres > 280 ||
        Math.abs(anchor.x) > 0.96 ||
        Math.abs(anchor.y) > 0.89 ||
        Math.abs(anchor.z) > 1
      if (!beacon.hidden) {
        beacon.style.left = 50 + 50 * anchor.x + '%'
        beacon.style.top = 50 - 50 * anchor.y + '%'
      }
      return { turn, metres, overhead }
    },
  }
}
