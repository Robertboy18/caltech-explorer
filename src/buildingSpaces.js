// Indices are permanent share-link and room-server IDs, not floor numbers.
// Keep the original pavilion, east wing and café IDs unchanged.
export const buildingSpaces = {
  '014': [
    'Dining pavilion', 'First floor · Common room', 'Second floor · Lounges',
    'Third floor · Study', 'Single room', 'Four-bedroom suite', 'Six-bedroom suite',
    'Eight-bedroom suite', 'Twelve-bedroom suite',
  ],
  '032': ['Caltech Hall · 9th floor', 'TechHub · First floor'],
  '040': ['Dabney Hall east wing', 'Dabney Library · Reading room', 'Dabney Library · Basement stacks'],
  '046': ['Von Kármán lecture hall', 'CAST · Aerodrome lobby'],
  '051': [
    'Red Door · Café', 'Caltech Store', 'Multipurpose room', 'Conference room',
    'Prayer and meditation', 'Club room 2', 'Club room 3', 'Club room 4',
    'Frautschi rehearsal hall', 'Upper landing',
  ],
  '054': ['Lloyd billiards room', 'Lloyd dining hall'],
  '099': ['Avery dining room', 'Avery House Library'],
}
export function spaceKey(code, index) {
  return index ? code + '-' + index : code
}
const spaces = new Map()
for (const [code, titles] of Object.entries(buildingSpaces)) {
  titles.forEach((title, index) => spaces.set(spaceKey(code, index), { code, index, title }))
}
export const spaceAt = key => spaces.get(key)

export function registerSpaces(roomKeys) {
  for (const [key, space] of spaces) {
    const building = roomKeys.get(space.code)
    if (building && space.index) roomKeys.set(key, building)
  }
}
