// The local server follows current on each request. Keep old lazy chunks
// reachable even for tabs that missed multiple service worker updates.
import {
  existsSync, linkSync, mkdirSync, readFileSync, readdirSync, readlinkSync,
  renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'

export function stamp(dir) {
  const release = readFileSync(join(dir, 'index.html'), 'utf8').match(/data-release="([a-f0-9]{20})"/)?.[1]
  const header = readFileSync(join(dir, 'sw.js'), 'utf8').split('\n', 1)[0]
  const manifest = header.match(/^const revision = "([a-f0-9]{20})", files = (\[.*\]), integrity = (\{.*\})$/)
  if (!release || manifest?.[1] !== release) throw Error('Missing or mismatched release stamp')
  const files = JSON.parse(manifest[2])
  const integrity = JSON.parse(manifest[3])
  if (!files.includes('index.html') || files.length < 2) throw Error('Incomplete release manifest')
  for (const file of files) {
    if (file === 'index.html') continue
    const hash = createHash('sha256').update(readFileSync(join(dir, file))).digest('base64')
    if (integrity[file] !== 'sha256-' + hash) throw Error('Failed integrity check for ' + file)
  }
  return release
}

function retain(current, target, folder, pattern) {
  const source = join(current, folder)
  if (!existsSync(source)) return
  mkdirSync(join(target, folder), {recursive:true})
  for (const file of readdirSync(source, {withFileTypes:true})) {
    if (!file.isFile() || !pattern.test(file.name)) continue
    const dest = join(target, folder, file.name)
    if (!existsSync(dest)) linkSync(join(source, file.name), dest)
  }
}

export function switchRelease(home, expected, name) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name) || !/^releases\/[\w-][\w.-]*$/.test(expected))
    throw Error('Use a release name and the expected releases/<name> link')
  const lock = join(home, 'publish.lock')
  const current = join(home, 'current')
  const next = join(home, 'next-' + randomUUID())
  const target = join(home, 'releases', name)
  const check = () => {
    if (readlinkSync(current) !== expected) throw Error('Current preview changed. Reconcile and retest.')
  }
  mkdirSync(lock)
  try {
    writeFileSync(join(lock, 'owner'), JSON.stringify({pid: process.pid, expected, name}))
    check()
    const revision = stamp(target)
    if (existsSync(join(current, 'listen')) && !existsSync(join(target, 'listen')))
      throw Error('Missing listening room')
    retain(current, target, 'assets', /-[\w-]{8}\.[\w]+$/)
    retain(current, target, 'music', /\.mp3$/)
    symlinkSync('releases/' + name, next)
    check()
    renameSync(next, current)
    return revision
  } finally {
    rmSync(next, {force: true})
    rmSync(lock, {recursive: true})
  }
}
