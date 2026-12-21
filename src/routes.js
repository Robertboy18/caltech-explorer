// Stable, readable links to tour arrivals. A link always starts outside.
export const stops = [
  'hall',
  'beckman',
  'turtle-pond',
  'ginsburg',
  'olive-walk',
  'aws',
  'resnick',
  'chen',
  'thomas',
  'baxter',
  'braun',
  'fleming',
  'dabney',
  'blacker',
  'ricketts',
  'page',
  'lloyd',
  'venerable',
  'avery',
  'guggenheim',
  'athenaeum',
  'linde',
  'red-door',
  'broad-cafe',
  'browne',
  'brown-gym',
  'pools',
  'mall',
  'north-field',
  'south-field',
  'broad',
  'avery-dining',
  'imss',
  'cms',
  'bridge',
  'cahill',
  'schlinger',
  'jorgensen',
  'beckman-institute',
  'tennis',
  'css',
  'athletics-tennis',
  'sac',
  'bechtel',
  'braun-house',
  'marks',
  'catalina-north',
  'catalina',
  'catalina-south',
  'avery-garden',
  'music-house',
  'tacit',
  'cats-garden',
  'light-tree',
  'pumpkin-drop',
  'bechtel-study',
  'ramo',
  'california-parking',
]
export function stopIndex(hash) {
  const key = hash.slice(1).toLowerCase()
  const aliases = new Map([
    ['innovation', 'imss'],
    ['sustainability', 'resnick'],
    ['rsc', 'resnick'],
    ['bechtel-courtyard', 'bechtel-study'],
    ['betchel', 'bechtel'],
    ['annenberg', 'cms'],
    ['quantum-hoops', 'braun'],
    ['gym', 'braun'],
    ['student-services', 'css'],
    ['athenaeum-courts', 'tennis'],
    ['hameetman', 'red-door'],
    ['cats', 'catalina'],
    ['catalina-central', 'catalina'],
    ['lloyd-lights', 'light-tree'],
  ])
  return stops.indexOf(aliases.get(key) ?? key)
}

// Keep the canopy out of the sight line to the top of the east screen.
export const eventView = [-9, 102]
export function walkStart(i, entry) {
  if (i === 53 || i === 54) return eventView
  // Leave the rear tyre clear of the curb behind the Blacker viewpoint.
  if (entry.code === '060') return [242, 186.5]
  return i === 2 ? [7.7, 103.85] : entry.walk
}
