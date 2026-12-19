import galleries from './interiorPhotos.json'
import { namedRoom } from './campusRooms'

export function photoKey({ code, name = '' }) {
  if (code === '077' && /^Ramo/i.test(name)) return 'ramo'
  if (code === '127' && /Tolman/i.test(name)) return
  return code
}

export function photoCount(item) {
  return galleries[photoKey(item)]?.reduce((n, g) => n + g.photos.length, 0) ?? 0
}

export function photoSubjects(item) {
  return galleries[photoKey(item)]?.map((group) => group.subject).join(' ')
}

export function roomEvidence(item) {
  const key = photoKey(item)
  if (key === '052') return 'Historic dining scene'
  if (namedRoom(key) || ['003', '017', '032', '051', 'ramo'].includes(key)) return 'Based on photographs'
  return 'Representative room'
}
