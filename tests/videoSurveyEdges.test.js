import { expect, test } from 'vitest'
import { mkdtemp, mkdir, rm, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { coverage, reviewWindows, samples } from '../scripts/video-timeline.mjs'
import { deepSurvey } from '../scripts/video-deep.mjs'

test('a sampled review earns no credit for a window holding only context frames', () => {
  const rows = [0, 60, 119.97].map((time,index)=>({index,time,cut:0,motion:0}))
  const windows = reviewWindows(120.017)
    .map(window=>({...window, frames:samples(rows,window)}))
  expect(windows[2].frames.map(f=>[f.time,f.reasons])).toEqual([[119.97,['context']]])
  const clips = [{id:'tour', duration:120.017, windows}]
  const tail = {id:'tour', start:120, end:120.017, method:'samples'}
  const sampled = {id:'tour', start:60, end:120, status:'identified', method:'samples'}

  expect(coverage(clips,[sampled]).classified).toBe(60)
  for (const status of ['identified','uncertain']) {
    expect(()=>coverage(clips,[{...tail,status}]), status).toThrow(/tour/)
    // Merging the tail into a sampled neighbor must not hide it.
    expect(()=>coverage(clips,[{...sampled,end:120.017,status}]), status).toThrow(/tour/)
  }
  const unreadable = {...tail, status:'unreadable', note:'No decoded frame at or after 120 s'}
  expect(coverage(clips,[sampled,unreadable]).gaps).toEqual([{id:'tour',start:0,end:60}])
})

test('identical clips whose IDs sanitize alike keep separate manifests and images', async () => {
  const cwd = await mkdtemp(tmpdir()+'/video-collision-')
  const input = cwd+'/refs', dir = cwd+'/.cache/realism/video-deep/'
  const decoder = {
    async inspect() { return {duration:2,width:320,height:180} },
    async render(path, output) {
      await writeFile(output+'/0000.jpg','test image')
      await writeFile(output+'/sheet.jpg','contact sheet')
      return [{file:'0000.jpg',time:0,reasons:['periodic']}]
    },
  }
  try {
    await mkdir(input)
    for (const id of ['A B','A+B']) await writeFile(input+'/'+id+'.mp4','same bytes')
    await deepSurvey(input,{cwd,jobs:1},decoder)
    const {clips} = JSON.parse(await readFile(dir+'index.json','utf8'))
    expect(clips.map(c=>c.id).sort()).toEqual(['A B','A+B'])
    expect(clips[0].sha256).toBe(clips[1].sha256)
    expect(new Set(clips.map(c=>c.manifest)).size).toBe(2)
    const manifests = await Promise.all(clips.map(async c=>JSON.parse(await readFile(dir+c.manifest,'utf8'))))
    expect(manifests.map(m=>m.id)).toEqual(clips.map(c=>c.id))
    expect(new Set(manifests.map(m=>m.windows[0].sheet)).size).toBe(2)
    expect(new Set(manifests.map(m=>m.windows[0].frames[0].file)).size).toBe(2)
  } finally { await rm(cwd,{recursive:true,force:true}) }
})

test('a manifest cannot omit a minute from classification', () => {
  const windows = reviewWindows(125).map(w=>({...w,frames:[{time:w.start}]}))
  const clip = {id:'walk',duration:125,windows}
  const row = {id:'walk',start:0,end:125,status:'identified',method:'samples'}
  expect(coverage([clip],[row]).classified).toBe(125)
  for (const missing of [0,1,2]) {
    const damaged = {...clip,windows:windows.filter((_,i)=>i!==missing)}
    expect(()=>coverage([damaged],[row])).toThrow(/manifest.*walk/i)
  }
})
