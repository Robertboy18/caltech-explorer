// All times are elapsed presentation seconds. Context never earns review credit.
import { createHash } from 'node:crypto'

const seconds = value => Math.round(value * 1e6) / 1e6

export function reviewWindows(duration) {
  if (!(duration > 0 && Number.isFinite(duration))) throw Error('Missing clip duration')
  const windows = []
  for (let start = 0; start < duration; start += 60) {
    const end = Math.min(start + 60, duration)
    windows.push({start, end, contextStart:Math.max(0,start-2), contextEnd:Math.min(end+2,duration)})
  }
  return windows
}

// scdet emits a score for abrupt changes and mean absolute differences for
// motion. Neither proves that a camera moved. The reviewer checks the original.
export function decodeLog(text, offset) {
  const rows = []
  for (const line of text.split(/\r?\n/)) {
    const match = /^frame:(\d+)\s+pts:\S+\s+pts_time:(\S+)/.exec(line)
    if (match) rows.push({index:Number(match[1]),time:seconds(offset+Number(match[2]))})
    else if (line.startsWith('lavfi.scd.mafd=')) rows.at(-1).motion = Number(line.split('=')[1])
    else if (line.startsWith('lavfi.scd.score=')) rows.at(-1).cut = Number(line.split('=')[1])
  }
  if (!rows.length || rows.some((row,i) => row.index !== i || row.time < rows[i-1]?.time ||
    ![row.motion,row.cut,row.time].every(Number.isFinite))) throw Error('Invalid or missing frame measurements')
  return rows
}

export function samples(rows, {start, end}) {
  const periodic = new Set(), motion = new Map(), picks = new Map()
  const mark = (row, reason) => {
    if (!row) return
    if (!picks.has(row)) picks.set(row, [])
    picks.get(row).push(reason)
  }
  mark(rows.findLast(r=>r.time < start),'context')
  mark(rows.find(r=>r.time >= end),'context')
  for (const [i,row] of rows.entries()) {
    if (row.time < start || row.time >= end) continue
    const key = Math.floor((row.time-start)/2)
    if (!periodic.has(key)) {
      periodic.add(key)
      mark(row, 'periodic')
    }
    if (row.cut >= 10) {
      mark(rows[i-1], 'before-cut')
      mark(row, 'cut')
    } else if (row.motion > (motion.get(key)?.motion ?? 8)) motion.set(key,row)
  }
  for (const row of motion.values()) mark(row, 'motion')
  mark(rows.findLast(row=>row.time < end && row.time >= start), 'tail')
  return rows.filter(row=>picks.has(row)).map(row=>({...row,reasons:picks.get(row)}))
}

// Stratify by clip and then by time, with disjoint windows and no scene labels.
// Cover very short clips in full. Do not pad a tiny collection with duplicates.
export function blindWindows(clips, target = 60) {
  const quotas = clips.map(({id,duration})=>({
    id,duration, count:duration<=40 ? Math.ceil(duration/20) : 1,
    limit:duration<=40 ? Math.ceil(duration/20) : Math.floor(duration/20),
  })).sort((a,b)=>a.id.localeCompare(b.id,'en'))
  let count = quotas.reduce((sum,q)=>sum+q.count,0)
  while (count++ < target) {
    let next
    for (const q of quotas) {
      if (q.count >= q.limit) continue
      if (!next || q.duration/q.count > next.duration/next.count) next = q
    }
    if (!next) break
    next.count++
  }
  const deck = []
  for (const {id,duration,count} of quotas) {
    for (let i=0; i<count; i++) {
      const hash = createHash('sha256').update('audit-v1/'+id+'/'+i).digest()
      const stride = duration/count
      const offset = hash.readUInt32LE(0) / 2**32 * Math.max(0, stride-20)
      const start = seconds(i*stride+offset)
      const end = Math.min(duration, seconds(start+Math.min(20,stride)))
      deck.push({id,start,end,order:hash.readUInt32LE(4)})
    }
  }
  return deck.sort((a,b)=>a.order-b.order).map(({id,start,end})=>({id,start,end}))
}

export function coverage(clips, observations) {
  const byClip = new Map(clips.map(c=>[c.id,[]]))
  const hashes = new Map(clips.map(c=>[c.id,c.sha256]))
  const statuses = new Set(['identified','uncertain','duplicate','irrelevant','private','unreadable'])
  for (const row of observations) {
    if (!byClip.has(row.id) || !statuses.has(row.status) ||
        !['samples','playback'].includes(row.method)) throw Error('Unknown review record for '+row.id)
    if (row.sha256 !== undefined && row.sha256 !== hashes.get(row.id)) throw Error('Review is stale for '+row.id)
    byClip.get(row.id).push(row)
  }
  const gaps = []
  let total=0, classified=0, playback=0
  for (const {id,duration,windows} of clips) {
    if (windows) {
      const expected = reviewWindows(duration)
      if (windows.length !== expected.length || windows.some((w,i) =>
          w.start !== expected[i].start || w.end !== expected[i].end || !Array.isArray(w.frames)))
        throw Error('Incomplete window manifest for '+id)
    }
    const empty = windows?.filter(w => !w.frames.some(f => f.time >= w.start && f.time < w.end))
    total += duration
    let cursor=0
    for (const {start,end,method,status,note} of byClip.get(id).sort((a,b)=>a.start-b.start)) {
      if (![start,end].every(Number.isFinite) || start < cursor || end <= start || end > duration)
        throw Error('Invalid or overlapping interval for '+id+' at '+start)
      if (method === 'samples' && empty?.some(w=>start < w.end && end > w.start) &&
          !(status === 'unreadable' && typeof note === 'string' && note.trim()))
        throw Error('No in-window frame for '+id+' at '+start+'; explain as unreadable or review playback')
      if (start>cursor) gaps.push({id,start:cursor,end:start})
      classified += end-start
      if (method === 'playback') playback += end-start
      cursor=end
    }
    if (cursor < duration) gaps.push({id,start:cursor,end:duration})
  }
  return {seconds:seconds(total),classified:seconds(classified),playback:seconds(playback),gaps}
}
