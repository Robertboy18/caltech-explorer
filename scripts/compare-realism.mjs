// node scripts/compare-realism.mjs <before> <after>
// Compare local traces only. No reference images or profiles are uploaded.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {actions, comparisonGroups, percentile, frameSample, frameBudget} from './realismTiming.mjs'

const names = process.argv.slice(2)
if (names.length !== 2 || names.some(n => !/^[\w-][\w.-]*$/.test(n)))
  throw Error('Supply two run names from .cache/realism')
const read = (name, key) => readFile(resolve('.cache/realism', name, key+'.json'), 'utf8').then(JSON.parse)
async function optional(name, key) {
  try { return await read(name,key) }
  catch (e) { if (e.code !== 'ENOENT') throw e }
}
const [before,after] = await Promise.all(names.map(async name => {
  const run = {cpuRate: 1, climate: 'fair', ...await read(name,'metrics')}
  // Ignore sidecars from previous uses of this name. Older full runs
  // predate capture flags and can still be compared when available.
  function capture(key) {
    if (run.captured?.[key]) return read(name, key)
    if (!run.captured && run.bike) return optional(name,key)
  }
  run.geometry = await capture('geometry')
  run.longFlight = await capture('flight')
  return run
}))
const round = n => Number.isFinite(n) ? Math.round(n*10)/10 : '–'
const table = []
function row(label, value) {
  table.push('| '+[label, round(value(before)), round(value(after))].join(' | ')+' |')
}
const groups = comparisonGroups(before,after)
console.log([before.device, before.browser, groups[0].left[0].gpu, before.quality, before.climate,
  before.cpuRate === 1 ? 'Native CPU' : before.cpuRate + '× CPU slowdown',
  before.viewport.width+'×'+before.viewport.height, before.day].join(' · ')+'\n')
for (const [idx, run] of [before,after].entries()) if (run.runId)
  console.log(names[idx], run.revision ?? 'archive', run.modified ? '(modified)' : '', run.runId)
row('Cold ready, ms',m=>m.cold.ready)
row('Cold resource transfer, kB',m=>m.cold.bytes/1000)
if (before.cold.programs && after.cold.programs) {
  row('First draw, ms', m => m.cold.phases['end-render'] - m.cold.phases['start-render'])
  row('Programs added to cache during first draw', m => m.cold.programs.firstDraw)
  row('Programs after first draw', m => m.cold.programs.prepared + m.cold.programs.firstDraw)
}
row('Longest recorded startup task, ms',m=>Math.max(0,...m.cold.longTasks??[]))
const blocking = stage => stage.longTasks?.reduce((t,v)=>t+Math.max(0,v-50),0)
row('cold startup time beyond 50 ms per task, ms',m=>blocking(m.cold))
const median = values => percentile(values,.5)
for (const {scene, left, right, movement} of groups) {
  table.push('| **Warm scene** | '+scene+' | '+scene+' |')
  function batch(label, measure) {
    row(label, run => measure(run===before ? left : right))
  }
  function typical(label, measure) {
    batch(label, rows => median(rows.map(measure)))
  }
  batch('Rounds',rows=>rows.length)
  typical('Warm ready median, ms',m=>m.warm.ready)
  typical('Warm resource transfer median, kB',m=>m.warm.bytes/1000)
  typical('Warm blocking median, ms',m=>blocking(m.warm))
  if (!movement) continue
  row('Attached geometry, MB',m=>m.geometry?.used/1e6)
  typical('Retained JS heap after visits median, MB',m=>m.heapAfter?.usedSize/1e6)
  typical('Retained backing after visits median, MB',m=>m.heapAfter?.backingStorageSize/1e6)
  for (const key of ['textures','geometries','programs'])
    batch('Max change in '+key+' after visits',rows=>Math.max(...rows.map(m=>m.transitions?.at(-1)?.[key]-m.before?.[key])))
  for (const action of ['entry','exit']) {
    const samples = rows => rows.flatMap(m=>m[action+'Ms']??[])
    batch(action+' median, ms',rows=>median(samples(rows)))
    batch(action+' max, ms',rows=>Math.max(...samples(rows)))
  }
  for (const key of actions) {
    const raw = [...left,...right].every(m=>m[key].intervals)
    if (raw) {
      const values = new Map([left,right].map(rows=>[rows,rows.flatMap(m=>m[key].intervals)]))
      batch(key+' intervals',rows=>values.get(rows).length)
      for (const q of [50,95,99,100])
        batch(key+' '+(q===100?'max':'p'+q)+', ms',rows=>percentile(values.get(rows),q/100))
      for (const limit of [frameBudget,50,100]) {
        batch(key+' over '+limit+' ms/min',rows=>{
          const times = values.get(rows)
          return 60000*times.filter(v=>v>limit).length/times.reduce((a,b)=>a+b,0)
        })
      }
    } else {
      for (const metric of ['p50','p95','p99','over50','over100'])
        typical(key+' median of round '+metric,m=>m[key][metric])
    }
    for (const metric of ['cpu95','gpu95','draws','triangles'])
      typical(key+' median of round '+metric,m=>m[key][metric])
  }
}
if (before.longFlight && after.longFlight) {
  for (const k of ['path','turn']) {
    if (before.longFlight[k].length !== after.longFlight[k].length)
      throw Error('Mismatched flight path length')
    const traces = new Map([before,after].map(m=>[m,frameSample(m.longFlight[k],k).intervals]))
    const deltas = m => traces.get(m)
    row('Long flight '+k+' p95, ms',m=>percentile(deltas(m),.95))
    row('Long flight '+k+' max, ms',m=>Math.max(...deltas(m)))
    row('Long flight '+k+' frames over 50 ms',m=>deltas(m).filter(v=>v>50).length)
  }
}
console.log('| Metric | '+names.join(' | ')+' |\n|---|---:|---:|')
console.log(table.join('\n'))
