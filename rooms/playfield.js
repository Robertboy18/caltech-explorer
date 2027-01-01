// Derived by scripts/bake-room-motion.mjs. The room never depends on a
// connected player's geometry detail or on a browser to answer collisions.
import { tyreRadius } from '../src/gameplay/motion.js'
import { crossesExit } from '../src/interiors/roomBoundary.js'
import { hallContact } from '../src/world/hall/arcadeClearance.js'
import { pavilionContact } from '../src/world/athletics/northFieldPlan.js'
import { serviceLevel } from '../src/world/bechtel/mooreLinkPlan.js'
import { broadGuardHit, broadLevel, broadPavement } from '../src/world/broad/broadLanding.js'
import { stairLevel } from '../src/world/athletics/fieldStairPlan.js'
import { jorgensenLevel, labGuardHit, portalHit } from '../src/world/jorgensen/jorgensenPlan.js'
import { studyLevel } from '../src/world/bechtel/mooreStudySteps.js'
import { broadContact } from '../src/world/broad/broadEntrance.js'
import { lobbyObstacle } from '../src/world/watson/watsonPlan.js'
import { auditoriumSolid, colonnade, drum } from '../src/world/beckman/auditoriumPlan.js'
import { covers, deckFor, deckHeight, hitsGuard, westPlan } from '../src/gameplay/northLevels.js'
import field from './playfield.json' with { type: 'json' }

export const benchSpots = field.benches
export const cannonBase = field.y
export const cannonDrop = field.drop
export const routes = field.routes

function unpack(encoded, size) {
  const input = atob(encoded)
  const out = new Uint8Array(size)
  let pos = 0
  for (let i = 0; i < input.length; ) {
    let run = 0,
      scale = 1,
      n
    do {
      n = input.charCodeAt(i++)
      run += (n & 127) * scale
      scale *= 128
    } while (n > 127)
    out.fill(input.charCodeAt(i++), pos, pos + run)
    pos += run
  }
  if (pos !== size) throw Error('Incomplete collision survey')
  return out
}

const mask = unpack(field.mask, (2000 * 2304) / 8)
const heights = unpack(field.heights, 501 * 577)
// Small features use 8 m tiles sampled at 8 cells per metre. Worlds baked
// before the detail pass keep their original coarse map everywhere.
const details = new Map(field.details?.map(([key, move, walk, ride]) => [key, {
  move: unpack(move, 512),
  walk: walk && unpack(walk, 512),
  ride: ride && unpack(ride, 512),
}]))
const levels = new Map(field.levels?.map(([key, base, data]) => [key, { base, cells: unpack(data, 4096) }]))
const tile = (x, z) => Math.floor(x / 8) * 1024 + Math.floor(z / 8)
// Outside the fine tiles an occupied start can be moved to the edge of a
// trunk the coarse mask misses. Index just those cylinders, including any
// that cross tile boundaries. Ordinary movement keeps its original mask.
const stems = new Map()
for (const [u, v, r] of field.stems ?? []) {
  const stem = [u / 100, v / 100, r / 100]
  const reach = r + 120 // cm, including the wheelbase and the first step
  for (let i = Math.floor((u - reach) / 800); i <= Math.floor((u + reach) / 800); i++)
    for (let j = Math.floor((v - reach) / 800); j <= Math.floor((v + reach) / 800); j++) {
      const key = i * 1024 + j
      if (!stems.has(key)) stems.set(key, [])
      stems.get(key).push(stem)
    }
}

export function stemBlock(x, z, clearance) {
  const row = stems.get(tile(x, z))
  if (row)
    for (const [u, v, radius] of row)
      if ((x - u) ** 2 + (z - v) ** 2 <= (radius + clearance) ** 2 + 1e-12) return true
  return false
}

