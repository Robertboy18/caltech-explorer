import { afterEach, beforeEach, expect, test } from 'vitest'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { audit, reviewDocs } from '../scripts/docs-gardener.mjs'

const first = 'a'.repeat(40)
const next = 'b'.repeat(40)
const files = {
  'README.md': 'Run `npm run build`. The room holds four visitors.',
  'AGENTS.md': '[Room status](ARCHITECTURE.md#room-status)',
  'ARCHITECTURE.md': '## Room status\nCheck `src/room.js` and `node scripts/bake.mjs --rooms`.',
  'package.json': '{"scripts":{"build":"vite build"}}',
  'src/room.js': 'export const capacity = 4',
  'scripts/bake.mjs': 'bakeRooms()',
}

function snapshot(sha, tree) {
  return {
    sha, files: new Set(Object.keys(tree)), read: (path) => tree[path],
    changes(base) {
      expect(base).toBe(first)
      return 'M\tsrc/room.js'
    },
  }
}

const base = snapshot(first, files)
const changed = snapshot(next, { ...files, 'src/room.js': 'export const capacity = 8' })

// A local fixture replaces inference. Neither the model nor Git writes are needed.
function answer(sha) {
  return {
    sha, status: 'complete', checks: [
      { doc: 'AGENTS.md', claim: 'Room status', path: 'ARCHITECTURE.md',
        proof: '## Room status', verdict: 'ok', note: 'The heading exists.' },
      { doc: 'ARCHITECTURE.md', claim: 'src/room.js', path: 'src/room.js',
        proof: 'export const capacity', verdict: 'ok', note: 'The room module stores capacity.' },
      { doc: 'README.md', claim: 'four visitors', path: 'src/room.js',
        proof: sha === first ? 'capacity = 4' : 'capacity = 8',
        verdict: sha === first ? 'ok' : 'drift',
        note: sha === first ? 'Four visitors fit.' : 'Update the limit from four to eight.' },
    ],
  }
}

let cache
beforeEach(() => {
  mkdirSync('.cache', { recursive: true })
  cache = mkdtempSync('.cache/test-gardener-')
})
afterEach(() => rmSync(cache, { recursive: true, force: true }))

test('only the requested tree supplies files, headings, linked tests and package scripts', () => {
  expect(audit(base)).toEqual([])
  const { 'ARCHITECTURE.md': missing, ...withoutMap } = files
  expect(audit(snapshot(next, withoutMap)).join('\n')).toContain('Missing ARCHITECTURE.md')
  const { 'src/room.js': removed, 'scripts/bake.mjs': renamed, ...rest } = files
  const revision = snapshot(next, {
    ...rest, 'package.json': '{"scripts":{"bundle":"vite build"}}',
    'scripts/cook.mjs': renamed, 'src/table.js': removed,
    'ARCHITECTURE.md': missing.replace('Room status', 'Room activity') + ' See `npm test -- tests/room.test.js`.',
  })
  const findings = audit(revision).join('\n')
  for (const item of ['src/room.js', 'scripts/bake.mjs', 'tests/room.test.js',
    'ARCHITECTURE.md#room-status', 'npm run build', 'npm test']) expect(findings).toContain(item)
})

test('a changed commit gets a cited review, while a repeated commit skips review and diff', () => {
  const one = reviewDocs(base, cache, () => answer(first))
  expect(one.sha).toBe(first)
  const two = reviewDocs(changed, cache, (prompt) => {
    expect(prompt).toContain(next)
    expect(prompt).toContain('M\tsrc/room.js')
    return answer(next)
  })
  expect(two.checks.find((check) => check.verdict === 'drift')).toMatchObject({
    doc: 'README.md', path: 'src/room.js', proof: 'capacity = 8',
  })
  const fail = () => { throw Error('unchanged review must not run') }
  expect(reviewDocs({ sha: next, changes: fail, read: fail }, cache, fail)).toEqual({
    sha: next, status: 'unchanged',
  })
  expect(JSON.parse(readFileSync(cache + '/checked.json', 'utf8'))).toEqual(two)
})

