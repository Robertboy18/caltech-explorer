// Decode once per review window. Select by elapsed PTS before scaling any 4K frames.
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, rm, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { decodeLog, samples } from './video-timeline.mjs'

const run = promisify(execFile)
const font = [
  '/System/Library/Fonts/SFNSMono.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',
  'C:/Windows/Fonts/consola.ttf',
].find(f=>existsSync(f))

async function inspect(path) {
  const {stdout} = await run('ffprobe', ['-v','error','-select_streams','v:0',
    '-show_entries','stream=width,height,duration:format=duration','-of','json',path])
  const {format,streams:[stream]} = JSON.parse(stdout)
  return {width:stream.width, height:stream.height, duration:Number(format?.duration || stream.duration)}
}

async function contactSheet(cwd, frames) {
  const args = ['-limit','thread','1','-gravity','South','-background','#182023']
  if (font) args.push('-font',font,'-pointsize','15','-fill','white')
  const columns = Math.max(5, Math.ceil(frames.length/40))
  for (let i=0;i<frames.length;i+=columns) {
    args.push('(')
    for (const {file,time,reasons} of frames.slice(i,i+columns)) {
      args.push('(',file)
      if (font) {
        const note = reasons.includes('cut') ? ' cut?' : reasons.includes('motion') ? ' motion?' : ''
        args.push('-splice','0x22','-annotate','+0+2',time.toFixed(2)+note)
      }
      args.push(')')
    }
    args.push('+append',')')
  }
  await run('magick',[...args,'-gravity','West','-append','-quality','85','sheet.jpg'],{cwd})
}

async function render(path, cwd, window, media) {
  const {contextStart,contextEnd} = window
  const size = media.height > media.width ? '180:320' : '320:180'
  const filters = [
    "select='isnan(prev_selected_t)+gt(floor(t*8),floor(prev_selected_t*8))'",
    'scale='+size+':force_original_aspect_ratio=decrease:force_divisible_by=2',
    'scdet=threshold=10','metadata=mode=print:file=probe.txt',
  ]
  await run('ffmpeg',['-nostdin','-xerror','-v','error','-y','-threads','2','-filter_threads','1',
    '-ss',String(contextStart),'-t',String(contextEnd-contextStart),'-i',path,'-map','0:v:0',
    '-an','-vf',filters.join(','),'-fps_mode','passthrough','-q:v','4','-threads','1',
    '-start_number','0','%04d.jpg'],{cwd})
  const rows = decodeLog(await readFile(join(cwd,'probe.txt'),'utf8'),contextStart)
  const frames = samples(rows,window).map(({time,index,reasons})=>({
    time,file:String(index).padStart(4,'0')+'.jpg',reasons,
  }))
  const keep = new Set(frames.map(f=>f.file))
  for (const file of await readdir(cwd)) if (!keep.has(file)) await rm(join(cwd,file))
  await contactSheet(cwd,frames)
  return frames
}

export const ffmpegDecoder = {inspect,render}
