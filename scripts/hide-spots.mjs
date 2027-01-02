// Lists, for every area, where a crouched hider is out of sight from four
// fifths of the ground around, and where a round starts. Writes
// rooms/hideSpots.json. Run after scripts/bake-hide-sight.mjs:
//   node scripts/hide-spots.mjs
// Naming areas only reports them; with --out=file.json it writes those too.
import { readFile, writeFile } from 'node:fs/promises'
import { areas, bearingTo } from '../src/rules/hide.js'
import { bodyAt, readArea, sightOf } from '../src/rules/hideSight.js'
import { surveyWorld } from './hide-grid.mjs'
import { hiddenShare, reachable, readViews, viewRange } from './hide-reach.mjs'
import { loadWorld, root } from './hide-world.mjs'

const enough = 0.8
const named = process.argv.slice(2).filter((a) => !a.startsWith('--')),
  partial = process.argv.find((a) => a.startsWith('--out='))?.slice(6)
const surveyed = areas.filter((a) => !named.length || named.includes(a.id))
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const round = (v, n = 100) => Math.round(v * n) / n

const json = async (name) => JSON.parse(await readFile(root + name, 'utf8'))
const { pieces } = await json('src/gameplay/hideCover.json')

async function tools(world) {
  const rules = await world.vite.ssrLoadModule('/scripts/hide-rules.mjs'),
    { staticBlock } = await world.vite.ssrLoadModule('/rooms/playfield.js'),
    { parkingSpots } = await world.load('gameplay/cartStops.js')
  return { rules, staticBlock, parkingSpots, lines: rules.runs(world.data) }
}

// Whether the survey holds anything over a point, between knee and head.
function cluttered(world, { x0, z0, n, y0, index, words }, x, z) {
  const i = Math.floor((x - x0) / 0.5),
    j = Math.floor((z - z0) / 0.5),
    at = index[j * n + i] * 4
  if (!at) return false
  const g = world.ground(x, z)
  for (let y = g + 0.5; y <= g + 1.6; y += 0.15) {
    const k = Math.floor((y - y0) / 0.15)
    if (k >= 0 && k < 64 && ((words[at + (k >> 5)] | words[at + 2 + (k >> 5)]) >>> (k & 31)) & 1) return true
  }
  return false
}

/** The spots of one area, the ones by natural cover first. */
function spotsOf(world, kit, area, survey, cover) {
  const { rules, staticBlock, parkingSpots, lines } = kit
  const views = readViews(area, survey.areas[area.id]),
    reach = reachable(world, area),
    grid = readArea(survey.areas[area.id]),
    // How well a place itself hides: without the server's benefit of the doubt.
    sees = sightOf(survey, { strict: true })
  const own = cover.filter((p) => p.area === area.id)
  const sparse = views.filter((_, i) => i % 5 === 0)
  // A first look from a fifth of the viewpoints, given up as soon as too many
  // of them see in. Most places fail here.
  function glance(hider) {
    const around = sparse.filter((v) => {
      const d = Math.hypot(v.x - hider.x, v.z - hider.z)
      return d >= viewRange[0] && d <= viewRange[1]
    })
    const spare = around.length * (1 - (enough - 0.08))
    let seen = 0
    for (const view of around) if (sees(area.id, view, hider) && ++seen > spare) return 0
    return around.length ? 1 - seen / around.length : 0
  }
  const usable = (x, z) =>
    Math.hypot(x - area.x, z - area.z) <= area.r - 0.5 && reach.has(x, z) && !world.blocked(x, z) &&
    !staticBlock(x, z) && parkingSpots.every(([u, v]) => Math.hypot(x - u, z - v) > 2.3)

  const places = own.map((p) => ({ x: p.pocket[0], z: p.pocket[1], yaws: [p.pocket[2]] }))
  for (const { x, z } of reach.points) {
    // Every other lattice point each way: about 0.7 m apart.
    if ((Math.round(x * 2) + Math.round(z * 2)) % 2) continue
    let near = false
    for (let dx = -1.5; !near && dx <= 1.5; dx += 0.5)
      for (let dz = -1.5; !near && dz <= 1.5; dz += 0.5) near = cluttered(world, grid, x + dx, z + dz)
    if (near) places.push({ x, z, yaws: [] })
  }

  const found = []
  for (const place of places) {
    const x = round(place.x),
      z = round(place.z)
    if (!usable(x, z)) continue
    const y = round(world.ground(x, z))
    const wall = rules.alignments(lines, x, z)[0] ?? 0
    const yaws = [...place.yaws, ...[0, 1, 2, 3, 4, 5, 6, 7].map((q) => wall + (q * Math.PI) / 4)].map((v) =>
      round(Math.atan2(Math.sin(v), Math.cos(v)), 1000),
    )
    let best,
      most = 0
    for (const yaw of yaws) {
      const hider = { x, y, z, yaw, crouch: true }
      // A body half inside a building is not a place to hide.
      if (bodyAt(hider).some(([u, v, w]) => world.buildingAt(u, w, v))) continue
      const share = glance(hider)
      if (share > most) [best, most] = [hider, share]
    }
    if (!best) continue
    const share = hiddenShare(sees, area.id, views, best)
    if (share < enough) continue
    const piece = own.find((p) => Math.hypot(x - p.pocket[0], z - p.pocket[1]) < 2)
    found.push({ x, z, y, yaw: best.yaw, share, piece })
  }

  return { chosen: packed(found), reach, grid }
}

