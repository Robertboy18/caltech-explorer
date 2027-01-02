import { buildingIndex, inside } from '../gameplay/geo.js'
import { cluster } from './housing.js'
import { courtyardView, streetAddress } from '../world/catalina/catalinaPlan.js'
import index from '../../public/data/directory.json' with { type: 'json' }

const names = [
  'Caltech Hall',
  'Beckman Auditorium',
  'Turtle Pond',
  'Ginsburg',
  'Olive Walk',
  'AWS Quantum',
  'Resnick',
  'Chen',
  'Gates–Thomas',
  'Baxter',
  'Braun Gym',
  'Fleming',
  'Dabney',
  'Blacker',
  'Ricketts',
  'Page',
  'Lloyd',
  'Venerable',
  'Avery',
  'Guggenheim',
  'Athenaeum',
  'Linde',
  'Red Door',
  'Broad Café',
  'Browne Dining',
  'Brown Gym',
  'Pools',
  'Beckman Mall',
  'North Field',
  'South Field',
  'Broad',
  'Avery Dining',
  'IMSS',
  'Annenberg · CMS',
  'Pool bridge',
  'Cahill',
  'Schlinger',
  'Jorgensen',
  'Beckman Institute',
  'Athenaeum tennis',
  'Student Services',
  'Athletics tennis',
  'Student Activities',
  'Bechtel',
  'Braun',
  'Marks',
  'Cats North',
  'Cats Central',
  'Cats South',
  'Avery Garden',
  'Music House',
  'TACIT',
  'Cats Garden',
  'Lloyd lights',
  'Pumpkin drop',
  'Study tables',
  'Ramo',
  'Parking 3',
]
const codes = [
  '032',
  '091',
  '',
  '036',
  '',
  '143',
  '019',
  '018',
  '044',
  '077',
  '003',
  '057',
  '058',
  '060',
  '059',
  '053',
  '054',
  '055',
  '099',
  '045',
  '061',
  '037',
  '051',
  '096C',
  '052',
  '001',
  '',
  '',
  '',
  '',
  '096',
  '',
  '010',
  '016',
  '',
  '017',
  '020',
  '080',
  '074',
  '',
  '086',
  '',
  '057B',
  '014',
  '088',
  '089',
  '116',
  '111',
  '106',
  '',
  '070',
  '067',
  '',
  '',
  '',
  '',
  '077',
  '126',
]

export function matchNumber(search, code) {
  if (!/^\d+[a-z]?$/.test(search)) return null
  return (
    !!code &&
    code.replace(/^0+/, '').toLowerCase() === search.replace(/^0+/, '')
  )
}

// Common spellings and abbreviations used on both the atlas and room list.
export function searchAliases(code) {
  if (code === '033E') return 'Feynman Lecture Hall East Bridge 201'
  if (code === '047') return 'Richard Feynman office chalkboard Downs Lauritsen'
  if (['273','274','275','276'].includes(code)) return 'substation ' + (Number(code)-272)
  if (code === '081') return 'Steele Lab Steel Lab'
  if (code === '080') return 'Earl M Jorgensen Laboratory'
  if (code === '051') return 'Red Door Marketplace Red Door Cafe'
  if (code === '052') return 'Chandler Brown Dining Hall'
  return streetAddress(code)
}

