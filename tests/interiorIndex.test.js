import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { expect, test } from 'vitest'
import photos from '../src/map/interiorPhotos.json'

test('the standalone interior CSV reads the same photo catalogue as the browser', async () => {
  const { stdout } = await promisify(execFile)(process.execPath, ['scripts/interior-index.mjs'])
  const [header, ...records] = stdout.trimEnd().split(/\r?\n/)
  expect(header).toContain('"Photo key","Images"')
  expect(records).toHaveLength(889)
  const actual = records.flatMap((row) => {
    const found = row.match(/,"([^"]+)","(\d+)"$/)
    return found ? [[found[1], Number(found[2])]] : []
  })
  const placed = Object.entries(photos).filter(([key]) => key !== 'unplaced')
  expect(actual).toHaveLength(placed.length)
  for (const [code, groups] of placed) {
    const count = groups.filter((g) => !g.related).reduce((n, g) => n + g.photos.length, 0)
    expect(actual).toContainEqual([code, count])
  }
  expect(stdout).not.toMatch(/https?:\/\//)
}, 30000)