const cell = (x, z) => (Math.floor(z * 8) & 63) * 64 + (Math.floor(x * 8) & 63)
export function staticBlock(x, z) {
  if (Math.abs(x) > 495 || z < -575 || z > 561) return true
  const patch = details.get(tile(x, z))
  if (patch) {
    const bit = cell(x, z)
    return !!(patch.move[bit >> 3] & (1 << (bit & 7)))
  }
  const bit = Math.floor((z + 576) * 2) * 2000 + Math.floor((x + 500) * 2)
  return !!(mask[bit >> 3] & (1 << (bit & 7)))
}

// Four blocked corners are a good movement mask, but a neighbouring
// "free" cell can still contain the edge of a chair or a post. A new
// position chosen by the room has no client-side sweep to keep it clear.
export function nearDetail(x, z, margin) {
  return details.has(tile(x-margin,z-margin)) || details.has(tile(x+margin,z-margin)) ||
    details.has(tile(x-margin,z+margin)) || details.has(tile(x+margin,z+margin))
}

// Only 8 m tiles with a surveyed walking clearance mask need refinement.
export function walkPatches(visit) {
  for (const [key, patch] of details) {
    if (!patch.walk) continue
    const column = Math.round(key / 1024)
    visit(column * 8, (key - column * 1024) * 8, patch.walk)
  }
}

export function arrivalBlock(x, z, bike = false) {
  const patch = details.get(tile(x, z))
  const mask = bike ? patch?.ride : patch?.walk
  if (stemBlock(x, z, bike ? tyreRadius : .22)) return true
  if (mask) {
    const bit = cell(x,z)
    return !!(mask[bit >> 3] & (1 << (bit & 7)))
  }
  return staticBlock(x,z)
}

export function sampledLevel(x, z) {
  const stairs = levels.get(tile(x, z))
  if (stairs) return stairLevel(x,z) ?? studyLevel(x, z) ?? broadLevel(x, z) ?? jorgensenLevel(x,z) ??
    (stairs.base + stairs.cells[cell(broadPavement(x,z), z)]) / 40
}

// A single sampled cell can straddle two risers. When the room chooses
// a spot, use the same tread rectangles that the client stands on.
export function arrivalLevel(x,z) {
  const level = sampledLevel(x,z)
  if (level === undefined) return
  // The Bechtel switchbacks share one survey of their lower treads.
  const deck = deckFor(ground,x,z) ?? ground.northDeck
  if (!deck) return level
  let highest
  for (const plate of deck.lower ?? field.lowerSteps ?? []) {
    if (covers(plate,x,z)) highest = Math.max(highest ?? -Infinity, plate.y)
  }
  return highest === undefined ? level : highest + deck.base
}

export function ground(x, z) {
  const level = sampledLevel(x,z)
  if (level !== undefined) return level
  const u = Math.min(499.99, Math.max(0, (x + 500) * 0.5))
  const v = Math.min(575.99, Math.max(0, (z + 576) * 0.5))
  const k = Math.floor(v) * 501 + Math.floor(u)
  const a = u % 1,
    b = v % 1
  return (
    ((heights[k] * (1 - a) + heights[k + 1] * a) * (1 - b) +
      (heights[k + 501] * (1 - a) + heights[k + 502] * a) * b -
      128) /
    3
  )
}

ground.northDeck = field.northDeck
ground.westDeck = field.westDeck
ground.engineeringDeck = field.engineeringDeck

// At Bechtel the last stair is part of the ordinary height map but the
// adjoining walk passes over a wall, a corridor and an open path. Only
// the actual upper plate can replace the mask sampled on the pavement.
export function westLevel(x,z,y) {
  const deck = ground.westDeck
  if (!deck || z<westPlan.north || z>westPlan.back ||
      x<westPlan.left || x>westPlan.east) return
  const level = deckHeight(deck,x,z,1)
  if (level !== undefined && Math.abs(y-level) < .025) return level
}

export function westBlock(x,z,y,radius=.22,height=1.86) {
  const level = westLevel(x,z,y)
  if (level!==undefined) return hitsGuard(ground.westDeck,x,z,level,radius,height)
}

