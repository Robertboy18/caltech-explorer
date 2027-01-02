import { stops } from './routes'

// Caltech's 2024 Self-Guided Walking Tour, in booklet order. Page numbers
// refer to PDF spreads. Fleming represents the four South Houses, North
// Mudd represents both Mudd labs. Use route keys, never directory offsets.
export const guide = 'https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf'
const entries = [
  ['beckman', 3, 'Count the 32 tapered columns around the auditorium. Its hanging lights were designed to resemble atoms.'],
  ['beckman-institute', 4, 'Arnold Beckman invented the pH meter. Look through the water at the Gene Pool to find the tiled double helix. In Glanville Courtyard, the fountain takes the shape of a polyhedron.'],
  ['resnick', 4, 'Behind the sweep of glass, a timber frame connects the floors. The center opened in 2024.'],
  ['broad', 4, 'The façade pairs embossed stainless steel with travertine, a type of limestone.'],
  ['chen', 5, 'Researchers here study how the brain works and what changes with aging and disease.'],
  ['building-093', 5, 'Nanofabrication students work below the basement of Moore Lab, where vibrations are especially faint.'],
  ['bechtel', 5, 'Bechtel opened in 2018. Undergraduates from all four years share the residence with faculty and graduate mentors.'],
  ['cms', 5, 'Researchers here use computation to study subjects as different as quantum systems and economic markets.'],
  ['red-door', 6, 'The center opened in 2019. Look northeast for Lee F. Browne Dining Hall, the other dining stop on this stretch of the walk.'],
  ['jorgensen', 6, 'The Liquid Sunlight Alliance has worked here on turning sunlight, water and gases from the air into liquid fuel.'],
  ['building-078', 6, 'Medical engineers at Keck design implants and ways to see inside the body without surgery.'],
  ['building-031', 6, 'Parsons-Gates began as a chemistry laboratory in 1917. Across the lawn, Dabney Hall dates to 1927.'],
  ['schlinger', 7, 'Across San Pasqual Walk, the figures on the bridge between Church and Crellin are the work of sculptor Alexander Stirling Calder.'],
  ['building-023', 7, 'Clair Patterson traced widespread lead contamination at North Mudd. His work helped make the case for removing lead from gasoline.'],
  ['building-024', 8, 'Under the white dome, a solar telescope once intended for George Ellery Hale now brings daylight deep into the building.'],
  ['cahill', 8, 'The architects chose terra-cotta panels to connect this 2009 building to the colors of the historic campus.'],
  ['hall', 9, 'George Baker created Water Forms for Caltech’s centennial in 1991. The sculpture sits in the nearby reflecting pool.'],
  ['turtle-pond', 9, 'The garden occupies the site of Pasadena Hall, built in 1910 and later renamed Throop Hall. An earthquake cracked its façade in 1971.'],
  ['guggenheim', 9, 'The planes carved beside the entrance are Douglas World Cruisers. Two of these seaplanes flew around the world.'],
  ['fleming', 10, 'Oxford residences inspired the South Houses. Gordon Kaufmann designed the column tops to depict scientists, athletes and musicians.'],
  ['athenaeum', 10, 'The club held its first formal dinner in 1931 in honor of Albert Einstein, who was visiting with his wife Elsa.'],
]
export const tourStops = new Map(entries.map(([slug, page, note], i) =>
  [slug, { number: i + 1, page, note }]))
export const tourKey = (place) => place?.slug || stops[place?.i]

const name = 'caltech_walk_v1'
const visited = new Set()
function write(maxAge) {
  try {
    document.cookie = name + '=' + [...visited].join('.') +
      '; Path=' + new URL('.', location.href).pathname + '; SameSite=Lax; Max-Age=' + maxAge
  } catch { /* Private browsing can restrict cookies. Keep the in-memory set. */ }
}
let observed
function refresh() {
  try {
    const saved = document.cookie.split(/;\s*/).find(c => c.startsWith(name + '='))
    if (observed === saved) return
    observed = saved
    visited.clear()
    for (const slug of saved?.slice(name.length + 1).split('.') || [])
      if (tourStops.has(slug)) visited.add(slug)
  } catch { /* Cookies unavailable. */ }
}
refresh()
if (typeof window !== 'undefined') window.addEventListener('focus', refresh)

export function recordVisit(slug) {
  if (!tourStops.has(slug)) return
  refresh()
  if (visited.has(slug)) return
  visited.add(slug)
  write(180 * 86400)
}
export function resetTourProgress() {
  visited.clear()
  write(0)
  observed = undefined
}
export const hasVisited = slug => visited.has(slug)
export const visitCount = () => visited.size
export const suggestedStop = () => entries.find(([key]) => !visited.has(key))?.[0]
