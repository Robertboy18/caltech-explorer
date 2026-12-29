// Stage first. Test the exact release via a separate LOCAL_SITE root, then
// promote it with the original link as a precondition. Rollback uses the same
// switch command. Never prune releases while older tabs may be open.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, renameSync, readlinkSync, symlinkSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stamp, switchRelease } from './release.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const home = process.env.LOCAL_SITE
if (!home || !isAbsolute(home)) throw Error('Set LOCAL_SITE to the absolute shared site directory')
const git = (...args) => execFileSync('git', args, {cwd: root, encoding:'utf8'}).trim()
const [action, expected, name] = process.argv.slice(2)
if (git('branch','--show-current') !== 'local/world-integration')
  throw Error('Only the local integration worktree publishes')
if (action === 'stage') {
  if (git('status','--porcelain')) throw Error('Stage only committed changes')
  const current = readlinkSync(join(home,'current'))
  const sha = git('rev-parse','HEAD')
  const release = new Date().toISOString().replace(/[:.]/g, '-') + '-' + sha.slice(0,12)
  const out = join(home,'staging-' + release)
  const library = join(root,'.cache/listen')
  if (existsSync(join(home,current,'listen')) && !existsSync(library)) throw Error('Missing listening library')
  mkdirSync(out)
  execFileSync(process.execPath, [join(root,'node_modules/vite/bin/vite.js'), 'build',
    '--config','scripts/local-site/vite.config.mjs','--outDir',out], {
    cwd: root, env: {...process.env,VITE_SITE_ROOMS:'enabled'}, stdio:'inherit',
  })
  if (existsSync(library)) symlinkSync(library,join(out,'listen'))
  if (git('rev-parse','HEAD') !== sha || git('status','--porcelain')) throw Error('Checkout changed during build')
  const revision = stamp(out)
  renameSync(out,join(home,'releases',release))
  console.log(JSON.stringify({sha, release, current, revision}))
} else if (action === 'switch' && name && expected) {
  console.log('Local preview', switchRelease(home, expected, name))
} else throw Error('Use stage or switch releases/<expected-current> <tested-name>')
