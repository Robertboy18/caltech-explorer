import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

// scripts/realism.mjs times the build by inserting marks before these lines.
// A line it no longer finds drops its mark without saying so.
test('the profiling marks around furniture sharing still find their lines', () => {
  const script = readFileSync('scripts/realism.mjs', 'utf8'),
    build = readFileSync('src/engine/build.js', 'utf8')
  const lines = [...script.matchAll(/\['decor-(?:pack|share)', '([^']+)'\]/g)].map((m) => m[1])
  expect(lines.filter((line) => line.includes('cornerBatches') && build.includes(line))).toHaveLength(1)
  // The line after sharing is marked as ready, not as another start.
  const [, needle] = script.match(/\[code\.includes\('([^']+)'\) \? 'decor-ready'/)
  expect(build).toContain(needle)
})
