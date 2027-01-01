// Reproduce the public list from the same numbered rows and stops as the map.
import { writeFileSync } from 'node:fs'
import { bounds } from '../src/gameplay/geo.js'
import { directory } from '../src/map/directory.js'
import { catsNumber } from '../src/map/housing.js'
import { waterEdges } from '../src/gameplay/water.js'
import { stops } from '../src/map/routes.js'
import data from '../public/data/campus.json' with { type: 'json' }
import points from '../public/data/landmarks.json' with { type: 'json' }
import index from '../public/data/directory.json' with { type: 'json' }

const root = 'https://robertboy18.github.io/caltech-explorer/#'
const buildings = data.buildings.map((b) => ({
  ...b,
  base: 0,
  top: b.h,
  bounds: bounds(b.p),
  cat: catsNumber(bounds(b.p)),
}))
const places = directory(points, buildings, waterEdges(data))
const out = [
  '# Campus directory',
  '',
  'Open any name to visit the simulator. The numbers and grid squares follow the [2026 campus map](' +
    index.url +
    '), page 2. Each row links to an outdoor viewpoint. The check covers map locations and clear arrivals. Building details, elevations and landscape features are approximate.',
  '',
  'Baxter and Ramo share number 77. The underground locations at 57B and 126 have exterior viewpoints. The Housing Shop uses number 135 from the published map and the shop footprints labeled 136 in the Facilities data. Building 10 uses the IMSS office name on Chester Avenue.',
  '',
  'The [Bechtel study terrace](' +
    root +
    'bechtel-study) and [individual Catalina buildings](#catalina-by-number) are also accessible from the map.',
  '',
  '| No. | Visit | Grid |',
  '| --- | --- | --- |',
]
for (const { number, name, grid } of index.entries) {
  const item = places.find((v) => v.indexName === name)
  if (!item) throw new Error('Missing ' + name)
  const target =
    number === '100-120' ? 'catalina-air' : item.slug || stops[item.i]
  out.push(
    '| ' + number + ' | [' + name + '](' + root + target + ') | ' + grid + ' |',
  )
}
out.push('', '## Catalina by number', '', '| No. | Visit |', '| --- | --- |')
for (let code = 100; code <= 120; code++) {
  const item = places.find((o) => +o.code === code)
  out.push(
    '| ' +
      code +
      ' | [' +
      item.name +
      '](' +
      root +
      (item.slug || stops[item.i]) +
      ') |',
  )
}
writeFileSync('docs/directory.md', out.join('\n') + '\n')
