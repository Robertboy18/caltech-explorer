// Print the same IDs, names, room types and source counts used by the I menu.
// The CSV is a local research aid. Regenerate it against any checkout.
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
const vite = await createServer({
  // Keep the same ?catalog transform as the browser, without loading local credentials.
  envFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
})
try {
  const load = (name) => vite.ssrLoadModule('/src/' + name + '.js')
  const { catalog, entryVisit } = await load('interiors/interiors')
  const { broadSite } = await load('world/broad/broadCafe')
  const { placeBuilding } = await load('world/kit/foundations')
  const { waterEdges } = await load('gameplay/water')
  const { directory, searchAliases } = await load('map/directory')
  const { namedRoom } = await load('interiors/campusRooms')
  const { photoCount, photoKey, roomEvidence } = await load('map/photoCatalog')
  const { grid } = await vite.ssrLoadModule('/tests/terrainFixture.js')
  const read = (file) => JSON.parse(readFileSync('public/data/' + file + '.json', 'utf8'))
  const data = read('campus')
  broadSite(data)
  for (const b of data.buildings) placeBuilding(b, grid.elevation)
  const visits = directory(read('landmarks'), data.buildings, waterEdges(data))
  const rooms = catalog(data.roomFootprints, visits)
  const row = (fields) =>
    console.log(fields.map((s) => '"' + String(s ?? '').replaceAll('"', '""') + '"').join(','))
  row(['ID', 'Code', 'Name', 'Other names and search terms', 'Room', 'Model', 'Photo key', 'Images'])
  for (const item of rooms) {
    const visit = entryVisit(visits, item)
    const aliases = new Set(
      [visit?.name, visit?.indexName, visit?.short, searchAliases(item.code)].filter(
        (name) => name && !item.name.startsWith(name),
      ),
    )
    const count = photoCount(item)
    row([
      '#' + item.id,
      item.code,
      item.name,
      [...aliases].join(' | '),
      namedRoom(photoKey(item)) ?? item.type,
      roomEvidence(item),
      count ? photoKey(item) : '',
      count,
    ])
  }
} finally {
  await vite.close()
}
