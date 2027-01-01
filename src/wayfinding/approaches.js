import { gatesFeet, gatesLanding } from '../world/gates/gatesStairs'
import { fairchildDoors } from '../world/fairchild/fairchildPlan'
import { northExit, patioExit } from '../gameplay/cafe'
import { westLanding, northLanding } from '../world/browne/brownePlan'
import { gymLanding } from '../world/braun/braunPlan'
import { cahillLanding } from '../world/cahill/cahillPlan'
import { ramoDoors } from '../world/baxter/ramoPlan'
import { pageDoor, pageLandings, lloydDoor } from '../world/houses/northPorch'
import { houses } from '../world/houses/housePortals'
import { stops, walkStart } from '../map/routes'
import { landing } from './landings.js'
import { feynmanSteps } from '../world/bridge/bridgePlan.js'
import { lobbyDoors } from '../world/watson/watson'
import { hall, northLandingZ } from '../world/hall/hallPlan'

// Use the same walking threshold for route completion and the interaction
// at a selected viewpoint. Actual doors may supply a smaller landing.
export const walkArrivalRadius = 1.35

// A railing or closed door can be closer than the usual cycling stop.
// Respect the tighter landing unless the rider switches to a walking leg.
export function arrivalRadius({ indoor, bike, finish, goal }) {
  if (indoor) return 0.53
  if (bike && ((finish && !goal.walkIns) || goal.walkRadius == null)) return 2.2
  return goal.walkRadius ?? walkArrivalRadius
}

// Prefer public thresholds over the atlas camera, which often stands
// across the plaza. For unverified entrances label an approach or view.
const pose = ({ x, z }) => [x, z]
const porch = ([x, z]) => [x, z + 1.5]
const door = ({ center, floor }) => [center, floor[3] - 1.2]
// For narrow thresholds, stop inside the interaction region even
// when walking in from its short side. Keep the bicycle stopping margin.
const entries = {
  '051': [
    [pose(northExit), 'North terrace', Math.PI, 1.25],
    [pose(patioExit), 'Patio doors', -Math.PI / 2, 0.95],
  ],
  '052': [
    [pose(westLanding), 'West terrace', Math.PI / 2, 0.95],
    [pose(northLanding), 'North porch', Math.PI / 2],
  ],
  '003': [[pose(gymLanding(0)), 'Gym doors', gymLanding(0).yaw - Math.PI]],
  '017': [[pose(cahillLanding()), 'Glazed entrance', cahillLanding().yaw - Math.PI, 1.25]],
  '043': [
    // The prompt is only available between the stone jambs.
    [pose(fairchildDoors.main), 'East terrace', -Math.PI / 2, 1.08],
    [pose(fairchildDoors.west), 'West doors', Math.PI / 2, 1.08],
  ],
  '053': [
    [porch(pageDoor), 'Page porch', undefined, 1.15],
    [pose(pageLandings.court), 'Page courtyard', 0, 1.05],
  ],
  '054': [[[lloydDoor[0] + 0.68, lloydDoor[1] + 2.22], 'Lloyd porch', undefined, 0.75]],
  '057': [[door(houses['057']), 'North entrance', undefined, 1.1]],
  '059': [[door(houses['059']), 'North entrance']],
  // The library identifies the southwest book return and northwest ramp.
  // Mirror the mapped south door for the estimated north location.
  '032': [
    // Right of the door's centre, clear of the handrail.
    [[hall.doorX + 1, hall.terrace[1]], 'Southwest entrance', 0, 0.95],
    [[hall.doorX, northLandingZ], 'Northwest entrance', Math.PI],
  ],
  '091': [[[-22, -145.5], 'South apron', 0]],
  // The two southern vestibules sit inside the old footprint. Finish
  // on each level landing, far enough up to offer the actual entry.
  '093': [
    [[56, -229.25], 'North entrance', Math.PI],
    [[39.27, -215.1], 'Southwest entrance', 0, 1],
    [[72.53, -215.1], 'Southeast entrance', 0, 1],
  ],
  // The Watson roof extends beyond the sliding doors on the ground.
  '095': lobbyDoors.map(({ x, z, dx, dz }, i) => [
    [x - dz * 1.6, z + dx * 1.6],
    ['South lobby', 'West lobby', 'Courtyard lobby'][i],
    Math.atan2(dz, dx),
  ]),
  '074': [
    [[-147.8, -202.9], 'North doors'],
    [[-114.2, -202.9], 'North doors'],
  ],
}
// The study terrace has its own tour view. Its exterior alternative is a
// separate destination, never a final segment through the residence.
export const privateTerrace = (place) => stops[place.i] === 'bechtel-study'

// The map and group tours recognize the entire facade. A new route
// should always finish at a door that can open the visit.
export function routeApproaches(place) {
  const all = approaches(place)
  // Personal directions can use the pond-side stairs. A group must still
  // meet at the same north entrance recognized by the room's stop table.
  if (place.code === '044' && !place.passing) {
    all.push({
      position: gatesLanding,
      name: 'Southwest entrance',
      face: Math.PI / 2,
      entry: true,
      walkRadius: 0.6,
      walkIns: gatesFeet,
    })
  }
  return place.code === '033E' ? all.filter(g => feynmanSteps(...g.position)) : all
}

export function approaches(place) {
  if (privateTerrace(place)) return []
  const known =
    stops[place.i] === 'ramo'
      ? ramoDoors.map((p, i) => [pose(p), i ? 'East doors' : 'West doors', p.yaw])
      : (entries[place.code] ?? landing(place))
  if (known) return known.map(([position, name, face, walkRadius]) => ({ position, name, face, walkRadius, entry: true }))
  const position = place.walk ? walkStart(place.i, place) : [place.x, place.z]
  if (!position?.every(Number.isFinite)) return []
  const goal = { position, name: place.pointLabel || (place.code ? 'Building approach' : 'Viewpoint') }
  if (Number.isFinite(place.face)) goal.face = place.face
  return [goal]
}
