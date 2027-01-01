// Proposes natural cover for hide-and-seek and writes src/gameplay/hideCover.json.
//   node scripts/hide-cover.mjs            every area
//   node scripts/hide-cover.mjs linde      only those named, keeping the rest
//   node scripts/hide-cover.mjs --check    judge what is there against the built campus
//   ... linde tolman --out=part.json       write only those areas' pieces elsewhere
//   ... houses --more                      keep what is there and add to it
//   ... linde --more --fine                try more places, for a thin area
//   ... --why                              count why places were turned down
// A piece goes where somebody crouching is nearly hidden already, beside a
// wall or other planting, and hides them from most of the ground once added.
import { readFile, writeFile } from 'node:fs/promises'
import { areas } from '../src/rules/hide.js'
import { bodyAt, clearRay, readArea } from '../src/rules/hideSight.js'
import { areaFrames, encodeArea, sceneTriangles, surveyTriangles } from './hide-grid.mjs'
import { packViews, reachable, readViews, viewRange } from './hide-reach.mjs'
import { loadWorld, root } from './hide-world.mjs'

const file = root + 'src/gameplay/hideCover.json'
const args = process.argv.slice(2),
  named = args.filter((a) => !a.startsWith('--')),
  apart = args.find((a) => a.startsWith('--out='))?.slice(6),
  more = args.includes('--more'),
  fine = args.includes('--fine')
const quota = more ? 30 : 24 // pieces an area may get
// Share of viewpoints a new pocket must be hidden from: by the quick estimate
// with plain boxes, then by the survey of the piece as it is drawn.
const wanted = 0.8,
  proved = 0.81
const round = (v, n = 100) => Math.round(v * n) / n

const world = await loadWorld({ pieces: [] })
const rules = await world.vite.ssrLoadModule('/scripts/hide-rules.mjs'),
  checks = await world.vite.ssrLoadModule('/scripts/hide-checks.mjs'),
  { approaches } = await world.load('wayfinding/approaches.js')
const entries = world.data.visits.flatMap((p) => approaches(p)).filter((g) => g.entry).map((g) => g.position)
// Doors the checks cannot find for themselves, seen in the rendered campus:
// solid ones with no path to them. And open ground that walking students, a
// bike's run-up or a teammate's landing cross (buddy, collisions, roomMotion
// and mooreService tests).
entries.push([217.6, 130], [-29, -28.6], [208.8, 127.6])
entries.push([96.41, -277.37], [98.54, -277.22], [99.21, -277.38])
console.log('campus built')
const features = await checks.worldFeatures(world)
console.log('windows and signs read:', features.doors.length, 'glass door panes,', features.signs.length, 'signs')
const judge = rules.judge(world.data, rules.doorsOf(world.data, [...entries, ...features.doors])),
  built = checks.worldJudge(world, features),
  onRoute = checks.routeJudge(await checks.routeCells(world, areas)),
  lines = rules.runs(world.data)
console.log('direction routes traced')

// Where on a quarter metre lattice any part of a piece may stand.
function legalGround(area) {
  const step = 0.25,
    x0 = area.x - area.r - 4,
    z0 = area.z - area.r - 4,
    n = Math.ceil((2 * area.r + 8) / step)
  const known = new Uint8Array(n * n)
  const at = (x, z) => {
    const i = Math.round((x - x0) / step),
      j = Math.round((z - z0) / step)
    if (i < 0 || j < 0 || i >= n || j >= n) return false
    const k = j * n + i
    known[k] ||= judge.clear(x0 + i * step, z0 + j * step) ? 2 : 1
    return known[k] === 2
  }
  return {
    at,
    // Whether a piece's whole footprint is soil, clear of everything.
    holds: (piece) => rules.footprint(piece, 0, 0.45).every(([x, z]) => at(x, z)),
    // Whether there is such ground near enough to stand a piece by.
    near(x, z) {
      for (let dx = -2.4; dx <= 2.4; dx += 0.6)
        for (let dz = -2.4; dz <= 2.4; dz += 0.6)
          if (Math.hypot(dx, dz) > 0.6 && at(x + dx, z + dz)) return true
      return false
    },
  }
}

const chosenAreas = areas.filter((a) => !named.length || named.includes(a.id))
const frames = areaFrames(world, chosenAreas),
  solidity = sceneTriangles(world, frames)