test.each([
  ['model error after output', (_, path) => {
    writeFileSync(path, JSON.stringify(answer(next)))
    throw Error('review failed')
  }],
  ['empty response', () => null],
  ['wrong commit', () => answer(first)],
  ['interrupted response', () => ({ ...answer(next), status: 'partial' })],
  ['incomplete coverage', (response) => { response.checks.pop(); return response }],
  ['duplicate coverage', (response) => { response.checks[0] = response.checks[1]; return response }],
  ['uncertain conclusion', (response) => { response.checks[0].verdict = 'unknown'; return response }],
  ['stale evidence', (response) => { response.checks[2].proof = 'capacity = 4'; return response }],
  ['invented quotation', (response) => { response.checks[2].claim = 'five visitors'; return response }],
])('%s preserves the previous successful review and allows a retry', (_, badReview) => {
  reviewDocs(base, cache, () => answer(first))
  const before = readFileSync(cache + '/checked.json', 'utf8')
  expect(() => reviewDocs(changed, cache, (_, path) => badReview(answer(next), path))).toThrow()
  expect(readFileSync(cache + '/checked.json', 'utf8')).toBe(before)
  expect(reviewDocs(changed, cache, () => answer(next)).sha).toBe(next)
})

test('an overlapping review cannot replace or remove another run’s draft', () => {
  reviewDocs(base, cache, () => {
    expect(() => reviewDocs(changed, cache, () => answer(next))).toThrow()
    return answer(first)
  })
  expect(JSON.parse(readFileSync(cache + '/checked.json', 'utf8')).sha).toBe(first)
})

test('a truncated existing checkpoint cannot hide a new review', () => {
  const truncated = JSON.stringify({ sha: next, status: 'partial' })
  writeFileSync(cache + '/checked.json', truncated)
  expect(() => reviewDocs(changed, cache, () => answer(next))).toThrow(/checkpoint/)
  expect(readFileSync(cache + '/checked.json', 'utf8')).toBe(truncated)
})

test.each([
  ['a single null check', (result) => { result.checks = [null] }],
  ['a null in a full list', (result) => { result.checks[2] = null }],
  ['a missing guide', (result) => { result.checks.pop() }],
  ['a repeated guide', (result) => { result.checks[0] = result.checks[1] }],
  ['a missing quote', (result) => { result.checks[1].proof = '  ' }],
  ['a nonexistent path', (result) => { result.checks[1].path = 'src/missing.js' }],
  ['a fabricated claim', (result) => { result.checks[2].claim = 'Eight visitors, no wait.' }],
  ['a fabricated quotation', (result) => { result.checks[2].proof = 'capacity = 72' }],
  ['a false missing guide', (result) => {
    result.findings.push('Missing README.md')
    result.checks.pop()
  }],
  ['a self citation', (result) => { result.checks[2].path = 'README.md' }],
  ['an unknown verdict', (result) => { result.checks[0].verdict = 'pending' }],
])('a saved complete report with %s cannot skip review or become a diff base', (_, corrupt) => {
  const result = reviewDocs(base, cache, () => answer(first))
  corrupt(result)
  const invalid = JSON.stringify(result)
  writeFileSync(cache + '/checked.json', invalid)
  for (const target of [base, changed]) {
    expect(() => reviewDocs(target, cache, () => answer(target.sha))).toThrow(/checkpoint/)
    expect(readFileSync(cache + '/checked.json', 'utf8')).toBe(invalid)
  }
})

test('a missing guide recorded as a finding needs no fabricated check', () => {
  const { 'ARCHITECTURE.md': absent, ...reduced } = files
  const tree = snapshot(first, reduced)
  const reply = answer(first)
  reply.checks.splice(1, 1)
  Object.assign(reply.checks[0], { path: 'README.md', proof: 'four visitors',
    verdict: 'drift', note: 'Link the room status in README instead of the missing map.' })
  expect(reviewDocs(tree, cache, () => reply).findings).toContain('Missing ARCHITECTURE.md')
  expect(reviewDocs(tree, cache, () => { throw Error('unexpected retry') }).status).toBe('unchanged')
})
