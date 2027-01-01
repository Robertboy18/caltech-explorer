// Survey the solid walls of every hide-and-seek area into rooms/hideSight.json.
// Run after changing campus geometry or natural cover:
//   node scripts/bake-hide-sight.mjs
import { writeFile } from 'node:fs/promises'
import { areas } from '../src/rules/hide.js'
import { surveyWorld } from './hide-grid.mjs'
import { loadWorld, root } from './hide-world.mjs'

const world = await loadWorld()
try {
  const [{ default: cover }, { solidsOf }] = await Promise.all([
    world.load('gameplay/hideCover.json'),
    world.load('gameplay/hideCover.js'),
  ])
  const text = JSON.stringify(surveyWorld(world, areas, { pieces: cover.pieces, solidsOf })) + '\n'
  await writeFile(root + 'rooms/hideSight.json', text)
  console.log('rooms/hideSight.json', (text.length / 1024).toFixed(0), 'kB')
} finally {
  await world.close()
}