/** The survey, walkable ground and viewpoints of one area as it now stands. */
function study(area) {
  const k = chosenAreas.indexOf(area),
    frame = frames[k]
  const grid = readArea(encodeArea(surveyTriangles(solidity[k], frame), frame)),
    reach = reachable(world, area),
    views = readViews(area, { views: packViews(area, reach, frame.y0), y0: frame.y0 })
  return { grid, reach, views }
}

// Whether the survey holds anything between two heights over a point.
function occupied({ x0, z0, n, y0, words, index }, x, z, lo, hi) {
  const i = Math.floor((x - x0) / 0.5),
    j = Math.floor((z - z0) / 0.5)
  if (i < 0 || j < 0 || i >= n || j >= n) return false
  const at = index[j * n + i] * 4
  if (!at) return false
  for (let y = lo; y <= hi; y += 0.15) {
    const k = Math.floor((y - y0) / 0.15),
      w = k >> 5
    if (k >= 0 && k < 64 && ((words[at + w] | words[at + 2 + w]) >>> (k & 31)) & 1) return true
  }
  return false
}

// The share of a piece's solid ground where something opaque already stands.
// Planting and crowns without collision show up only in the survey.
function clipping(grid, piece) {
  let hit = 0,
    total = 0
  for (const [x, z] of rules.footprint(piece, -0.1, 0.25)) {
    if (rules.fromSolids(piece, x, z) > 0) continue
    total++
    const g = world.ground(x, z)
    if (occupied(grid, x, z, g + 0.4, g + 1.4)) hit++
  }
  return total ? hit / total : 0
}

const inRange = (views, x, z) =>
  views.filter((v) => {
    const d = Math.hypot(v.x - x, v.z - z)
    return d >= viewRange[0] && d <= viewRange[1]
  })

// How a crouched hider facing `yaw` looks from each viewpoint: how many are
// already blind to them, and what the others catch sight of.
function exposure(grid, views, hider) {
  const points = bodyAt(hider),
    seen = []
  let hidden = 0
  for (const view of views) {
    const eye = [view.x, view.y + 1.69, view.z]
    const lit = points.filter((p) => clearRay(grid, eye, p, true))
    if (lit.length) seen.push({ eye, lit })
    else hidden++
  }
  return { hidden, seen, total: views.length, share: views.length ? hidden / views.length : 0 }
}

// A cheap first look, from every third viewpoint.
function glance(grid, views, hider) {
  const points = bodyAt(hider)
  let hidden = 0,
    total = 0
  for (let i = 0; i < views.length; i += 3) {
    const eye = [views[i].x, views[i].y + 1.69, views[i].z]
    total++
    if (!points.some((p) => clearRay(grid, eye, p, true))) hidden++
  }
  return total ? hidden / total : 0
}

// What of each family's solid parts is opaque, taken in from the drawn outline.
const inset = { hedge: 0.2, shrubs: 0.45, planter: 0.5, screen: 0 }

// Whether the segment from an eye to a point passes through any of the boxes.
function crosses(boxes, eye, point) {
  for (const box of boxes) {
    let enter = 0,
      leave = 1
    const slab = (at, to, half) => {
      const d = to - at
      if (Math.abs(d) < 1e-9) return Math.abs(at) <= half
      const a = (-half - at) / d,
        b = (half - at) / d
      enter = Math.max(enter, Math.min(a, b))
      leave = Math.min(leave, Math.max(a, b))
      return enter <= leave
    }
    const ex = eye[0] - box.x,
      ez = eye[2] - box.z,
      px = point[0] - box.x,
      pz = point[2] - box.z
    if (slab(ex * box.u[0] + ez * box.u[1], px * box.u[0] + pz * box.u[1], box.w) &&
        slab(ex * box.v[0] + ez * box.v[1], px * box.v[0] + pz * box.v[1], box.d) &&
        slab(eye[1] - box.mid, point[1] - box.mid, box.h))
      return true
  }
  return false
}

function boxesOf(piece) {
  const [u, v] = rules.axes(piece),
    base = world.ground(piece.x, piece.z)
  const trim = inset[piece.kind]
  // A screen's bins stand lower than a crouching body's head, and do not count.
  const parts = rules.solidsOf(piece).filter(([, , w]) => piece.kind !== 'screen' || w !== 0.8)
  return parts.map(([a, b, w, d]) => ({
    x: piece.x + u[0] * a + v[0] * b,
    z: piece.z + u[1] * a + v[1] * b,
    u,
    v,
    w: Math.max(0.05, w - (w > d ? trim / 2 : trim)) / 2,
    d: Math.max(0.05, d - (d > w ? trim / 2 : trim)) / 2,
    mid: base + (piece.height - 0.07) / 2,
    h: (piece.height - 0.07) / 2,
  }))
}