// Multiple footprints use the same interior. Decode each layout only once.
const unpackRoom = bytes => unpack(bytes, (256 * 256) / 8)
const layouts = field.layouts.map(unpackRoom)
const arrivals = field.arrivals.map(unpackRoom)
const interiors = new Map(Object.entries(field.interiors))
export function knownRoom(key) {
  return interiors.has(key)
}
function roomCell(grids, key, x, z, outside) {
  const grid = grids[interiors.get(key)]
  if (!grid || !(x >= -32 && x < 32 && z >= -32 && z < 32)) return outside
  const bit = Math.floor((z + 32) * 4) * 256 + Math.floor((x + 32) * 4)
  return !!(grid[bit >> 3] & (1 << (bit & 7)))
}
export function indoorBlock(key, x, z) {
  return roomCell(layouts, key, x, z, true)
}
// Only let the server relocate a player into a clear cell. Normal
// movement along a wall can still use the open part of a mixed cell.
export function indoorArrival(key, x, z) {
  return roomCell(arrivals, key, x, z, false)
}

// Minimum roof height across one square metre. Leave a margin for the
// smoothed terrain and for roof edges, where the browser has finer detail.
const roofs = unpack(field.roofs, 1000 * 1152)
const panels = new Map()
for (const panel of field.panels ?? []) {
  const [left,right,north,south] = panel
  for (let i=Math.floor(left/8); i<=Math.floor(right/8); i++) {
    for (let j=Math.floor(north/8); j<=Math.floor(south/8); j++) {
      const key = i*1024+j
      if (!panels.has(key)) panels.set(key,[])
      panels.get(key).push(panel)
    }
  }
}

// The metre roof mask can be sampled along a short flight. A 13 cm
// net or a projecting sign can fit entirely between those samples.
// Intersect the segment with each surveyed box, allowing the same
// half-centimetre position rounding as flightBlock. Point checks still
// handle adjoining panels that together cover a whole rounding cell.
function intersectsPanel(a, b, panel) {
  const margin = .005000001
  let enter = 0, exit = 1
  for (let axis = 0; axis < 3; axis++) {
    const origin = axis === 0 ? a.x : axis === 1 ? a.z : a.y
    const delta = (axis === 0 ? b.x : axis === 1 ? b.z : b.y) - origin
    const lo = panel[axis * 2] + margin - (axis === 2 ? .25 : 0)
    const hi = panel[axis * 2 + 1] - margin + (axis === 2 ? 1 : 0)
    if (lo >= hi) return false
    if (delta === 0) {
      if (origin <= lo || origin >= hi) return false
      continue
    }
    const start = (lo - origin) / delta
    const end = (hi - origin) / delta
    enter = Math.max(enter, Math.min(start, end))
    exit = Math.min(exit, Math.max(start, end))
    if (exit <= enter) return false
  }
  return true
}

// The caller checks the 12 m travel budget first. At most nine bins,
// including any interior bin missed by both endpoints.
export function crossesFlightPanel(a, b) {
  const east = Math.floor(Math.max(a.x,b.x) / 8)
  const south = Math.floor(Math.max(a.z,b.z) / 8)
  for (let i = Math.floor(Math.min(a.x,b.x) / 8); i <= east; i++) {
    for (let j = Math.floor(Math.min(a.z,b.z) / 8); j <= south; j++) {
      const walls = panels.get(i * 1024 + j)
      if (walls) for (const panel of walls) if (intersectsPanel(a, b, panel)) return true
    }
  }
  return false
}

