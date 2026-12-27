// Developer-only contact sheets. Source videos and frames stay outside public/.
import { readdir, mkdir, mkdtemp, rename, rm, stat, writeFile, readFile } from 'node:fs/promises'
import { statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { basename, extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function videoSource(file) {
  if (!/\.(mp4|mov|webm|mkv)$/i.test(file) || /\.(?:f\d+|temp|part)\./i.test(file)) return
  const stem = basename(file, extname(file))
  return /^([\w-]{11}) - /.exec(stem)?.[1] ?? stem
}

export function sampleTimes(duration, count) {
  if (!Number.isFinite(duration) || duration <= 0 || !Number.isInteger(count) || count < 1) return []
  return Array.from({length: count}, (_,i)=>Math.round((i+.5)*duration*1000/count)/1000)
}

// Stage beside the old survey, including its manifest. A decode failure
// must never mix new frames with the previous contact sheet.
export async function publishSurvey(path, build) {
  const scratch = await mkdtemp(path + '.tmp-')
  const previous = scratch + '-previous'
  try {
    await build(scratch)
    const replaced = await rename(path, previous).then(() => true, error => {
      if (error.code !== 'ENOENT') throw error
      return false
    })
    try {
      await rename(scratch, path)
    } catch (error) {
      if (replaced) await rename(previous, path)
      throw error
    }
    if (replaced) await rm(previous, {recursive:true})
  } finally {
    await rm(scratch, {recursive:true,force:true})
  }
}

async function survey(folder) {
  const output = resolve('.cache/realism/video')
  await mkdir(output, {recursive:true})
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

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await survey(process.argv[2] ?? 'refs')
