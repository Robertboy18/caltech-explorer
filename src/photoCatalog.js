import galleries from './interiorPhotos.json'
import { namedRoom } from './campusRooms'
import { roomKey as photoKey } from './roomKey'

export { photoKey }

export function photoCount(item) {
  return galleries[photoKey(item)]?.reduce((n, g) => n + g.photos.length, 0) ?? 0
}

export function photoSubjects(item) {
  return galleries[photoKey(item)]?.map((group) => group.subject).join(' ')
}

export function roomEvidence(item) {
  const key = photoKey(item)
  if (key === 'einstein') return 'Restored suite interpretation'
  if (key === '047') return 'Historical reconstruction from photographs'
  if (key === '052') return 'Historic dining scene'
  if (namedRoom(key) || ['003', '017', '032', '051', 'ramo'].includes(key)) return 'Based on photographs'
  return 'Representative room'
}