function arrival(b, at, wet) {
  // Stand on the outward normal of a long facade with the view centered on
  // the same wall. A bounding box center may be in a courtyard or next door.
  const edges = b.p
    .map(([x, z], i) => {
      const [X, Z] = b.p[(i + 1) % b.p.length],
        len = Math.hypot(X - x, Z - z)
      return {
        x: (x + X) / 2,
        z: (z + Z) / 2,
        dx: (z - Z) / len,
        dz: (X - x) / len,
        len,
      }
    })
    .sort((a, b) => b.len - a.len)
  for (const dist of [Math.max(10, Math.min(23, b.h * 1.45)), 8, 4, 2]) {
    for (const { x, z, dx, dz, len } of edges) {
      if (len < 0.7) continue
      const a = x + dx * dist,
        c = z + dz * dist
      if (wet(a, c, 1.05) || Math.abs(a) > 493 || c < -574 || c > 560) continue
      if (
        [
          [0, 0],
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([i, j]) => at(a + i, c + j))
      )
        continue
      let clear = true
      for (let i = 1; i < dist; i += 1.5)
        if (at(x + dx * i, z + dz * i)) {
          clear = false
          break
        }
      if (!clear) continue
      const inset = [2, 0.5, 0.05].find((d) =>
        inside(b.p, x - dx * d, z - dz * d),
      )
      if (inset) return { x: x - dx * inset, z: z - dz * inset, walk: [a, c] }
    }
  }
}
export function directory(points, buildings, wet) {
  const list = points.map((l, i) => ({
    ...l,
    i,
    code: codes[i],
    short: names[i],
  }))
  // Candidate approaches test several edges and points along each sightline.
  // Use the same footprint buckets as collision in the finished scene.
  const at = buildingIndex(buildings)
  const parcels = new Map()
  for (const b of buildings) {
    const code = b.cat ? String(b.cat) : b.code
    if (!code || (!b.name && !b.cat) || codes.includes(code)) continue
    const key = code === '127' ? b.name : code
    const [x, z, X, Z] = b.bounds,
      size = (X - x) * (Z - z)
    if (!parcels.has(key) || parcels.get(key).size < size)
      parcels.set(key, { code, b, size })
  }
  for (const { code, b } of parcels.values()) {
    const place = b.cat ? courtyardView(b) : arrival(b, at, wet)
    if (!place) continue
    // The longest walls of Church and Alles face the enclosed biology court.
    // Approach Church from the north and Alles along the western passage.
    if (code === '029')
      Object.assign(place, { walk: [-149, -2], x: -149, z: 15 })
    if (code === '028')
      Object.assign(place, { walk: [-184.65, 29.25], x: -181.5, z: 47 })
    if (code === '043') place.walk = [78, 48]
    // Face the level fanlight doorway from the center of Moore's north court.
    if (code === '093') Object.assign(place, { walk: [55.88, -239.4], x: 55.88, z: -222 })
    if (code === '038') place.walk = [19, 111]
    // Stand clear of the Gates Annex stair rail across the courtyard.
    if (code === '031') place.walk = [-77.585, 35.617]
    // Keep the rear wheel inside the flat lane south of the low screen.
    if (code === '276') place.walk = [-167, 272]
    // Clear the street trees and leave room for both bicycle wheels.
    if (code === '375') place.walk = [-332.13, -327]
    if (code === '090A') place.walk = [287.76, -195.88]
    // Face the steps from the paved bend west of the Wilson marker.
    if (code === '122') Object.assign(place, { walk: [-268.94, -294.11], z: -294.11 })
    // Keep the rear wheel north of the tree on the approach to Dabney Hall.
    if (code === '040') place.walk = [3.48, 72.88]
    // Face the glazed public entrances. The longest wall at 084 is the service yard.
    if (code === '083') Object.assign(place,{walk:[167.79,-21.82],x:167.79,z:-32.8})
    if (code === '084') Object.assign(place,{walk:[218.77,-117.44],x:206.78,z:-117.44})
    const name = b.cat
      ? 'Catalina ' + code + ' · ' + cluster(b.cat)
      : b.name.trim()
    list.push({
      ...place,
      name,
      code,
      h: b.h,
      cat: !!b.cat,
      short: name.split(' | ')[0].slice(0, 21),
      slug:
        'building-' + (name.includes('Tolman') ? 'tolman' : code.toLowerCase()),
      text: b.cat
        ? streetAddress(code)+' · Catalina ' +
          cluster(b.cat) +
          '. Caltech numbers the graduate housing complex from 100 to 120.'
        : '',
      url: index.url,
    })
  }
  for (const l of list) {
    if (l.code === '060') l.walk = [241.73, 186.16]
    // Face the track with the bicycle clear of the bench behind it.
    if (l.short === 'South Field') l.walk = [-119, 462.4]
    if(l.i>=46 && l.i<=48){
      const club=buildings.find(b=>b.cat===Number(l.code))
      if(club)Object.assign(l,courtyardView(club))
    }
    const row = index.entries.find(({ number, name }) =>
      number === '100-120'
        ? l.cat
        : matchNumber(number.toLowerCase(), l.code) &&
          (number !== '127' || !l.name.includes('Tolman')) &&
          (number !== '77' || name.startsWith(l.short)),
    )
    if (!row) continue
    l.indexName = row.name
    l.grid = row.grid
    if (!l.text)
      l.text =
        row.name === l.name
          ? 'See Caltech’s directory for the official map.'
          : row.name
    if (l.slug === 'building-043') {
      l.url = 'https://www.caltech.edu/map/landmark_ajax/360/campus/details'
      l.text =
        'Sherman Fairchild Library serves students in engineering and applied science. The east path follows the edge of a sloping lawn.'
    }
    if (l.slug === 'building-038') {
      l.url = 'https://www.caltech.edu/map/landmark_ajax/344/campus/details'
      l.text =
        'Researchers here study how stars make heavier elements. W. K. Kellogg gave the laboratory to Caltech.'
    }
    if (l.slug === 'building-121')
      l.url = 'https://www.caltech.edu/map/landmark_ajax/395/campus/details'
  }
  return list
}
