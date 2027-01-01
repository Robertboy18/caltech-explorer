import { bridgeDeck } from '../world/grounds/relief'
import { broadLanding } from '../world/broad/broadLanding'
import { studySteps } from '../world/bechtel/mooreStudySteps'
import { poolSteps } from '../world/grounds/poolSteps'
import { armsSteps } from '../world/arms/armsSteps'
import { bridgeDescent } from '../world/bridge/bridgeLane'
import { biologyEast, biologyLanding } from '../world/beckman/biologyEast'
import { gatesStairs } from '../world/gates/gatesStairs'
import { lindeLanding } from '../world/linde/lindeLanding'
import { schlingerWalk } from '../world/chemistry/schlingerWalk'
import { lindeStairs } from '../world/bridge/bridgePlan'
import { dabneySteps } from '../world/dabney/dabneySteps'
import { laneObstacles } from '../world/moore/mooreLane'
import { mooreSteps } from '../world/moore/mooreSteps'
import { downsSteps } from '../world/other/downs'
import { terraceHeight } from '../world/keck/keckEngineering'
import { eastAuditoriumSteps } from '../world/beckman/beckman'
import { hallSteps, courtStairs, courtFoot, courtHead, courtWidth } from '../world/hall/hallSteps'
import { northPorch } from '../world/houses/northPorch'
import { spaldingSteps } from '../world/spalding/spaldingSteps'
import { rampSteps } from '../world/athenaeum/arcadeRamp'
import { terraceFlight } from '../world/athenaeum/terraceFlight'
import { houseSteps } from '../world/houses/houseCourts'
import { labApproaches } from '../world/other/labStoops'
import { labSteps } from '../world/jorgensen/jorgensenRamp'
import { labEntry } from '../world/jorgensen/jorgensenEntry'
import { stairTreads } from '../world/annenberg/annenberg'
import { lilyEntry } from '../world/grounds/lilyEntry'
import { driveSolids } from '../world/athletics/parkingDrive'
import { islandLevel } from '../world/athletics/parkingCrossing'
import { descend, stairPanels } from '../world/athletics/fieldStairPlan'
import { pondDeck } from '../world/throop/pondBridges.js'
import { stairPaths } from '../world/grounds/westLawn'
import { stairAxis, stairFoot } from '../world/grounds/associatesPlan'
import { createContacts } from './contacts'
// Use the same tread rectangles for rendering and wheel contact. Only
// nearby cells need checking, including for walkers on the far side of campus.
export function stepIndex() {
  const bins = new Map(),
    rails = new Map(),
    landings = []
  function flight(x, z, dx, dz, length, width, rail, { pave = true, centerRail = false, railSpan = [0, length] } = {}) {
    landings.push({ x, z, dx, dz, length, width, pave })
    if (!rail) return
    const pad = width / 2 + 1
    const [from, to] = railSpan
    const line = { x: x + dx * from, z: z + dz * from, dx, dz, length: to - from }
    const X = line.x + dx * line.length,
      Z = line.z + dz * line.length
    for (
      let i = Math.floor((Math.min(line.x, X) - pad) / 8);
      i <= Math.floor((Math.max(line.x, X) + pad) / 8);
      i++
    )
      for (
        let j = Math.floor((Math.min(line.z, Z) - pad) / 8);
        j <= Math.floor((Math.max(line.z, Z) + pad) / 8);
        j++
      ) {
        const k = key(i, j)
        if (!rails.has(k)) rails.set(k, [])
        rails.get(k).push({ ...line, offset: width / 2 - 0.065 })
        if (centerRail) rails.get(k).push({ ...line, offset: 0 })
      }
  }
  function blocked(x, z, pad) {
    const bin = rails.get(key(Math.floor(x / 8), Math.floor(z / 8)))
    if (!bin) return false
    for (const t of bin) {
      const a = x - t.x,
        b = z - t.z,
        along = a * t.dx + b * t.dz
      if (
        along >= -pad &&
        along <= t.length + pad &&
        Math.abs(Math.abs(b * t.dx - a * t.dz) - t.offset) < pad + 0.03
      )
        return true
    }
    return false
  }
  // The offline room survey only needs to scan tiles containing rails.
  blocked.tiles = () => rails.keys()
  function pave(c) {
    c.save()
    c.fillStyle = '#e1d1bb'
    for (const { x, z, dx, dz, length, width, pave } of landings) {
      if (!pave) continue
      c.save()
      c.translate(x, z)
      c.rotate(Math.atan2(dz, dx))
      const margin = hallSteps.some(s=>s.z===z && s.foot===x) ? -.2 : .12
      c.fillRect(-1.12, -width / 2 - margin, length + 2.24, width + 2*margin)
      c.restore()
    }
    c.restore()
  }
  const key = (i, j) => i * 1024 + j
  function add(x, y, z, w, h, d, color, angle = 0, slope = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const rx = (Math.abs(c) * w + Math.abs(s) * d) / 2,
      rz = (Math.abs(c) * d + Math.abs(s) * w) / 2
    const tread = { x, z, w: w / 2, d: d / 2, c, s, slope, top: y + h / 2 }
    for (let i = Math.floor((x - rx) / 8); i <= Math.floor((x + rx) / 8); i++)
      for (
        let j = Math.floor((z - rz) / 8);
        j <= Math.floor((z + rz) / 8);
        j++
      ) {
        const k = key(i, j)
        if (!bins.has(k)) bins.set(k, [])
        bins.get(k).push(tread)
      }
  }
  // Adjacent tread edges can differ by a few floating-point ulps.
  const seam = 1e-9
  function height(x, z, y) {
    const bin = bins.get(key(Math.floor(x / 8), Math.floor(z / 8)))
    if (bin)
      for (const t of bin) {
        const u = x - t.x,
          v = z - t.z
        if (
          Math.abs(u * t.c - v * t.s) <= t.w + seam &&
          Math.abs(u * t.s + v * t.c) <= t.d + seam
        )
          y = Math.max(y, t.top + t.slope * (u * t.c - v * t.s))
      }
    return y
  }
  return { add, height, flight, blocked, pave, landings, solids: createContacts() }
}

