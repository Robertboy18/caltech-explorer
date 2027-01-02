import { afterEach, expect, test } from 'vitest'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const dirs = []
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const start = { ready: 810, bytes: 4000, effectiveQuality: 'high', scene: '#red-door' }
function round(intervals = [8, 8, 8, 8]) {
  const frame = { frames: 5, painted: 5, intervals, p50: 8, p95: Math.max(...intervals), over50: 0, over100: 0 }
  const resources = { textures: 2, geometries: 4, programs: 7 }
  return {
    gpu: 'Metal', size: [1200,740], warm: { ...start },
    bike: frame, turn: frame, flight: frame, indoor: frame, night: frame,
    entryMs: [5,6], exitMs: [6,7], before: resources, transitions: [resources,resources],
  }
}
function base() {
  return { viewport: {width:1200,height:740}, device: 'desktop', quality: 'high', errors: [], cold: {...start} }
}
function compare(...data) {
  mkdirSync('.cache', {recursive:true})
  const dir = mkdtempSync('.cache/test-comparison-')
  dirs.push(dir)
  const names = data.map((value,i) => {
    const path = resolve(dir,'.cache/realism/run'+i)
    mkdirSync(path,{recursive:true})
    writeFileSync(path+'/metrics.json', JSON.stringify(value))
    if (value.longFlight) writeFileSync(path+'/flight.json', JSON.stringify(value.longFlight))
    return 'run'+i
  })
  return spawnSync(process.execPath, [resolve('scripts/compare-realism.mjs'), ...names],
    {cwd:dir,encoding:'utf8'})
}

test('sustained comparisons pool frame intervals and report stalls per minute across unequal rounds', () => {
  const slow = round([8,8,8,88])
  const a = {...base(), rounds:[round(),slow,round()]}
  const b = {...base(), rounds:[round(),round()]}
  const result = compare(a,b)
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toContain('| Rounds | 3 | 2 |')
  expect(result.stdout).toContain('| flight p95, ms | 88 | 8 |')
  expect(result.stdout).toContain('| flight over 50 ms/min | 340.9 | 0 |')
  expect(result.stdout).toContain('| flight intervals | 12 | 8 |')
})

test('legacy sustained runs keep different startup scenes separate and identify summary statistics', () => {
  const old = round()
  delete old.flight.intervals
  const next = structuredClone(old)
  next.warm.scene = '#stargazing'
  const report = {...base(),rounds:[old,next,next]}
  const result = compare(report, report)
  expect(result.status,result.stderr).toBe(0)
  expect(result.stdout).toContain('#stargazing')
  expect(result.stdout).toContain('median of round p95')
  expect(result.stdout).not.toContain('ms/min')
  expect(compare(report,{...report,rounds:[old]}).stderr).toMatch(/Mismatched warm scene/)
})

test('all rounds must match hardware, quality and sampling conditions', () => {
  const a = {...base(),rounds:[round(),round()]}
  for (const [change,error] of [
    [r=>r.rounds[1].gpu='Other',/Mismatched gpu/],
    [r=>r.rounds[1].warm.effectiveQuality='low',/Manual quality changed/],
    [r=>r.cold.effectiveQuality='balanced',/Manual quality changed/],
    [r=>r.rounds[1].flight.frames=3,/Mismatched frames/],
    [r=>r.rounds[1].flight.intervals=[-1,7,7,7],/Invalid intervals/],
    [r=>r.rounds[1].flight.intervals=[16],/Invalid intervals/],
    [r=>r.rounds[1].night=null,/Missing.*night/],
    [r=>r.rounds=[],/Missing timing/],
    [r=>r.errors.push('failed render'),/browser error/],
  ]) {
    const b=structuredClone(a)
    change(b)
    expect(compare(a,b).stderr).toMatch(error)
  }
})

test('a single run remains comparable and startup-only stays separate', () => {
  const a={...base(),...round()}
  expect(compare(a,a).status).toBe(0)
  const startup={...base(), gpu:a.gpu, size:a.size, warm:a.warm}
  expect(compare(startup,startup).status).toBe(0)
  expect(compare(a,startup).stderr).toMatch(/startup-only/)
})

test('weather timing injection and warm reload hit the actual application code', async () => {
  const { pinWeather, reloadStart } = await import('../scripts/realismTiming.mjs')
  const source = readFileSync('src/main.js','utf8')
  expect(pinWeather(source)).toContain('weather.step(qa.weatherAt ?? (')
  expect(() => pinWeather('other()')).toThrow(/weather/)
  const events=[]
  const page = {
    evaluate: (func, hash) => events.push(hash), reload:()=>events.push('reload')
  }
  await reloadStart(page, '#red-door')
  expect(events).toEqual(['#red-door','reload'])
})

test('painted intervals retain sequence and span callbacks that did not draw', async () => {
  const { frameSample } = await import('../scripts/realismTiming.mjs')
  const data = [0,90,102,112,...Array.from({length:16},(_,i)=>120+i*8)]
    .map((t,i)=>[t,5,i === 1 ? 0 : 50,100])
  const sample = frameSample(data, 'flight')
  expect(sample.intervals.slice(0,4)).toEqual([102,10,8,8])
  expect(sample.intervals).toHaveLength(18)
  expect(sample.over100).toBe(1)
  expect(sample.p95).toBe(102)
  expect(() => frameSample(data.slice(0,-1), 'flight')).toThrow(/Too few/)
})

test('a damaged current trace cannot silently fall back to an old summary', () => {
  const a={...base(),scenario:'campus-v2',rounds:[round(),round()]}
  for (const change of [
    sample => delete sample.intervals,
    sample => sample.intervals.fill(0),
    sample => { sample.painted=4 },
    sample => { sample.frames=100; sample.painted=2; sample.intervals=[0] },
  ]) {
    const b=structuredClone(a)
    change(b.rounds[0].flight)
    expect(compare(b,b).stderr).toMatch(/Invalid intervals/)
  }
})

test('long flight spans skipped draws and steady 30 Hz does not count as a hitch', () => {
  const path = [0,92,104,113,...Array.from({length:16},(_,i)=>120+i*8)]
    .map((t,i)=>[t,5,i===1 ? 0 : 20,50])
  const a = {...base(),...round([33.3,33.3,33.4,33.3]),captured:{flight:true},longFlight:{path,turn:path}}
  const out=compare(a,a)
  expect(out.status,out.stderr).toBe(0)
  expect(out.stdout).toContain('| Long flight path max, ms | 104 | 104 |')
  expect(out.stdout).toContain('| Long flight turn frames over 50 ms | 1 | 1 |')
  expect(out.stdout).toContain('| flight over 33.5 ms/min | 0 | 0 |')
})
