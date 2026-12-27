// Only used by the instrumented preview and its local report reader.
import { isDeepStrictEqual } from 'node:util'

export function pinWeather(code) {
  const step = /weather\.step\((social\?\.connected \? social\.now\(\) : now|now),/g
  if ([...code.matchAll(step)].length !== 1) throw Error('Missing or ambiguous weather timing hook')
  return code.replace(step, 'weather.step(qa.weatherAt ?? ($1),')
}

export async function reloadStart(page, hash) {
  // bench() finishes on the night sky. Replace the fragment without running
  // a second tour or letting stargazing settings leak into the next reload.
  await page.evaluate(hash => history.replaceState(history.state, '', location.pathname + location.search + hash), hash)
  await page.reload()
}

export function percent(values, p) {
  return values.toSorted((a, b) => a - b)[Math.ceil(values.length * p) - 1]
}

// Allow for timer precision at a steady 30 Hz (33.3–33.4 ms).
export const frameBudget = 33.5

export function frameSample(data, key) {
  const frames = data.length
  const painted = data.filter((x) => x[2] > 0)
  if (frames < 2 || painted.length < 0.95 * frames)
    throw Error('Too few active frames in ' + key + ': ' + painted.length)
  const gpu = painted.filter((x) => x[4] > 0).map((x) => x[4])
  // Canvas reuse is part of the delay until the next visible frame.
  const delta = painted.slice(1).map(([t], i) => Math.round((t - painted[i][0]) * 10) / 10)
  return {
    frames: data.length,
    painted: painted.length,
    intervals: delta,
    p50: percent(delta, 0.5),
    p95: percent(delta, 0.95),
    p99: percent(delta, 0.99),
    over33: delta.filter((v) => v > frameBudget).length,
    over50: delta.filter(v => v > 50).length,
    over100: delta.filter(v => v > 100).length,
    gpuSamples: gpu.length,
    gpu95: gpu.length ? Math.round(percent(gpu, 0.95) * 10) / 10 : null,
    cpu95:
      Math.round(
        percent(
          painted.map((x) => x[1]),
          0.95,
        ) * 10,
      ) / 10,
    draws: percent(
      painted.map((x) => x[2]),
      0.5,
    ),
    triangles: percent(
      painted.map((x) => x[3]),
      0.5,
    ),
  }
}

export const actions = ['bike', 'turn', 'flight', 'indoor', 'night']

function same(name, a, b) {
  if (!isDeepStrictEqual(a, b)) throw Error('Mismatched ' + name)
}

function rounds(run) {
  const list = run.rounds ?? [run]
  if (!Array.isArray(list) || !list.length || !run.cold || run.errors?.length)
    throw Error('Missing timing run or browser error')
  const groups = new Map()
  for (const item of list) {
    if (!item.warm || item.errors?.length) throw Error('Missing timing run or browser error')
    for (const stage of [run.cold, item.warm]) {
      if (run.quality !== 'auto' && stage.effectiveQuality && stage.effectiveQuality !== run.quality)
        throw Error('Manual quality changed')
    }
    const key = item.warm.scene ?? 'unspecified'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  return groups
}

export function comparisonGroups(before, after) {
  for (const key of ['viewport','quality','day','nightTime','device','browser','climate','cpuRate','scale','scenario'])
    same(key, before[key], after[key])
  same('cold scene', before.cold?.scene, after.cold?.scene)
  const a = rounds(before), b = rounds(after)
  // Old soaks reloaded the final hash. Retain their individual, comparable
  // scenes without treating a night reload as a daytime startup.
  same('warm scene', [...a.keys()].sort(), [...b.keys()].sort())
  return [...a].map(([scene, left]) => {
    const right = b.get(scene)
    const first = left[0]
    const movement = actions.some(k => first[k])
    for (const item of [...left, ...right]) {
      for (const k of ['gpu','size','gpuTimer']) same(k,first[k],item[k])
      if (movement !== actions.some(k => item[k]))
        throw Error('Cannot compare a startup-only run with a movement run')
      if (!movement) continue
      for (const key of actions) {
        const sample = item[key]
        if (!sample || !Number.isInteger(sample.frames) || sample.frames < 2) throw Error('Missing sample for '+key)
        same('frames in '+key, first[key].frames, sample.frames)
        const values = sample.intervals
        if (values === undefined && before.scenario !== 'campus-v2') continue
        if (!Number.isInteger(sample.painted) || sample.painted > sample.frames ||
          sample.painted < 0.95 * sample.frames || !Array.isArray(values) ||
          values.length !== sample.painted - 1 || !values.some(v => v > 0) ||
          values.some(v => !Number.isFinite(v) || v < 0))
          throw Error('Invalid intervals for '+key)
      }
    }
    return {scene, left, right, movement}
  })
}

export function percentile(values, p) {
  if (!values.length || !values.every(Number.isFinite)) return
  const sample = values.toSorted((a,b) => a-b)
  if (p === 0.5 && sample.length % 2 === 0)
    return (sample[sample.length/2-1] + sample[sample.length/2]) / 2
  return sample[Math.ceil(sample.length*p)-1]
}
