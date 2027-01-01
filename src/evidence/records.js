import ledger from '../../docs/exterior-ledger.md?survey'
import roomSubjects from '../map/interiorPhotos.json?subjects'
import { hasInterior } from '../map/photoCatalog'
import { roomKey } from '../interiors/roomKey'
import { searchAliases } from '../map/directory'
import { parseView } from '../app/viewPose'
import { inside } from '../engine/polygons'
import { additionalSpaces } from './spaces'

const words = (label) =>
  label
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export function roomLabel(room) {
  const key = roomKey(room)
  return key === '051' ? 'Red Door Café' : key === 'ramo' ? room.name : room.type
}

// The ledger is generated from the survey *before* scenery and café
// polygons are merged. Its zero-based index is not an interior link ID.
export function modelIndex(survey, interiors) {
  const records = []
  for (const { code, name, view, raw, heights, note } of ledger) {
    const building = survey[raw]
    if (code !== String(building.cat || building.code) || !parseView(view))
      throw Error('Check exterior record ' + code + '/' + raw)
    const [model, observation] = heights.split(' / ')
    const peak = observation === '—' ? undefined : observation.split(' ')[0]
    const rooms = interiors.filter(
      (room) =>
        room.code === code &&
        hasInterior(room) &&
        (room.rings
          ? room.rings[0] === building.p
          : room.variant === 'einstein' || roomKey(room) === 'ramo'),
    )
    const spaces = rooms.some((room) => roomKey(room) === code) ? additionalSpaces(code) : []
    const key = words(
      [
        name,
        searchAliases(code),
        ...rooms.flatMap((r) => [r.name, r.type, roomSubjects[roomKey(r)]]),
        ...spaces.flatMap((s) => [s.view, s.title, s.aliases]),
      ].join(' '),
    )
    records.push({ name, code, raw, building, view, model, peak, note, rooms, spaces, key })
  }
  const summary = {
    buildings: records.length,
    codes: new Set(records.map((r) => r.code)).size,
    returns: records.filter((r) => r.peak).length,
    interiorFootprints: records.filter((r) => r.rooms.length).length,
    spaces: records.reduce((total, r) => total + r.spaces.length, 0),
    rooms: records.reduce((total, r) => total + r.rooms.length, 0),
  }
  summary.destinations = summary.rooms + summary.spaces
  return { records, summary }
}

export const filters = {
  all: ['All buildings', () => true],
  rooms: ['Modeled interiors', (r) => r.rooms.length > 0],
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
