// node scripts/compare-realism.mjs <before> <after>
// Compare local traces only. No reference images or profiles are uploaded.
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {isDeepStrictEqual} from 'node:util'

const names = process.argv.slice(2)
if (names.length !== 2 || names.some(n => !/^[\w-][\w.-]*$/.test(n)))
  throw Error('Supply two run names from .cache/realism')
const read = (name, key) => readFile(resolve('.cache/realism', name, key+'.json'), 'utf8').then(JSON.parse)
async function optional(name, key) {
  try { return await read(name,key) }
  catch (e) { if (e.code !== 'ENOENT') throw e }
}
const [before,after] = await Promise.all(names.map(async name => ({
  ...await read(name,'metrics'),
  geometry: await optional(name,'geometry'),
  longFlight: await optional(name,'flight'),
})))
for (const k of ['viewport','quality','day','nightTime','device','browser','gpu','size'])
  if (!isDeepStrictEqual(before[k],after[k])) throw Error('Mismatched '+k)
for (const run of [before,after]) {
  if (!run.warm || run.errors.length) throw Error('Missing timing run or browser error')
  if (run.quality !== 'auto' && run.warm.effectiveQuality && run.quality !== run.warm.effectiveQuality)
    throw Error('Manual quality changed')
}
const round = n => Number.isFinite(n) ? Math.round(n*10)/10 : '–'
const percentile = (a,p) => a.toSorted((a,b)=>a-b)[Math.floor((a.length-1)*p)]
function row(label, value) {
  console.log('| '+[label, round(value(before)), round(value(after))].join(' | ')+' |')
}
console.log([before.device, before.browser, before.gpu, before.quality,
  before.viewport.width+'×'+before.viewport.height, before.day].join(' · ')+'\n')
console.log('| Metric | '+names.join(' | ')+' |\n|---|---:|---:|')
row('Cold ready, ms',m=>m.cold.ready)
row('Warm ready, ms',m=>m.warm.ready)
row('Longest recorded startup task, ms',m=>Math.max(...m.cold.longTasks??[]))
row('Cold resource transfer, kB',m=>m.cold.bytes/1000)
row('Warm resource transfer, kB',m=>m.warm.bytes/1000)
row('Attached geometry, MB',m=>m.geometry?.used/1e6)
row('Retained JS heap after visits, MB',m=>m.heapAfter?.usedSize/1e6)
row('Retained backing after visits, MB',m=>m.heapAfter?.backingStorageSize/1e6)
row('New textures after visits',m=>m.transitions.at(-1).textures - m.before.textures)
row('New geometries after visits',m=>m.transitions.at(-1).geometries - m.before.geometries)
for (const action of ['entry','exit']) {
  row(action+' median, ms',m=>percentile(m[action+'Ms']??[],.5))
  row(action+' max, ms',m=>Math.max(...m[action+'Ms']??[]))
}
for (const action of ['bike','turn','flight','indoor','night']) {
  const a = before[action], b = after[action]
  if (a.frames !== b.frames) throw Error('Mismatched frames in '+action)
  for (const metric of ['p50','p95','p99','over50','over100','cpu95','gpu95','draws','triangles'])
    row(action+' '+metric,m=>m[action][metric])
}
if (before.longFlight && after.longFlight) {
  for (const k of ['path','turn']) {
    const deltas = m => m.longFlight[k].slice(1).map(([t],i) => t - m.longFlight[k][i][0])
    if (deltas(before).length !== deltas(after).length) throw Error('Mismatched flight path length')
    row('Long flight '+k+' p95, ms',m=>percentile(deltas(m),.95))
    row('Long flight '+k+' max, ms',m=>Math.max(...deltas(m)))
    row('Long flight '+k+' frames over 50 ms',m=>deltas(m).filter(v=>v>50).length)
  }
}