const directions = (yaw) => {
  const u = [Math.cos(yaw), -Math.sin(yaw)],
    v = [Math.sin(yaw), Math.cos(yaw)]
  return [u, [-u[0], -u[1]], v, [-v[0], -v[1]]]
}
const hash = (x, z, k = 0) => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453
  return v - Math.floor(v)
}

// Every piece that would turn this pocket into a hiding place, best first.
function fits(pocket, yaw, legal) {
  const out = []
  for (const [kind, { bar: family }] of Object.entries(rules.families))
    for (const [d, dir] of directions(yaw).entries())
      for (const gap of [0.4, 0.7, 1.05])
        for (const shift of [0, -0.7, 0.7, -1.4, 1.4])
          for (const size of [0, 0.5, 1]) {
            const span = family.length[1] - family.length[0],
              depth = family.depth[0]
            const pick = hash(pocket.x, pocket.z, d + shift + size * 7 + kind.length)
            const length = round(family.length[0] + span * Math.min(1, Math.max(0, size + (pick - 0.5) * 0.4)), 10)
            const height = round(family.height[0] + Math.floor(hash(pocket.z, pocket.x, d + size * 2) * 3) * ((family.height[1] - family.height[0]) / 2), 20)
            const piece = {
              kind,
              shape: 'bar',
              x: round(pocket.x + dir[0] * (depth / 2 + gap) - dir[1] * shift),
              z: round(pocket.z + dir[1] * (depth / 2 + gap) + dir[0] * shift),
              // Its front, local +z, faces back to the pocket.
              yaw: round(Math.atan2(-dir[0], -dir[1]), 1000),
              length,
              depth,
              height,
              pocket: [pocket.x, pocket.z, round(pocket.yaw, 1000)],
            }
            if (!legal.holds(piece)) continue
            // Nobody crouches inside the thing they hide behind.
            if (bodyAt(pocket).some(([x, , z]) => rules.fromPiece(piece, x, z) < 0.02)) continue
            const boxes = boxesOf(piece)
            let gained = 0,
              left = pocket.seen.length
            const short = Math.ceil(wanted * pocket.total) - pocket.hidden
            for (const { eye, lit } of pocket.seen) {
              if (lit.every((p) => crosses(boxes, eye, p))) gained++
              if (gained + --left < short) break
            }
            if (gained >= short) out.push({ ...piece, share: (pocket.hidden + gained) / pocket.total })
          }
  return out.sort((a, b) => b.share - a.share)
}

const between = ([lo, hi], t, n = 10) => round(lo + (hi - lo) * t, n)

