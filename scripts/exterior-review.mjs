// Run from the repository root after the full roof survey. The wide CSV
// includes scenery outside the playable area and is a local research aid.
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const returns = read('.cache/roofs/all.json')
// Verified panoramas tied to a particular frontage. Match the raw polygon
// as well as the number so a detached shed cannot inherit the main view.
const panoramas = {
  '432/155': ['NAqaWCsJoEeVR7GhmoG_kg', 270],
  '433/29': ['Nkbrzk4ahp-RrvuTGGBnhw', 277],
  '434/102': ['19mAY_QBtUryCny_ydWCOQ', 270],
  '122/125': ['lWIdZwNcRBg3fiqIqIGbzQ', 280],
  '123/149': ['_weBb4nNHQSAhTbHDJHXHg', 270],
  '063/32': ['sZAwRBKgIeSzegx-UqgBKQ', 270],
  '039/90': ['XGEbWuYhp6qoLwZqY5Y1cQ', 270],
  '065/10': ['3NwBRMkvDUmiotZ009oM_A', 270],
  '064/91': ['edUIIh4A6dflDRcDVrMRBQ', 270],
  '049/172': ['l13qk6of34w3i05JyPm0zA', 0],
  '021/95': ['ftyTugkXgFLoMbhu_famDQ', 0],
  '018/34': ['tO1hkty9GZNJ3cQbZ-tftQ', 322],
  '085/137': ['3q4sqWy7Ccxqx1Y5tbUdew', 270],
}
const vite = await createServer({
  configFile: false,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
})
try {
  const load = (name) => vite.ssrLoadModule('/src/' + name + '.js')
  const { broadSite } = await load('world/broad/broadCafe')
  const { placeBuilding } = await load('world/kit/foundations')
  const { grid } = await vite.ssrLoadModule('/tests/terrainFixture.js')
  const { latLon, parseView } = await load('app/viewPose')
  const { panelBanks } = await load('world/kit/roofDetails')
  const data = read('public/data/campus.json')
  if (Object.keys(returns).length !== data.buildings.length)
    throw Error('Run roof_survey.py --all on this checkout')
  data.buildings.forEach((o, i) => (o.raw = i))
  broadSite(data)
  const heights = {}
  const rows = []
  for (const o of data.buildings) {
    const [x, z] = placeBuilding(o, grid.elevation)
    const [l, t, r, d] = o.bounds
    const code = o.cat ? String(o.cat) : o.code
    const [grade, level, fraction, p90, count] = returns[o.raw] ?? []
    // Use local grade, not the flattened edge of the playable terrain.
    // Reject sparse, stepped and tree-dominated roofs. Leave all Facilities
    // models and custom garage, carport and clinic geometries alone.
    const height = level - grade
    if (
      !code &&
      !o.groundPlan &&
      o.name !== 'Caltech Postdoc Housing' &&
      count > 80 &&
      fraction >= 0.68 &&
      height >= 2.6 &&
      height < 26 &&
      p90 - level < 1.35
    ) {
      const key = o.bounds.join(',')
      if (key in heights) throw Error('Ambiguous survey extent ' + key)
      heights[key] = +height.toFixed(1)
    }
    const span = Math.max(r - l, d - t),
      yaw = 0.34,
      dist = span * 0.72 + 11
    const alt = Math.min(160, Math.round(o.h + 10 + span * 0.52))
    const route =
      '#at=' +
      [
        Math.round(x - dist * Math.sin(yaw)),
        Math.round(z + dist * Math.cos(yaw)),
        yaw,
        (-Math.atan2(alt - o.h * 0.59, dist)).toFixed(2),
        alt,
        1,
      ].join(',')
    const center = latLon(x, z)
      .map((v) => v.toFixed(6))
      .join(',')
    // Look inward from public roads on the perimeter. A requested
    // position can snap to any nearby panorama, including a side street.
    const [sx, sz, heading] =
      x < -310 && z < 0
        ? [-361, z, 90]
        : x < -185 && z < 190
          ? [-249, z, x < -249 ? 270 : 90]
          : x > 288
            ? [373, z, 270]
            : z < -312
              ? [x, -367, z < -367 ? 0 : 180]
              : z > 138 && z < 240
                ? [x, 196, z < 196 ? 0 : 180]
                : x > 179 && z < 0
                  ? [225, z, x < 225 ? 270 : 90]
                  : [x, d + 9, 0]
    const street = latLon(sx, sz)
      .map((v) => v.toFixed(6))
      .join('%2C')
    const earth =
      'https://earth.google.com/web/@' +
      center +
      ',240a,' +
      Math.round(140 + span * 1.8) +
      'd,35y,0h,0t,0r'
    const matched = panoramas[code + '/' + o.raw]
    const pano =
      'https://www.google.com/maps/@?api=1&map_action=pano&' +
      (matched
        ? 'pano=' + matched[0] + '&heading=' + matched[1]
        : 'viewpoint=' + street + '&heading=' + heading)
    const sim = parseView(route) ? 'https://robertboy18.github.io/caltech-explorer/?photo=1' + route : ''
    rows.push({
      raw: o.raw,
      code,
      name: o.cat
        ? (o.name || 'Catalina') +
          ' · ' +
          o.catalina.address +
          (o.catalina.bays ? ' · ' + o.catalina.bays + ' bays' : '')
        : o.name || '',
      x: Math.round(x),
      z: Math.round(z),
      model: o.h.toFixed(1),
      peak: count ? (level - 231.98 - o.base).toFixed(1) : '',
      fraction,
      count,
      panels: panelBanks(o).length,
      earth,
      pano,
      sim,
    })
  }
  if (process.argv.includes('--heights')) {
    writeFileSync('src/world/city/contextRoofs.json', JSON.stringify(heights, null, 2) + '\n')
  } else {
    const csv = (row) =>
      Object.values(row)
        .map((v) => '"' + String(v ?? '').replaceAll('"', '""') + '"')
        .join(',')
    writeFileSync(
      '.cache/exterior.csv',
      [Object.keys(rows[0]).join(','), ...rows.map(csv)].join('\n') + '\n',
    )
    if (process.argv.includes('--ledger')) {
      const refs = read('.cache/reference/index.json')
      // Hand review is recorded in the last column of the checked-in
      // ledger. Refresh measurements and URLs without overwriting notes.
      const notes = new Map()
      for (const line of readFileSync('docs/exterior-ledger.md', 'utf8').split(/\r?\n/)) {
        if (!/^\| \d/.test(line)) continue
        const [code, building, , , note] = line.slice(2, -2).split(' | ')
        const id = code + '/' + building.split(' · ').at(-1)
        if (notes.has(id) || !note) throw Error('Check exterior note ' + id)
        notes.set(id, note)
      }
      const lines = [
        '# Campus exterior comparisons',
        '',
        'See [review scope and sources](exteriors.md) before interpreting the heights. The two figures are the model datum and dominant lidar return above the modeled base in metres. A dash means insufficient samples. The percentage shows the concentration of returns near the dominant elevation. It does not score accuracy.',
        '',
        'Each row links to the model on the live site, Google Earth, a nearby Street View search and a Caltech Facilities photo when available. Street View may snap to a different block. Photos can show another wing with the same code. A link alone does not indicate a verified view. The model links will show this revision once deployed.',
        '',
        '| Number | Building and footprint | Model / return | References | Exterior detail or limitation |',
        '| --- | --- | --- | --- | --- |',
      ]
      for (const o of rows
        .filter((r) => r.code)
        .sort((a, b) => a.code.localeCompare(b.code) || a.raw - b.raw)) {
        const name = o.name.replaceAll('|', '·').replace(/\s+/g, ' ').trim() || 'Catalina'
        const image = refs[o.code]?.imageurl
        const key = o.code + '/' + o.raw
        const note = notes.get(key)
        if (!note || !o.sim) throw Error('Check exterior row ' + key)
        notes.delete(key)
        const links = [
          '[Earth](' + o.earth + ')',
          (panoramas[key] ? '[Matched view](' : '[Street View](') + o.pano + ')',
        ]
        if (image) links.push('[Photo](' + image + ')')
        lines.push(
          '| ' +
            o.code +
            ' | [' +
            name +
            '](' +
            o.sim +
            ') · ' +
            o.raw +
            ' | ' +
            o.model +
            ' / ' +
            (o.peak ? o.peak + ' (' + Math.round(o.fraction * 100) + '%)' : '—') +
            ' | ' +
            links.join(' · ') +
            ' | ' +
            note +
            ' |',
        )
      }
      if (notes.size) throw Error('Stale exterior rows ' + [...notes.keys()].join(', '))
      writeFileSync('docs/exterior-ledger.md', lines.join('\n') + '\n')
    }
  }
  console.log(
    rows.length,
    'footprints,',
    rows.filter((o) => o.code).length,
    'numbered,',
    rows.filter((o) => o.count).length,
    'with roof returns,',
    Object.keys(heights).length,
    'flat context roofs',
  )
} finally {
  await vite.close()
}
