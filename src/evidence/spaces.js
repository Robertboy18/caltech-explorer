import { buildingSpaces, spaceKey } from '../buildingSpaces'

// Match the stable scene IDs, never the order of a translated title.
// See docs/bechtel-residence.md and docs/hameetman-center.md for scope.
const photos = 'Based on photographs'
const plan = 'Representative suite · sample plan'
const club = 'Representative layout · shared photo'
const sources = {
  '014-1': [photos, 'kitchen laundry'],
  '014-2': ['Grouped amenities · resident description', 'games laundry kitchens'],
  '014-3': ['Illustrative layout · residence description', 'study kitchen'],
  '014-4': ['Representative bedroom · photograph'],
  '014-5': [plan, '4 bedroom suite'],
  '014-6': [plan, '6 bedroom suite'],
  '014-7': [plan, '8 bedroom suite'],
  '014-8': [plan, '12 bedroom suite'],
  '051-1': [photos, 'bookstore'],
  '051-2': [photos],
  '051-3': [photos],
  '051-4': ['Illustrative shell · use documented only', 'club room 1'],
  '051-5': [club],
  '051-6': [club],
  '051-7': [club],
  '051-8': [photos, 'music room R206'],
  '051-9': [photos],
}

export function additionalSpaces(code) {
  return (buildingSpaces[code] ?? []).slice(1).map((title, i) => {
    const key = spaceKey(code, i + 1)
    const [evidence, aliases] = sources[key] ?? ['Evidence pending review']
    return { key, title, evidence, aliases, view: '#inside-' + key }
  })
}
