// Run from the project root. The same Vite transforms feed the player index.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'vite'

const read = (path) => JSON.parse(readFileSync(path, 'utf8'))
const output = '.cache/realism/campus-coverage.json'
const input = process.argv[2]
if (process.argv.length > 4 || (input && resolve(input) === resolve(output)))
  throw Error('Usage: node scripts/campus-coverage.mjs [private-reviews.json]')
const reviews = input ? read(input) : {}
if (!reviews || Array.isArray(reviews) || typeof reviews !== 'object')
  throw Error('Expected a JSON object keyed by feature ID')
const vite = await createServer({
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
})
try {
  const { campusCoverage } = await vite.ssrLoadModule('/src/evidence/inventory.js')
  const { grid } = await vite.ssrLoadModule('/tests/terrainFixture.js')
  const report = campusCoverage(read('public/data/campus.json'), read('public/data/landmarks.json'), grid, reviews)
  mkdirSync('.cache/realism', { recursive: true })
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n')
  console.log(output)
  console.table(report.summary)
  console.table(report.status)
} finally {
  await vite.close()
}