// Corners and bays stand on their own and shelter somebody inside them.
function nooks(area, { grid, reach, views }, legal) {
  const out = [],
    // Options per 5 m square. A few are plenty: only one piece can go there.
    crowd = new Map()
  const shaped = Object.entries(rules.families).flatMap(([kind, shapes]) =>
    Object.entries(shapes).filter(([shape]) => shape !== 'bar').map(([shape, family]) => ({ kind, shape, family })),
  )
  const stride = fine ? 0.5 : 0.8,
    enough = fine ? 48 : 12
  for (let x = Math.ceil(area.x - area.r + 2); x <= area.x + area.r - 2; x += stride)
    for (let z = Math.ceil(area.z - area.r + 2); z <= area.z + area.r - 2; z += stride) {
      const cx = round(x),
        cz = round(z)
      if (Math.hypot(cx - area.x, cz - area.z) > area.r - 2 || !legal.at(cx, cz)) continue
      const square = Math.floor(cx / 5) + ',' + Math.floor(cz / 5)
      if (crowd.get(square) >= enough) continue
      // Beside a wall or something already planted.
      let beside = false
      for (let dx = -4; !beside && dx <= 4; dx += 0.5)
        for (let dz = -4; !beside && dz <= 4; dz += 0.5)
          beside = occupied(grid, cx + dx, cz + dz, world.ground(cx + dx, cz + dz) + 0.9, world.ground(cx + dx, cz + dz) + 1.5)
      if (!beside) continue
      const align = rules.alignments(lines, cx, cz, 25)[0] ?? 0
      for (const [d, dir] of directions(align).entries()) {
        const yaw = round(Math.atan2(-dir[0], -dir[1]), 1000),
          u = [Math.cos(yaw), -Math.sin(yaw)],
          v = [Math.sin(yaw), Math.cos(yaw)]
        for (const { kind, shape, family } of shaped)
          for (const size of fine ? [0, 0.5, 1] : [0, 1]) {
            const pick = hash(cx, cz, d + kind.length * 3 + shape.length + size * 11)
            const piece = {
              kind,
              shape,
              x: cx,
              z: cz,
              yaw,
              length: between(family.length, size / 2 + pick / 2),
              depth: between(family.depth, size / 2 + ((pick * 7) % 1) / 2),
              height: between(family.height, Math.floor(((pick * 13) % 1) * 3) / 2, 20),
            }
            if (!legal.holds(piece)) continue
            const option = shelter(piece, family.thick, u, v)
            if (option) {
              out.push(option)
              crowd.set(square, (crowd.get(square) ?? 0) + 1)
            }
          }
      }
    }

  // The best place to crouch at a corner or bay: inside it, along its back, or
  // behind it.
  function shelter(piece, thick, u, v) {
    const { kind, shape, length, depth } = piece,
      inner = depth / 2 - thick,
      // Feet, as [along, across], and the way faced, as [along, across].
      middle = shape === 'bay' ? (kind === 'screen' ? 0.35 : 0) : -length / 2 + thick + 0.65
    const places = [
      [middle, inner - 1, 0, -1],
      [middle, inner - 0.5, 1, 0],
      [0, depth / 2 + 0.7, -1, 0],
    ]
    let best
    for (const [a, b, fa, fb] of places) {
      const px = round(piece.x + u[0] * a + v[0] * b),
        pz = round(piece.z + u[1] * a + v[1] * b)
      if (!reach.has(px, pz) || world.blocked(px, pz)) continue
      const around = inRange(views, px, pz)
      if (around.length < 40) continue
      const fx = u[0] * fa + v[0] * fb,
        fz = u[1] * fa + v[1] * fb
      const hider = { x: px, y: world.ground(px, pz), z: pz, yaw: Math.atan2(fx, -fz), crouch: true }
      // Thin panels are only surveyed to within a quarter metre, so nobody's
      // tail goes right against one.
      const spare = kind === 'screen' ? 0.3 : 0.05
      if (bodyAt(hider).some(([p, q, r]) => rules.fromSolids(piece, p, r) < spare || world.buildingAt(p, r, q))) continue
      const boxes = boxesOf(piece)
      const blind = (e) => e.hidden + e.seen.filter(({ eye, lit }) => lit.every((p) => crosses(boxes, eye, p))).length
      // A third of the viewpoints first; most places fail on those.
      const sparse = exposure(grid, around.filter((_, i) => i % 3 === 0), hider)
      if (blind(sparse) / sparse.total < wanted - 0.02) continue
      const full = exposure(grid, around, hider)
      const share = blind(full) / full.total
      if (share >= wanted && !(best?.share >= share))
        best = { share, bare: full.share, piece: { ...piece, pocket: [px, pz, round(hider.yaw, 1000)] } }
    }
    return best
  }
  return out
}

/** Pockets of an area: already hidden spots, and those one piece would make. */
function survey(area, { grid, reach, views }, legal) {
  const natural = [],
    pockets = []
  for (const at of reach.points) {
    const { x, z, y } = at
    // Every other lattice point each way: about 0.7 m apart.
    if ((Math.round(x * 2) + Math.round(z * 2)) % 2 || Math.hypot(x - area.x, z - area.z) > area.r - 1) continue
    const plantable = legal.near(x, z)
    let near = false
    for (let dx = -2.5; !near && dx <= 2.5; dx += 0.5)
      for (let dz = -2.5; !near && dz <= 2.5; dz += 0.5)
        near = occupied(grid, x + dx, z + dz, world.ground(x + dx, z + dz) + 0.9, world.ground(x + dx, z + dz) + 1.5)
    if (!near) continue
    const around = inRange(views, x, z)
    if (around.length < 40) continue
    const yaw = rules.alignments(lines, x, z)[0] ?? 0
    let best,
      most = -1
    for (const [dx, dz] of directions(yaw)) {
      const hider = { x, y, z, yaw: Math.atan2(dx, -dz), crouch: true }
      const share = glance(grid, around, hider)
      if (share > most) [best, most] = [hider, share]
    }
    if (most < 0.25) continue
    // A body half inside a wall is not hiding.
    if (bodyAt(best).some(([u, v, w]) => world.buildingAt(u, w, v))) continue
    const seen = exposure(grid, around, best)
    if (seen.share >= wanted) natural.push({ ...best, share: seen.share })
    else if (plantable) pockets.push({ ...best, ...seen, align: yaw })
  }
  return { natural, pockets }
}

