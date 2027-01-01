import galleries from './interiorPhotos.json?catalog'
import { namedRoom } from '../interiors/campusRooms'
import { roomKey as photoKey } from '../interiors/roomKey'

export { photoKey }

// Context images do not unlock a room
// or match a search for a different space in the building.
export function photoGroups(item, related = false) {
  const key = photoKey(item)
  if (!key || key === 'unplaced') return []
  return galleries[key]?.filter((group) => !!group.related === related) ?? []
}

export function photoCount(item) {
  return photoGroups(item).reduce((n, g) => n + (g.count ?? g.photos.length), 0)
}

export function photoSubjects(item) {
  return photoGroups(item).map((group) => group.subject).join(' ')
}

// Require references for the specific space, even for shared building numbers.
const special = new Set(['003', '017', '032', '051', '052', 'ramo'])
// Rooms with no reference photos, built so that real doors lead somewhere.
const illustrated = new Set(['053'])
export function hasInterior(item) {
  if (!item) return false
  const key = photoKey(item)
  if (illustrated.has(key)) return true
  if (!photoCount(item)) return false
  return special.has(key) || !!namedRoom(key)
}

export function roomEvidence(item) {
  if (!hasInterior(item)) return 'Exterior only'
  const key = photoKey(item)
  if (illustrated.has(key)) return 'Illustrative interior · no reference photos'
  if (key === 'einstein') return 'Restored suite based on photographs'
  if (key === '047') return 'Historical reconstruction from photographs'
  if (key === '052') return 'Historic dining scene from photographs'
  return 'Based on photographs'
}
