import { expect, test } from 'vitest'
import { blindWindows, reviewWindows, samples, decodeLog, coverage } from '../scripts/video-timeline.mjs'

test('the final fraction and the context belong to distinct timelines', () => {
  expect(reviewWindows(120.017)).toEqual([
    {start:0, end:60, contextStart:0, contextEnd:62},
    {start:60, end:120, contextStart:58, contextEnd:120.017},
    {start:120, end:120.017, contextStart:118, contextEnd:120.017},
  ])
  expect(reviewWindows(60)).toHaveLength(1)
  expect(() => reviewWindows(NaN)).toThrow()
})

test('frame timestamps are taken from FFmpeg, including non-uniform offsets', () => {
  const rows = decodeLog('frame:0 pts:4 pts_time:0.041708\nlavfi.scd.mafd=0.000\nlavfi.scd.score=0.000\n'+
    'frame:1 pts:50 pts_time:0.587044\nlavfi.scd.mafd=25.100\nlavfi.scd.score=18.000\n', 58)
  expect(rows.map(r=>r.time)).toEqual([58.041708,58.587044])
  expect(rows[1]).toMatchObject({index:1,motion:25.1,cut:18})
  expect(() => decodeLog('frame:0 pts:0 pts_time:N/A\n',0)).toThrow()
  expect(() => decodeLog('', 0)).toThrow()
})

test('a sub-second transition yields both sides of the cut and a separate motion hint', () => {
  const source=[0,.116,.4,.795,1.444,1.51,2.1,4.02,5.1,5.35,6.03,6.17,7.01]
    .map((time,index)=>({index,time,cut:index===3?31:0,motion:index===9?15:0}))
  const selected=samples(source,{start:0,end:6.15})
  const at=i=>selected.find(f=>f.index===i)
  expect(at(2).reasons).toContain('before-cut')
  expect(at(3).reasons).toContain('cut')
  expect(at(9).reasons).toContain('motion')
  expect(selected.filter(v=>v.reasons.includes('periodic')).map(v=>v.time)).toEqual([0,2.1,4.02,6.03])
  expect(at(11).reasons).toContain('context')
  expect(selected.map(f=>f.index)).toEqual([...new Set(selected.map(f=>f.index))].sort((a,b)=>a-b))
})

test('the blind sample is reproducible, weighted by duration and independent of first-pass labels', () => {
  const clips = [31.456, 60, 515, 1301, 1800, 5.72].map((duration,i)=>({id:'c'+i, duration, notes:'secret'}))
  const survey=blindWindows(clips)
  expect(survey).toHaveLength(60)
  expect(survey).toEqual(blindWindows([...clips].reverse().map(({duration,id})=>({id,duration}))))
  expect(JSON.stringify(survey)).not.toContain('secret')
  for(const {id,duration} of clips){
    const windows=survey.filter(w=>w.id===id).sort((a,b)=>a.start-b.start)
    expect(windows.length).toBeGreaterThan(0)
    if(duration < 40) expect(windows.reduce((s,w)=>s+(w.end-w.start),0)).toBeCloseTo(duration,5)
    for (const [i,w] of windows.entries()) {
      expect(w.start).toBeGreaterThanOrEqual(i ? windows[i-1].end : 0)
      expect(w.end).toBeLessThanOrEqual(duration)
      expect(w.end-w.start).toBeGreaterThan(0)
      expect(w.end-w.start).toBeLessThanOrEqual(20.00001)
    }
  }
  expect(survey.filter(w=>w.id==='c4').length).toBeGreaterThan(survey.filter(w=>w.id==='c2').length)
})

test('a covered sample does not count as continuous review and overlap is not counted twice',()=>{
  const clips=[{id:'a',duration:5.4},{id:'b',duration:3}]
  const row={id:'a',start:0,end:3,status:'identified',method:'samples'}
  expect(coverage(clips,[row])).toEqual({
    seconds:8.4, classified:3, playback:0,
    gaps:[{id:'a',start:3,end:5.4},{id:'b',start:0,end:3}],
  })
  expect(coverage(clips,[row,{...row,start:3,end:5.4,method:'playback'}]).playback).toBe(2.4)
  for(const bad of [{start:2},{id:'unknown'},{start:3,end:10},{status:'unknown'},{method:'camera'}])
    expect(()=>coverage(clips,[row,{...row,...bad}])).toThrow()
})