export function flightBlock({ x, y, z }) {
  const floor = ground(x,z)
  const altitude = y - floor
  if (altitude < -1 || altitude > 195) return true
  // The one-metre roof map starts at ground +1.5 m and cannot see a
  // second ceiling over open paving. Use the same eye interval as flightBlocked.
  const west = ground.westDeck
  const radius = .22
  // The historic galleries have curved arches and exposed cross-beams.
  // Match their absolute decks and piers even outside the building shells.
  if (x >= -163 && x <= 6.42 && ((z >= 55 && z <= 78) || (z >= 110 && z <= 128.1))) {
    // Evaluate the interior of a rounded centimetre cell. Include the
    // floating-point tie when the top of the cap ends in half a cm.
    const eps = .005000001
    if (hallContact(x, z, altitude - 1, .23 - eps, y - 1 + eps, y + .37 - eps) !== undefined) return true
  }
  // The slanting edge of the low east link cuts through the metre grid.
  // Require all corners of the centimetre cell to lie within the roof.
  if (west && x>=94.86 && x<100.46 && z>=-293.51 && z<=-278.66) {
    const cap = Math.min(
      serviceLevel(x-.005,z-.005) ?? -Infinity, serviceLevel(x+.005,z-.005) ?? -Infinity,
      serviceLevel(x-.005,z+.005) ?? -Infinity, serviceLevel(x+.005,z+.005) ?? -Infinity,
    )
    if (y-1+.005 < west.base+cap) return true
  }
  if (west && x>=westPlan.left-radius && x<=westPlan.right+radius &&
      z>=westPlan.north-radius && z<=westPlan.back+radius) {
    // The sender rounds each coordinate to the nearest centimetre.
    // Reserve only that half-cell so resting on either surface is stable.
    if (hitsGuard(west,x,z,y-1+.005,radius-.005*Math.SQRT2,1.36)) return true
  }
  if (Math.abs(x-drum.x)<drum.edge+.22 && Math.abs(z-drum.z)<drum.edge+.22) {
    const bottom=y-1+.005
    if (auditoriumSolid(x,z,bottom,.005*Math.SQRT2) ||
        colonnade(x,z,bottom-drum.deck,bottom+1.36-drum.deck,.213)) return true
  }
  // Use the same lower and upper occupancy probes as flightBlocked.
  // A centimetre-packed position may differ from the browser by 5 mm.
  if (lobbyObstacle(x,z,y-1+.005,y+.37-.005,.22-.005*Math.SQRT2,floor)) return true
  // The north canopy sits above the metre grid's ground probe. Leave
  // half a packed centimetre on each axis for accepted client poses.
  if (broadContact(x,z,y-1+.005,y+.37-.005,.12-.005*Math.SQRT2)!==undefined) return true
  if (pavilionContact(x,z,y-1+.005,y+.37-.005,.215)!==undefined) return true
  if (portalHit(x,z,y-1+.005,y+.37-.005,.115)) return true
  if (labGuardHit(x,z,y-1+.005,y+.37-.005,.22-.005*Math.SQRT2)) return true
  if (broadGuardHit(x,z,y-1+.005,y+.37-.005,.22-.005*Math.SQRT2)) return true
  const walls = panels.get(tile(x,z))
  if (walls) {
    // Cover all corners of the rounding interval, including where two
    // solids touch. Shrinking each wall would leave a slit at its joints.
    let covered = 0
    for (const [l,r,t,b,base,top] of walls) {
      if (y-1+.005>=top || y+.25-.005<=base) continue
      const columns = (x-.005>=l && x-.005<=r ? 1 : 0) |
        (x+.005>=l && x+.005<=r ? 2 : 0)
      if (z-.005>=t && z-.005<=b) covered |= columns
      if (z+.005>=t && z+.005<=b) covered |= columns << 2
      if (covered===15) return true
    }
    // An exposed face can lie exactly on a metre line. A point rounded
    // onto it may come from the lower, open tile immediately beside it.
    if (covered && (Number.isInteger(x) || Number.isInteger(z))) {
      const i = Math.floor(z+576)*1000+Math.floor(x+500)
      const left = Number.isInteger(x) ? 1 : 0
      const up = Number.isInteger(z) ? 1000 : 0
      const low = Math.min(roofs[i-left],roofs[i-up],roofs[i-left-up])
      if (low<=2 || altitude>=low-1) return false
    }
  }
  const roof = roofs[Math.floor(z + 576) * 1000 + Math.floor(x + 500)]
  return roof > 2 && altitude < roof - 1
}

// A walkable arrival point can still be inside a doorway that triggers an exit.
export function roomExit(key, x, z) {
  return crossesExit(field.roomExits[key],x,z)
}