// As many as will fit 8 m apart: one by each piece of cover first, then
// whichever place left crowds out the fewest others.
function packed(found) {
  const chosen = []
  const free = (spot) => chosen.every((o) => apart(o, spot) >= 8)
  for (const spot of found.filter((f) => f.piece).sort((a, b) => b.share - a.share))
    if (free(spot)) chosen.push(spot)
  let left = found.filter(free)
  const crowd = new Map(left.map((a) => [a, left.filter((b) => apart(a, b) < 8).length]))
  while (left.length) {
    const next = left.reduce((a, b) => (crowd.get(b) < crowd.get(a) || (crowd.get(b) === crowd.get(a) && b.share > a.share) ? b : a))
    chosen.push(next)
    const gone = left.filter((spot) => apart(next, spot) < 8)
    left = left.filter((spot) => apart(next, spot) >= 8)
    for (const spot of left) crowd.set(spot, crowd.get(spot) - gone.filter((g) => apart(g, spot) < 8).length)
  }
  return chosen
}

// Open ground where a whole room can stand, and a second such place well off.
function starts(world, kit, area, { reach, grid }, cover) {
  const own = cover.filter((p) => p.area === area.id)
  const open = reach.points.filter(({ x, z }) => {
    if (!Number.isInteger(x) || !Number.isInteger(z) || Math.hypot(x - area.x, z - area.z) > area.r - 8) return false
    if (kit.staticBlock(x, z) || own.some((p) => kit.rules.fromPiece(p, x, z) < 4)) return false
    if (kit.parkingSpots.some(([u, v]) => Math.hypot(x - u, z - v) < 6)) return false
    for (let dx = -2.5; dx <= 2.5; dx += 0.5)
      for (let dz = -2.5; dz <= 2.5; dz += 0.5)
        if (!reach.has(x + dx, z + dz) || cluttered(world, grid, x + dx, z + dz)) return false
    return true
  })
  const middle = (p) => Math.hypot(p.x - area.x, p.z - area.z)
  const gathers = [...open].sort((a, b) => middle(a) - middle(b))
  for (const gather of gathers) {
    const base = open
      .filter((p) => apart(p, gather) >= 27 && apart(p, gather) <= 50)
      .sort((a, b) => Math.abs(apart(a, gather) - 32) + middle(a) * 0.4 - Math.abs(apart(b, gather) - 32) - middle(b) * 0.4)[0]
    if (!base) continue
    // The seeker faces the hiders' start, and they set off away from it.
    const yaw = round(bearingTo(base, gather), 1000)
    return { base: [base.x, base.z, yaw], gather: [gather.x, gather.z, yaw] }
  }
  throw Error('No open start in ' + area.id)
}

// What the campus offers without the new pieces.
const bare = await loadWorld({ pieces: [] })
const before = {}
try {
  const kit = await tools(bare),
    survey = surveyWorld(bare, surveyed)
  for (const area of surveyed) before[area.id] = spotsOf(bare, kit, area, survey, []).chosen.length
} finally {
  await bare.close()
}

const world = await loadWorld()
try {
  const kit = await tools(world),
    survey = await json('rooms/hideSight.json')
  const listed = [],
    report = []
  for (const area of surveyed) {
    const result = spotsOf(world, kit, area, survey, pieces)
    const { base, gather } = starts(world, kit, area, result, pieces)
    const spots = result.chosen.map(({ x, z, y, yaw, piece }, i) => {
      const wall = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([u, v]) => world.buildingAt(x + u, z + v, y + 1))
      return {
        id: `${area.id}-${i + 1}`, x, z, y, yaw,
        kind: piece?.kind ?? (wall ? 'wall' : 'garden'),
        ...(piece && { cover: piece.id }),
      }
    })
    listed.push(
      `"${area.id}":{"base":${JSON.stringify(base)},"gather":${JSON.stringify(gather)},"spots":[\n` +
        spots.map((s) => JSON.stringify(s)).join(',\n') + '\n]}',
    )
    report.push({ area: area.id, before: before[area.id], after: spots.length, byCover: spots.filter((s) => s.cover).length })
  }
  const out = partial ?? (!named.length && root + 'rooms/hideSpots.json')
  if (out) await writeFile(out, '{"areas":{\n' + listed.join(',\n') + '\n}}\n')
  console.table(report)
  console.log('before', report.reduce((n, r) => n + r.before, 0), 'after', report.reduce((n, r) => n + r.after, 0))
} finally {
  await world.close()
}