const { Batch } = await world.load('engine/build.js'),
  { hideCover } = await world.load('gameplay/hideCover.js')

// The survey of one piece alone, drawn as the game draws it.
function drawn(piece, frame) {
  const batch = new Batch({ shrubs: [], contacts: { box() {} } })
  hideCover(batch, world.ground, [piece])
  const snap = (v, from) => from + Math.floor((v - 7 - from) / 0.5) * 0.5
  const local = { x0: snap(piece.x, frame.x0), z0: snap(piece.z, frame.z0), n: 28, y0: frame.y0 }
  return readArea(encodeArea(surveyTriangles(batch.p.slice(0, batch.count * 3), local), local))
}

// The share of viewpoints from which the pocket beside a piece is out of sight,
// with the piece standing there.
function proof({ grid, views }, frame, piece) {
  const [x, z, yaw] = piece.pocket
  const hider = { x, y: world.ground(x, z), z, yaw, crouch: true },
    points = bodyAt(hider),
    own = drawn(piece, frame),
    around = inRange(views, x, z)
  let hidden = 0
  for (const view of around) {
    const eye = [view.x, view.y + 1.69, view.z]
    if (!points.some((p) => clearRay(own, eye, p, true) && clearRay(grid, eye, p, true))) hidden++
  }
  return around.length ? hidden / around.length : 0
}

/** Greedily choose points at least 8 m apart. */
function spread(list, taken = []) {
  const out = []
  for (const p of list)
    if ([...taken, ...out].every((q) => Math.hypot(p.x - q.x, p.z - q.z) >= rules.clearances.pockets)) out.push(p)
  return out
}

// A straight run is the plainest thing to plant, then a corner, then a bay.
const plainness = { bar: 0.08, ell: 0.04, bay: 0 }

function propose(area, others, kept) {
  let clock = Date.now()
  const lap = (what) => {
    console.log(area.id, what, ((Date.now() - clock) / 1000).toFixed(1) + ' s')
    clock = Date.now()
  }
  const studied = study(area)
  lap('surveyed')
  const legal = legalGround(area)
  const { natural, pockets } = survey(area, studied, legal)
  lap(`found ${pockets.length} pockets`)
  const already = spread(natural.sort((a, b) => b.share - a.share))
  const taken = (x, z) => already.some((q) => Math.hypot(x - q.x, z - q.z) < rules.clearances.pockets)
  const options = []
  for (const pocket of pockets) {
    if (taken(pocket.x, pocket.z)) continue
    // The best few of each family that would do it here.
    const count = {}
    for (const { share, ...piece } of fits(pocket, pocket.align, legal))
      if ((count[piece.kind] = (count[piece.kind] ?? 0) + 1) <= 6) options.push({ share, bare: pocket.share, piece })
  }
  lap(`${options.length} straight runs would do`)
  for (const o of nooks(area, studied, legal)) if (!taken(...o.piece.pocket)) options.push(o)
  lap(`${options.length} with corners and bays`)

  const chosen = [...kept],
    used = kept.reduce((n, p) => ((n[p.kind] = (n[p.kind] ?? 0) + 1), n), {}),
    refused = {},
    refuse = (why) => (refused[why] = (refused[why] ?? 0) + 1)
  const value = (o) =>
    o.share + plainness[o.piece.shape] + Math.min(0.3, o.bare) * 0.15 + hash(o.piece.x, o.piece.z, o.piece.kind.length) * 0.08
  options.sort((a, b) => value(b) - value(a))
  // Round by round, each family takes its best remaining place.
  const queues = Object.keys(rules.families).map((kind) => ({ kind, list: options.filter((o) => o.piece.kind === kind), at: 0 }))
  const most = { hedge: 0.4, shrubs: 0.3, planter: 0.3, screen: 0.22 }
  let open = true
  while (open && chosen.length < quota) {
    open = false
    queues.sort((a, b) => (used[a.kind] ?? 0) / most[a.kind] - (used[b.kind] ?? 0) / most[b.kind])
    for (const queue of queues) {
      if ((used[queue.kind] ?? 0) >= Math.ceil(most[queue.kind] * quota)) continue
      let placed
      while (!placed && queue.at < queue.list.length) {
        const { piece } = queue.list[queue.at++]
        const [px, pz] = piece.pocket
        const everyone = [...others, ...chosen]
        if (everyone.some((p) => Math.hypot(p.pocket[0] - px, p.pocket[1] - pz) < rules.clearances.pockets)) continue
        const nearby = everyone.filter((p) => Math.hypot(p.x - piece.x, p.z - piece.z) < 45)
        const number = 1 + Math.max(0, ...chosen.map((p) => +p.id.split('-')[1]))
        const candidate = { id: area.id + '-' + number, area: area.id, ...piece }
        if (rules.crowding([...nearby, candidate]).some((why) => why.includes(candidate.id)) && refuse('crowded')) continue
        const rule = judge(candidate, true)
        if (rule.length && refuse(rule[0])) continue
        if (onRoute(candidate) && refuse('on a route')) continue
        const fault = built(candidate)
        if (fault.length && refuse(fault[0])) continue
        if (clipping(studied.grid, candidate) > 0.1 && refuse('grows into something')) continue
        if (!checks.keepsWays(studied.reach, chosen, candidate) && refuse('cuts a way')) continue
        if (proof(studied, frames[chosenAreas.indexOf(area)], candidate) < proved && refuse('seen past as drawn')) continue
        placed = candidate
      }
      if (!placed) continue
      chosen.push(placed)
      used[placed.kind] = (used[placed.kind] ?? 0) + 1
      open = true
      break
    }
  }
  lap('placed')
  if (args.includes('--why')) console.log(refused)
  const shapes = chosen.reduce((n, p) => ((n[p.shape] = (n[p.shape] ?? 0) + 1), n), {})
  console.log(area.id, { alreadyHidden: already.length, pieces: chosen.length, ...used, ...shapes })
  return chosen
}