import { mkdtemp, mkdir, rm, writeFile, readFile, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { deepSurvey } from '../scripts/video-deep.mjs'

test('the deep cache resumes verified windows, isolates failures, and invalidates new media', async () => {
  const cwd = await mkdtemp(tmpdir()+'/video-test-')
  const input = cwd+'/refs', dir = cwd+'/.cache/realism/video-deep/'
  const rendered = []
  let failure = 60
  const decoder = {
    async inspect() { return {duration:61,width:320,height:180} },
    async render(path, output, window) {
      rendered.push(window.start)
      if (window.start === failure) throw Error('decode failed')
      await writeFile(output+'/0000.jpg','test image')
      await writeFile(output+'/sheet.jpg','contact sheet')
      return [{file:'0000.jpg',time:window.start,reasons:['periodic']}]
    },
  }
  const scan = () => deepSurvey(input,{cwd,jobs:1},decoder)
  try {
    await mkdir(input)
    await writeFile(input+'/campus.mp4','first copy')
    await expect(scan()).rejects.toThrow()
    expect(rendered).toEqual([0,60])
    failure = -1
    await scan()
    expect(rendered).toEqual([0,60,60])
    const index = JSON.parse(await readFile(dir+'index.json'))
    const before = JSON.parse(await readFile(dir+index.clips[0].manifest))
    expect(before.windows).toHaveLength(2)
    expect(before.windows[1]).toMatchObject({start:60,end:61})
    await scan()
    expect(rendered).toHaveLength(3)
    await writeFile(dir+before.windows[0].frames[0].file,'corrupted!')
    await scan()
    expect(rendered).toEqual([0,60,60,0])
    await writeFile(input+'/campus.mp4','second copy')
    failure=60
    await expect(scan()).rejects.toThrow()
    expect(JSON.parse(await readFile(dir+'index.json'))).toEqual(index)
    failure=-1
    await scan()
    const refreshed = JSON.parse(await readFile(dir+'index.json'))
    expect(refreshed.clips[0].sha256).not.toBe(index.clips[0].sha256)
    expect(await readFile(dir+before.windows[0].frames[0].file,'utf8')).toBe('test image')
    expect(rendered.slice(-3)).toEqual([0,60,60])
    expect(await readFile(input+'/campus.mp4','utf8')).toBe('second copy')
  } finally { await rm(cwd,{recursive:true,force:true}) }
})

test('duplicate IDs, unsafe cache links, and bad job counts fail before decoding', async () => {
  const cwd = await mkdtemp(tmpdir()+'/video-paths-')
  try {
    await Promise.all(['abcdefghijk - First.mp4','abcdefghijk - Second.mp4']
      .map(name=>writeFile(cwd+'/'+name,'source')))
    for (const jobs of [-1,0,1.5,5,NaN])
      await expect(deepSurvey(cwd,{cwd,jobs})).rejects.toThrow(/jobs/)
    await expect(deepSurvey(cwd,{cwd})).rejects.toThrow(/Duplicate/)
    await rm(cwd+'/abcdefghijk - First.mp4')
    await mkdir(cwd+'/public')
    await symlink(cwd+'/public',cwd+'/.cache')
    await expect(deepSurvey(cwd,{cwd})).rejects.toThrow(/cache/)
  } finally { await rm(cwd,{recursive:true,force:true}) }
})

test('a source changed mid-decode cannot poison a later retry of the original clip', async()=>{
  const cwd = await mkdtemp(tmpdir()+'/changed-source-')
  const file = cwd+'/test.mp4'
  let rendered=0
  const decoder = {
    async inspect(){ return {width:320,height:180,duration:2} },
    async render(path,output) {
      if (++rendered===1) await writeFile(path,'different content')
      await writeFile(output+'/0000.jpg','frame')
      await writeFile(output+'/sheet.jpg','sheet')
      return [{file:'0000.jpg',time:0,reasons:['periodic']}]
    },
  }
  try {
    await writeFile(file,'original')
    await expect(deepSurvey(cwd,{cwd},decoder)).rejects.toThrow()
    await writeFile(file,'original')
    await deepSurvey(cwd,{cwd},decoder)
    expect(rendered).toBe(2)
  } finally { await rm(cwd,{recursive:true,force:true}) }
})

test('the command checks coverage against a published index without touching the source clips', async()=>{
  const {spawnSync} = await import('node:child_process')
  const cwd = await mkdtemp(tmpdir()+'/video-report-')
  const dir = cwd+'/.cache/realism/video-deep'
  const run = () => spawnSync(process.execPath,[process.cwd()+'/scripts/video-survey.mjs','--check','notes.json'],{cwd,encoding:'utf8'})
  try {
    await mkdir(dir,{recursive:true})
    await writeFile(dir+'/index.json',JSON.stringify({clips:[{id:'tour',duration:5,sha256:'abc'}]}))
    const row = {id:'tour',start:0,end:4,status:'identified',method:'samples'}
    await writeFile(cwd+'/notes.json',JSON.stringify([row]))
    const gaps = run()
    expect(gaps.status).toBe(1)
    expect(JSON.parse(gaps.stdout).gaps).toEqual([{id:'tour',start:4,end:5}])
    await writeFile(cwd+'/notes.json',JSON.stringify([{...row,end:5,sha256:'def'}]))
    expect(run().stderr).toContain('stale')
    await writeFile(cwd+'/notes.json',JSON.stringify([{...row,end:5,sha256:'abc'}]))
    const done = run()
    expect(done.status).toBe(0)
    expect(JSON.parse(done.stdout)).toEqual({seconds:5,classified:5,playback:0,gaps:[]})
  } finally { await rm(cwd,{recursive:true,force:true}) }
})

test('a scan never writes a private frame into a publishable location', async()=>{
  const cwd = await mkdtemp(tmpdir()+'/bad-destination-')
  try {
    await mkdir(cwd+'/public')
    await writeFile(cwd+'/test.mp4','source')
    await expect(deepSurvey(cwd,{cwd:cwd+'/public'})).rejects.toThrow(/public/)
  } finally { await rm(cwd,{recursive:true,force:true}) }
})