// Mapped stair centrelines have no reliable riser count. Use the survey
// to choose the uphill end, then fit the stonework to the visible triangles.
export function mappedStairs(b, data, survey, terrain) {
  downsSteps(b,terrain)
  stairTreads(b,terrain)
  driveSolids((x,z,w,d,a,lo,hi)=>b.steps.solids.box(x,z,w,d,a,lo,hi))
  descend(b)
  stairPanels(b.steps.solids.box)
  lilyEntry(b)
  labEntry(b,terrain)
  labSteps(b)
  labApproaches(b,terrain)
  northPorch(b,terrain)
  dabneySteps(b)
  houseSteps(b)
  terraceFlight(b)
  rampSteps(b.steps)
  lindeStairs(b)
  spaldingSteps(b,terrain)
  studySteps(b)
  broadLanding(b)
  let flights = 0
  for (const [line, width, kind, site] of stairPaths(data.paths)) {
    if (kind !== 'steps') continue
    // The Garden of the Associates draws the three treads with its wall.
    if (line[0][0]===stairAxis && line[0][1]===stairFoot) continue
    // The two west pond stairs share a lower landing. lilyEntry
    // follows the Facilities polygons across both raw and aligned paths.
    if (line[0][0] === -36.74 && line[0][1] === -31.97 ||
        line.at(-1)[0] === -73.01 && line.at(-1)[1] === -31.67) continue
    // Use the three surveyed rises at the east end, leaving the western
    // approach on its paved slope. Neither needs a generic flight.
    if (Math.hypot(line[0][0]-104.36,line[0][1]+269.66)<.1 ||
        Math.hypot(line[0][0]-82.55,line[0][1]+269.64)<.1) continue
    let [x, z] = line[0],
      [X, Z] = line.at(-1)
    if (
      [x, X].some((v) => Math.abs(v) > 495) ||
      [z, Z].some((v) => v > 561 || v < -575)
    )
      continue
    if (Math.abs(x + 22) < 2 && Math.abs(z + 130) < 4) continue // Auditorium has its own broad flight.
    if (Math.hypot(x-18.48,z+165.4)<.05) {
      eastAuditoriumSteps(b)
      flights+=2
      continue
    }
    // Center the south approach on Annenberg's double doors.
    const cms = Math.abs(x-140.92)<.05 && Math.abs(z+208.15)<.05
    if (cms) { x=X=134.3; z=-214.8; Z=-216.6 }
    const hall = hallSteps.find(s => x>0 && x<7 && Math.abs(Z-z)<.05 &&
      (Math.abs(z-s.z)<.05 || Math.abs(z-s.sourceZ)<.05))
    if (hall) {
      x=hall.foot
      X=hall.head
      z=Z=hall.z
    }
    // End the Turtle Pond rails at the crest, before the level crosswalk.
    if (Math.hypot(x-1.31,z-101.93)<.05) { X=-2.6; Z=102.23 }
    const court = courtStairs.find(s=>z===s.start && (x===s.source || x===s.x))
    if (court) { x=X=court.x; z=courtHead; Z=courtFoot }
    const caltechHall = Math.hypot(x+96.96,z-100.02)<.05
    if (caltechHall) { x=-101; X=-95; z=Z=101 }
    const span = cms ? 3.6 : court ? courtWidth : caltechHall ? 4 : hall?.width ?? width
    const rise = survey(X, Z) - survey(x, z)
    if (Math.abs(rise) < 0.18) continue
    if (rise < 0) {
      ;[x, X] = [X, x]
      ;[z, Z] = [Z, z]
    }
    const length = Math.hypot(X - x, Z - z),
      dx = (X - x) / length,
      dz = (Z - z) / length
    const low = terrain(x, z),
      high = terrain(X, Z)
    if (high - low < 0.14) continue
    flights++
    // Match the west flight across the Bridge courtyard, even on the lower rise.
    const eastCourt = Math.abs(x+21.09)<.05 && Math.abs(Math.min(z,Z)-146.4)<.05
    const broad = site === 'broad'
    const rails = broad || caltechHall || cms || eastCourt || high - low > 0.55
    const metal = broad || caltechHall || cms ? "#151515" : "#434745"
    // The east–west path across Bridge and Linde continues over the level
    // ends of the two stairs. Start the handrails at the first full rise.
    const westCourt = Math.abs(x+44.1)<.05 && Math.abs(Math.min(z,Z)-146.4)<.05
    const railStart = eastCourt ? 147.1675 : 147.164
    const trim = (westCourt || eastCourt) && Math.abs(dz)>.99 ? (railStart-z)/dz : null
    // Both landings of the Athenaeum garden stair double as crossroads.
    // Keep the tread run, ending the guards short of paths 394 and 553.
    const gardenTurn = Math.hypot(x-302.46,z-136.52)<.05 && Math.hypot(X-297.89,Z-136.49)<.05
    const railSpan = gardenTurn ? [.98,length-.65] :
      trim === null ? [0, length] : dz > 0 ? [trim, length] : [0, trim]
    b.steps.flight(x, z, dx, dz, length, span, rails, { centerRail: broad, pave: !cms && !broad && !caltechHall && !court, railSpan })
    const n = cms ? 4 : Math.max(
      2,
      Math.min(Math.floor(length / 0.32), Math.ceil((high - low) / 0.155)),
    )
    const run = length / n,
      angle = Math.atan2(-dz, dx)
    const at = (v, u = 0) => [x + v * dx - u * dz, z + v * dz + u * dx]
    function slab(start, end) {
      const run = end - start
      const [a, c] = at(start + run / 2)
      const levels = [terrain(...at(start)), terrain(a, c), terrain(...at(end))]
      if (!cms && run > 0.53 && Math.max(...levels) - Math.min(...levels) > 0.185) {
        slab(start, start + run / 2)
        slab(start + run / 2, end)
        return
      }
      const top = 0.025 + Math.max(...levels)
      const bottom =
        Math.min(
          ...[start, end].flatMap((v) =>
            [-span / 2, 0, span / 2].map((u) => terrain(...at(v, u))),
          ),
        ) - 0.11
      b.tread(
        a,
        (top + bottom) / 2,
        c,
        run + 0.004,
        top - bottom,
        span,
        cms ? '#c5bfb5' : hall ? '#a96143' : '#d9cbb6',
        angle,
      )
      const [p, q] = at(start + 0.036)
      if (!cms) b.box(p, top + 0.003, q, 0.065, 0.009, span - 0.06, hall ? '#cb8968' : '#887963', angle)
      if (hall) {
        for(let t=-span/2+.21;t<span/2;t+=.21)
          b.box(a,top+.002,c+t,run,.005,.009,'#d5aa8e')
      }
    }
    if (westCourt && trim !== null) {
      // Five rises in the west approach film, then the shallow walk.
      const [start,end]=railSpan
      if (start>0) slab(0,start)
      for(let i=0;i<5;i++) slab(start+(end-start)*i/5,start+(end-start)*(i+1)/5)
      if (end<length) slab(end,length)
    } else for (let i = 0; i < n; i++) slab(i * run, (i + 1) * run)
    if (rails) {
      const [from, to] = railSpan,
        railLength = to - from
      for (const side of broad ? [-1, 0, 1] : [-1, 1]) {
        const offset = side * (span / 2 - 0.065),
          count = cms ? 1 : Math.ceil(railLength / 1.55)
        let last
        for (let j = 0; j <= count; j++) {
          const v = from + (j * railLength) / count,
            [a, c] = at(v, offset),
            y = terrain(a, c)
          const h = terrain(...at(v)) + 0.99
          b.cyl(a, (h + y) / 2 - 0.05, c, 0.026, h - y + 0.1, metal)
          // Close-set iron pickets along Kellogg's brick stair. Keep the
          // load-bearing posts and rail spans shared with the other flights.
          if (hall && hall.z > 100 && last) {
            for (let k=1; k<6; k++) {
              const r=v-(1-k/6)*railLength/count
              const [u,w]=at(r,offset)
              const foot=terrain(u,w)-.1, top=last.h+(h-last.h)*k/6
              b.box(u,(foot+top)/2,w,.024,top-foot,.024,metal)
            }
          }
          if (last) {
            const [p, q] = at(v - railLength / count / 2, offset)
            b.box(
              p,
              (h + last.h) / 2,
              q,
              Math.hypot(railLength / count, h - last.h) + 0.03,
              0.056,
              0.056,
              metal,
              angle,
              Math.atan2(h - last.h, railLength / count),
            )
          }
          last = { h }
        }
      }
    }
  }
  gatesStairs(b,terrain)
  biologyEast(b,terrain)
  biologyLanding(b)
  lindeLanding(b,terrain)
  bridgeDescent(b,terrain)
  armsSteps(b,terrain)
  poolSteps(b)
  schlingerWalk(b)
  mooreSteps(b)
  laneObstacles(b.steps.solids, terrain)
  return flights
}

// The bridge spans a lower basin and has its own curved deck. Ask for the
// deck itself: this function lasts all session and must not hold the survey.
export function walkingSurface(_survey, ground, steps) {
  const height = (x, z) =>
    Math.abs(x + 32.5) < 1.63 && z >= 84 && z <= 100.5
      ? bridgeDeck(z)
      : terraceHeight(x,z) ?? pondDeck(x,z) ?? islandLevel(x,z) ?? steps.height(x, z, ground(x, z))
  height.terrain = ground
  height.northDeck = steps.northDeck
  height.westDeck = steps.westDeck
  height.engineeringDeck = steps.engineeringDeck
  height.railBlocked = steps.blocked
  height.solids = steps.solids
  return height
}