async function judgeAll(pieces) {
  let faults = 0
  const report = (piece, why) => {
    faults++
    console.log(piece, why)
  }
  for (const area of chosenAreas) {
    const { reach, grid } = study(area),
      own = pieces.filter((p) => p.area === area.id)
    for (const piece of own) {
      if (clipping(grid, piece) > 0.1) report(piece.id, 'grows into something')
      for (const why of [...judge(piece), ...built(piece)]) report(piece.id, why)
      if (onRoute(piece)) report(piece.id, 'on a direction route')
      if (!checks.keepsWays(reach, own.filter((p) => p !== piece), piece)) report(piece.id, 'cuts off walkable ground')
    }
  }
  for (const why of rules.crowding(pieces)) report('', why)
  // Campus walkers choose their routes from what is solid.
  const walking = async (w) => {
    const { walkingRoutes } = await w.load('gameplay/walkers.js')
    return walkingRoutes(w.data, w.ground, w.wet, w.buildingAt)
  }
  const bare = JSON.stringify(await walking(world))
  const full = await loadWorld()
  try {
    const now = JSON.stringify(await walking(full))
    if (now !== bare) report('walkers', 'routes changed')
    for (const piece of pieces)
      if (full.blocked(piece.pocket[0], piece.pocket[1])) report(piece.id, 'pocket cannot be stood in')
    console.log(`${pieces.length} pieces, ${JSON.parse(now).length} walker routes unchanged: ${now === bare}, ${faults} faults`)
  } finally {
    await full.close()
  }
  return faults
}

try {
  const current = JSON.parse(await readFile(file, 'utf8')).pieces
  if (args.includes('--check')) process.exitCode = (await judgeAll(current)) ? 1 : 0
  else {
    const rest = named.length ? current.filter((p) => !named.includes(p.area)) : [],
      chosen = []
    for (const area of chosenAreas)
      chosen.push(...propose(area, [...rest, ...chosen], more ? current.filter((p) => p.area === area.id) : []))
    const out = apart ? chosen : [...rest, ...chosen]
    await writeFile(apart ?? file, '{"pieces":[\n' + out.map((p) => JSON.stringify(p)).join(',\n') + '\n]}\n')
    console.log(apart ?? 'src/gameplay/hideCover.json', out.length, 'pieces')
  }
} finally {
  await world.close()
}
