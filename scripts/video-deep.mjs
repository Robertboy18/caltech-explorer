// Private, content-addressed review sheets. Each window survives a restart.
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readFile, readdir, rename, stat, writeFile } from 'node:fs/promises'
import { basename, join, relative, resolve } from 'node:path'
import { videoSource, publishSurvey, cacheDirectory, subdir } from './video-files.mjs'
import { ffmpegDecoder } from './video-frames.mjs'
import { blindWindows, reviewWindows } from './video-timeline.mjs'

// Increase when the frame selection or output format changes.
const version = 1

async function digest(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

async function publish(path, data) {
  const text = JSON.stringify(data,null,2)+'\n'
  if (await readFile(path,'utf8').catch(()=>null) === text) return
  const temp = path+'.tmp-'+randomUUID()
  await writeFile(temp,text,{mode:0o600})
  await rename(temp,path)
}

async function checkWindow(dir, window) {
  try {
    const parsed = JSON.parse(await readFile(join(dir,'window.json'),'utf8'))
    if (JSON.stringify(window)!==JSON.stringify(parsed.window) || !parsed.frames.length) return
    for (const f of [parsed.sheet,...parsed.frames]) {
      if (!/^(sheet|\d+)\.jpg$/.test(f.file) || await digest(join(dir,f.file)) !== f.sha256) return
    }
    return parsed
  } catch {
    // A deleted or damaged frame should regenerate only its own window.
  }
}

async function scanClip(output, clip, decoder) {
  const {path,file,id} = clip
  const before = await stat(path)
  if (!before.isFile()) throw Error('Expected a regular video file')
  async function checkSource() {
    const after = await stat(path)
    if (['size','mtimeMs','ctimeMs','ino'].some(field=>before[field]!==after[field]))
      throw Error('Source changed while scanning '+id)
  }
  const sha256 = await digest(path)
  const media = await decoder.inspect(path)
  // Trimming, replacing punctuation and folding case can produce identical names.
  const identity = createHash('sha256').update(id).digest('hex').slice(0,24)
  const key = id.replace(/[^A-Za-z0-9_-]/g,'_').slice(0,40)+'-'+identity+'-'+sha256+'-v'+version
  const dir = await subdir(output,key)
  const manifest = join(key,'manifest.json')
  const summary = {id,file,sha256,...media,manifest}
  const windows = []
  for (const window of reviewWindows(media.duration)) {
    const target = join(dir,String(window.start).padStart(4,'0'))
    const framesPath = file => join(relative(output,target),file)
    let data = await checkWindow(target,window)
    if (!data) {
      await publishSurvey(target,async tmp=>{
        const frames = await decoder.render(path,tmp,window,media)
        if (!frames.length) throw Error('Empty window at '+window.start)
        const sheet = {file:'sheet.jpg'}
        for (const f of [sheet,...frames]) {
          if (basename(f.file)!==f.file || !(await stat(join(tmp,f.file))).size) throw Error('Invalid frame')
          f.sha256 = await digest(join(tmp,f.file))
        }
        await checkSource()
        data = {window,sheet,frames}
        await publish(join(tmp,'window.json'),data)
      })
      console.log(id,window.start,window.end,'seconds',framesPath(data.sheet.file))
    }
    const frames = data.frames.map(({time,file,reasons})=>({time,file:framesPath(file),reasons}))
    const contextOnly = !frames.some(f => f.time >= window.start && f.time < window.end)
    windows.push({...window,contextOnly,sheet:framesPath(data.sheet.file),frames})
  }
  await checkSource()
  await publish(join(output,manifest),{version,...summary,windows})
  console.log(id,'ready',manifest)
  return summary
}

export async function deepSurvey(folder, {cwd=process.cwd(),jobs=1,clip}={}, decoder=ffmpegDecoder) {
  if (!Number.isInteger(jobs) || jobs<1 || jobs>4) throw Error('Use --jobs 1 through 4')
  const queue = []
  for (const file of (await readdir(folder)).sort()) {
    const id = videoSource(file)
    if (!id || id.startsWith('.') || (clip!==undefined && id!==clip)) continue
    if (queue.some(c=>c.id===id)) throw Error('Duplicate video ID '+id)
    queue.push({file,id,path:resolve(folder,file)})
  }
  if (!queue.length) throw Error('No completed video files found')
  const output = await cacheDirectory(cwd,'video-deep')
  const clips = [], errors = []
  async function worker() {
    while (queue.length) {
      const source = queue.shift()
      try {
        clips.push(await scanClip(output,source,decoder))
      } catch (error) {
        errors.push(error)
        console.warn('Unfinished or unreadable clip',source.id,error.message)
      }
    }
  }
  await Promise.all(Array.from({length:jobs},worker))
  if (errors.length) throw new AggregateError(errors,'Survey incomplete. Published index unchanged.')
  clips.sort((a,b)=>a.id.localeCompare(b.id,'en'))
  if (clip===undefined) {
    await publish(join(output,'blind-audit.json'),blindWindows(clips))
    await publish(join(output,'index.json'),{version,clips})
  }
}
