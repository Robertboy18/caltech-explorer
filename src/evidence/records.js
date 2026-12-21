import ledger from '../../docs/exterior-ledger.md?raw'
import { photoCount, photoSubjects } from '../photoCatalog'
import { searchAliases } from '../directory'
import { parseView } from '../viewPose'
import { inside } from '../polygons'

const words = (label) =>
  label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

// The ledger is generated from the survey *before* scenery and café
// polygons are merged. Its zero-based index is not an interior link ID.
export function modelIndex(survey, interiors) {
  const records = []
  for (const line of ledger.split(/\r?\n/)) {
    if (!/^\| \d/.test(line)) continue
    const [code, location, heights, references, note] = line.slice(2, -2).split(' | ')
    const [, name, view, number] = location.match(/^\[(.*)\]\(.*?(#at=[^)]*)\) · (\d+)$/)
    const raw = Number(number)
    const building = survey[raw]
    if (code !== String(building.cat || building.code) || !parseView(view))
      throw Error('Check exterior record ' + code + '/' + number)
    const links = Array.from(
      references.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g),
      ([, label, url]) => ({ label, url }),
    )
    const [model, observation] = heights.split(' / ')
    const peak = observation === '—' ? undefined : observation.split(' ')[0]
    const photo = links.some((link) => link.label === 'Photo')
    const rooms = interiors.filter(
      (room) =>
        room.code === code &&
        photoCount(room) &&
        (room.rings ? room.rings[0] === building.p : room.visit && code === '077'),
    )
    const key = words(
      [name, searchAliases(code), ...rooms.flatMap((r) => [r.name, r.type, photoSubjects(r)])].join(
        ' ',
      ),
    )
    records.push({ name, code, raw, building, view, model, peak, note, links, photo, rooms, key })
  }
  const summary = {
    buildings: records.length,
    codes: new Set(records.map((r) => r.code)).size,
    returns: records.filter((r) => r.peak).length,
    photos: records.filter((r) => r.photo).length,
    rooms: records.reduce((total, r) => total + r.rooms.length, 0),
  }
  return { records, summary }
}

export const filters = {
  all: ['All buildings', () => true],
  rooms: ['Interior photos', (r) => r.rooms.length > 0],
  photos: ['Facilities photo link', (r) => r.photo],
  'missing-photo': ['No Facilities photo', (r) => !r.photo],
  'missing-roof': ['No roof sample', (r) => !r.peak],
}
export function matchRecords(rows, text, key) {
  const query = words(text)
  const code = /^\d+[a-z]?$/.test(query)
  return rows.filter(
    (r) =>
      filters[key][1](r) &&
      (code
        ? r.code.toLowerCase().replace(/^0+/, '') === query.replace(/^0+/, '')
        : r.key.includes(query)),
  )
}

export function nearestFootprint(rows, x, z, radius) {
  let nearest
  for (const row of rows) {
    const {
      bounds: [l, t, r, b],
      p,
      holes,
    } = row.building
    const gap = Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - z, 0, z - b))
    if (gap > radius) continue
    if (inside(p, x, z) && !holes.some((ring) => inside(ring, x, z))) return row
    for (let i = 0; i < p.length; i++) {
      const [u, v] = p[i],
        [a, c] = p[(i + 1) % p.length],
        dx = a - u,
        dz = c - v
      const q = Math.min(1, Math.max(0, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)))
      const d = Math.hypot(x - u - q * dx, z - v - q * dz)
      if (d < radius) {
        radius = d
        nearest = row
      }
    }
  }
  return nearest
}
