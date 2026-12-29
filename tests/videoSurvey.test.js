import {expect, test} from 'vitest'
import {sampleTimes, videoSource} from '../scripts/video-survey.mjs'

test('sample the whole walk at named timestamps without probing unfinished tracks', () => {
  expect(sampleTimes(120,4)).toEqual([15,45,75,105])
  expect(sampleTimes(0,4)).toEqual([])
  expect(sampleTimes(600,0)).toEqual([])
  expect(videoSource('abcdefghijk - Tour.f401.mp4')).toBeUndefined()
  expect(videoSource('abcdefghijk - Tour.mp4.part')).toBeUndefined()
  expect(videoSource('abcdefghijk - Tour.mp4')).toBe('abcdefghijk')
  expect(videoSource('Tour.mov')).toBe('Tour')
})

test('a partial video refresh preserves the last complete set',async()=>{
  const {publishSurvey} = await import('../scripts/video-survey.mjs')
  const {mkdtemp,rm,writeFile,readFile} = await import('node:fs/promises')
  const {tmpdir} = await import('node:os')
  const root = await mkdtemp(tmpdir()+'/survey-')
  const path = root+'/walk'
  try {
    await publishSurvey(path, dir=>writeFile(dir+'/frame','old'))
    await expect(publishSurvey(path, async dir=>{
      await writeFile(dir+'/frame','partial')
      throw Error('truncated')
    })).rejects.toThrow('truncated')
    expect(await readFile(path+'/frame','utf8')).toBe('old')
    await publishSurvey(path,dir=>writeFile(dir+'/frame','new'))
    expect(await readFile(path+'/frame','utf8')).toBe('new')
  } finally { await rm(root,{recursive:true,force:true}) }
})

test('a disappearing file does not prevent later clips from being checked', async()=>{
  const {mkdtemp,mkdir,rm,writeFile,readFile,symlink} = await import('node:fs/promises')
  const {tmpdir} = await import('node:os')
  const {spawnSync} = await import('node:child_process')
  const root = await mkdtemp(tmpdir()+'/missing-video-')
  try {
    const cached = root+'/.cache/realism/video/a'
    await mkdir(cached,{recursive:true})
    await writeFile(cached+'/contact.jpg','previous')
    for (const file of ['a.mp4','b.mp4']) await symlink('gone',root+'/'+file)
    const result=spawnSync(process.execPath,[process.cwd()+'/scripts/video-survey.mjs',root],
      {cwd:root,encoding:'utf8'})
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Unfinished or unreadable clip b.mp4')
    expect(await readFile(cached+'/contact.jpg','utf8')).toBe('previous')
  } finally { await rm(root,{recursive:true,force:true}) }
})
