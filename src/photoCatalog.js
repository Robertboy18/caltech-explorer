import galleries from './interiorPhotos.json'
import { namedRoom } from './campusRooms'
import { roomKey as photoKey } from './roomKey'

export { photoKey }

// Context images remain accessible on the map, but do not unlock a room
// or match a search for a different space in the building.
export function photoGroups(item, related = false) {
  const key = photoKey(item)
  if (!key || key === 'unplaced') return []
  return galleries[key]?.filter((group) => !!group.related === related) ?? []
}

export function photoCount(item) {
  return photoGroups(item).reduce((n, g) => n + g.photos.length, 0)
}

export function photoSubjects(item) {
  return photoGroups(item).map((group) => group.subject).join(' ')
}

// Require references for the specific space, even for shared building numbers.
const special = new Set(['003', '017', '032', '051', '052', 'ramo'])
export function hasInterior(item) {
  if (!item || !photoCount(item)) return false
  const key = photoKey(item)
  return special.has(key) || !!namedRoom(key)
}

export function roomEvidence(item) {
  if (!hasInterior(item)) return 'Exterior only'
  const key = photoKey(item)
  if (key === 'einstein') return 'Restored suite based on photographs'
  if (key === '047') return 'Historical reconstruction from photographs'
  if (key === '052') return 'Historic dining scene from photographs'
  return 'Based on photographs'
}
