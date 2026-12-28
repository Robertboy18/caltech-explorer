// Build this worktree as a release and switch the local site to it. Pages that
// are already open find it and offer "Update ready · Reload", as on the site.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('../..', import.meta.url).pathname
const home = process.env.LOCAL_SITE || join(root, '.cache/local-site')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

if (git('status', '--porcelain')) throw Error('Commit first: a release is built only from committed work.')
const name = new Date().toISOString().replace(/[:.]/g, '-') + '-' + git('rev-parse', '--short', 'HEAD')
const out = join(home, 'releases', name)
execFileSync('npx', ['vite', 'build', '--config', 'scripts/local-site/vite.config.mjs', '--outDir', out], {
  cwd: root,
  env: { ...process.env, VITE_SITE_ROOMS: 'enabled' },
  stdio: ['ignore', 'ignore', 'inherit'],
})
const library = join(root, '.cache/listen')
if (existsSync(library)) symlinkSync(library, join(out, 'listen'))
const release = readFileSync(join(out, 'index.html'), 'utf8').match(/data-release="([a-f0-9]+)"/)?.[1]
if (!release) throw Error('The build has no release stamp.')

// Renaming a link over another is atomic. Visitors see the old release or the new.
const next = join(home, 'next')
rmSync(next, { force: true })
symlinkSync(join('releases', name), next)
renameSync(next, join(home, 'current'))
for (const old of readdirSync(join(home, 'releases')).sort().slice(0, -3))
  rmSync(join(home, 'releases', old), { recursive: true, force: true })
console.log('Published ' + release + ' from ' + git('log', '-1', '--format=%h %s'))
