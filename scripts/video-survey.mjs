// Developer-only contact sheets. Source videos and frames stay outside public/.
import { readdir, stat, writeFile, readFile } from 'node:fs/promises'
import { statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { videoSource, publishSurvey, cacheDirectory } from './video-files.mjs'
import { parseArgs } from 'node:util'

export { videoSource, publishSurvey }

export function sampleTimes(duration, count) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(count) || count < 1) return []
  return Array.from({length: count}, (_,i)=>Math.round((i+.5)*duration*1000/count)/1000)
}

async function survey(folder) {
  const output = await cacheDirectory(process.cwd(),'video')
  for (const file of (await readdir(folder)).sort()) {
    const id = videoSource(file)
    if (!id || id.startsWith('.')) continue
    const path = resolve(folder, file)
    const dir = join(output, id)
    const manifest = join(dir,'samples.json')
    try {
      const {size, mtimeMs} = await stat(path)
      const old = JSON.parse(await readFile(manifest,'utf8').catch(()=> '{}'))
      if (old.file === file && old.size === size && old.mtimeMs === mtimeMs) continue
      const duration = Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration',
        '-of','csv=p=0',path],{encoding:'utf8'}))
      const times = sampleTimes(duration,12)
      if (!times.length) throw Error('duration unavailable')
      await publishSurvey(dir, async dir => {
        const frames = times.map((at, i)=>{
          const target = join(dir, String(i).padStart(2,'0')+'.jpg')
          execFileSync('ffmpeg',['-v','error','-y','-threads','2','-ss',String(at),'-i',path,
            '-frames:v','1','-vf','scale=320:-2','-threads','1',target])
          if (!statSync(target).size) throw Error('empty frame')
          return target
        })
        const rows = []
        for (let i=0;i<frames.length;i+=3)
          rows.push('(', ...frames.slice(i,i+3), '+append', ')')
        execFileSync('magick',[...rows,'-append',join(dir,'contact.jpg')])
        const after = await stat(path)
        if (after.size !== size || after.mtimeMs !== mtimeMs) throw Error('download still in progress')
        await writeFile(join(dir,'samples.json'),JSON.stringify({file, size, mtimeMs, duration, times},null,2)+'\n')
      })
      console.log(id, Math.round(duration), 'seconds')
    } catch (error) {
      console.warn('Unfinished or unreadable clip', file, error.message)
      process.exitCode = 1
    }
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const {values,positionals} = parseArgs({allowPositionals:true,options:{
    deep:{type:'boolean'}, jobs:{type:'string'}, clip:{type:'string'}, check:{type:'string'},
  }})
  if (positionals.length > 1 || (!values.deep && (values.jobs || values.clip)))
    throw Error('Usage: node scripts/video-survey.mjs [folder] [--deep [--jobs N] [--clip ID]]')
  const folder = positionals[0] ?? 'refs'
  if (values.check!==undefined) {
    if (values.deep || positionals.length) throw Error('Use --check notes.json on its own')
    const {coverage} = await import('./video-timeline.mjs')
    const dir = '.cache/realism/video-deep'
    const {clips} = JSON.parse(await readFile(join(dir,'index.json'),'utf8'))
    for (const clip of clips) {
      if (!clip.manifest) continue // Old metadata-only indexes
      const info = JSON.parse(await readFile(join(dir,clip.manifest),'utf8'))
      if (info.id !== clip.id || info.sha256 !== clip.sha256 || info.duration !== clip.duration ||
        !Array.isArray(info.windows) || !info.windows.length)
        throw Error('Stale or incomplete manifest for '+clip.id)
      clip.windows = info.windows
    }
    const report = coverage(clips,JSON.parse(await readFile(values.check,'utf8')))
    console.log(JSON.stringify(report,null,2))
    if (report.gaps.length) process.exitCode = 1
  } else if (values.deep) {
    const {deepSurvey} = await import('./video-deep.mjs')
    await deepSurvey(folder, {jobs:Number(values.jobs ?? 1), clip:values.clip})
  } else await survey(folder)
}
