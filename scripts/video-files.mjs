import { mkdir, mkdtemp, realpath, rename, rm } from 'node:fs/promises'
import { basename, extname, join, sep } from 'node:path'

export function videoSource(file) {
  if (!/\.(mp4|mov|webm|mkv)$/i.test(file) || /\.(?:f\d+|temp|part)\./i.test(file)) return
  const stem = basename(file, extname(file))
  return /^([\w-]{11}) - /.exec(stem)?.[1] ?? stem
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

// Check each component before creating its children. Never follow an
// output link into public/, the source recordings, or another checkout.
export async function subdir(root, name) {
  const path = join(root,name)
  await mkdir(path,{recursive:true,mode:0o700})
  if (await realpath(path) !== path) throw Error('Unsafe cache path '+path)
  return path
}

export async function cacheDirectory(cwd,name) {
  let path = await realpath(cwd)
  if (path.split(sep).some(part=>['public','dist','dist-hosted'].includes(part.toLowerCase())))
    throw Error('Run from the project root. Public or build folders cannot hold private images: '+path)
  for (const part of ['.cache','realism',name]) path = await subdir(path,part)
  return path
}
