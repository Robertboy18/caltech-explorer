// Render fixed simulator views of selected buildings for comparison with photos.
//
//   npx vite build --outDir .cache/visual/site --emptyOutDir
//   node scripts/visual/render.mjs --out <dir>              render every view below
//   node scripts/visual/render.mjs --out <dir> 016 043      only these buildings
//   node scripts/visual/render.mjs --replay <manifest.json> --out <dir>
//                                                   repeat the exact recorded links
//
// --out is always required, so that a retake cannot silently overwrite the baseline
// pictures. To replace the baseline on purpose, say --out .cache/visual/renders.
//
// The script serves the build with `vite preview` on 127.0.0.1, drives the
// installed Google Chrome on the GPU, and stops its own server when it ends.
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { parseView, viewLink } from '../../src/app/viewPose.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const SIZE = { width: 1200, height: 800 }
const EYE = 1.77 // the walking camera height used by the simulator
// The simulator opens at 14:30 Pacific on this day, so light is repeatable.
const DATE = '2026-09-15T12:00:00-07:00'
const QUALITY = 'high' // the desktop default, pinned so load cannot change it
const SETTLE_MS = 3000

// Each view is [camera, target]. Camera is [x, z, height above ground] in
// campus metres (+x east, +z south), target is [x, z, height]. Street views
// use fly mode at eye height so collision handling never moves the camera.
const BUILDINGS = [
  ['006', 'Keith Spalding Building of Business Services', null, {
    'street-north': [[-166, 197], [-189, 223, 4.5]],
    'street-east': [[-134, 222], [-166, 236, 4.5]],
    'oblique-ne': [[-135, 190, 46], [-185, 234, 3]],
  }],
  ['016', 'Annenberg Center', '#cms', {
    'street-south': [[127, -188], [134, -217, 5]],
    'street-north': [[142, -272], [132, -245, 5]],
    'oblique-se': [[176, -184, 44], [133, -232, 3]],
  }],
  ['017', 'Cahill Center for Astronomy and Astrophysics', '#cahill', {
    'street-north': [[-68, 194], [-92, 224, 5]],
    'street-south': [[-36, 269], [-90, 255, 5]],
    'oblique-sw': [[-141, 300, 52], [-89, 240, 3]],
  }],
  ['027', 'Kerckhoff Laboratories', null, {
    'street-south': [[-118, 106], [-158, 76, 5]],
    'street-west': [[-244, 88], [-214, 66, 5]],
    'oblique-se': [[-96, 138, 68], [-164, 62, 2]],
  }],
  ['031', 'Parsons-Gates Hall of Administration', null, {
    'street-east': [[-27, 28], [-50, 38, 4]],
    'street-south': [[-48, 80], [-56, 56, 4]],
    'oblique-se': [[-16, 74, 34], [-55, 36, 2]],
  }],
  ['032', 'Caltech Hall', '#hall', {
    'street-east': [[-28, 70], [-68, 90, 15]],
    'street-west': [[-128, 108], [-80, 92, 17]],
    'oblique-ne': [[-12, 34, 62], [-70, 92, 16]],
  }],
  ['040', 'Dabney Hall', null, {
    'street-south': [[20, 70], [2, 54, 4.5]],
    'street-west': [[-40, 48], [-16, 36, 4.5]],
    'oblique-sw': [[-36, 86, 40], [3, 37, 3]],
  }],
  ['043', 'Sherman Fairchild Library', null, {
    'street-east': [[78, 46], [53, 38, 6]],
    'street-west': [[31, 27], [39, 45, 6]],
    'oblique-e': [[93, 66, 46], [46, 39, 5]],
  }],
  ['045', 'Guggenheim Aeronautical Laboratory', '#guggenheim', {
    'street-north': [[46, 90], [72, 112, 5]],
    'street-west': [[29, 99], [42, 118, 5]],
    'oblique-ne': [[116, 76, 48], [69, 124, 3]],
  }],
  ['057', 'Fleming House', '#fleming', {
    'street-north': [[172, 87], [192, 106, 3.5]],
    'street-west': [[151, 101], [164, 121, 3.5]],
    'oblique-nw': [[140, 74, 52], [194, 124, 2]],
  }],
  ['061', 'Athenaeum', '#athenaeum', {
    'street-west': [[281, 88], [302, 88, 5]],
    'street-east': [[385, 108], [349, 100, 5]],
    'oblique-sw': [[263, 148, 54], [325, 88, 3]],
  }],
  ['072', 'Noyes Laboratory', null, {
    'street-south': [[-134, -30], [-142, -47, 5]],
    'street-east': [[-126, -46], [-139, -68, 6]],
    'oblique-ne': [[-72, -128, 66], [-138, -80, 3]],
  }],
  ['074', 'Beckman Institute', '#beckman-institute', {
    'street-east': [[-76, -166], [-106, -166, 6]],
    'street-west': [[-194, -150], [-156, -168, 6]],
    'oblique-se': [[-68, -96, 66], [-131, -166, 4]],
  }],
  ['077', 'Baxter Hall', '#baxter', {
    'street-west': [[-34, -55], [-2, -80, 5]],
    'street-north': [[-12, -142], [8, -121, 5]],
    'oblique-sw': [[-55, -20, 54], [9, -80, 3]],
  }],
  ['091', 'Beckman Auditorium', '#beckman', {
    'street-south': [[-22, -117], [-22, -166, 8]],
    'street-west': [[-67, -158], [-22, -166, 8]],
    'oblique-sw': [[-64, -122, 44], [-22, -166, 6]],
  }],
  ['093', 'Moore Laboratory of Engineering', null, {
    'street-south': [[38, -185], [55, -214, 5]],
    'street-north': [[36, -272], [55, -243, 5]],
    'oblique-sw': [[4, -176, 52], [56, -229, 3]],
  }],
  ['096', 'Broad Center for the Biological Sciences', '#broad', {
    'street-south': [[-168, -173], [-188, -210, 6]],
    'street-west': [[-236, -196], [-214, -226, 6]],
    'oblique-se': [[-126, -168, 58], [-185, -230, 4]],
  }],
  ['099', 'Avery House', '#avery', {
    'street-south': [[146, -254], [170, -275, 5]],
    'street-east': [[238, -288], [200, -308, 5]],
    'oblique-se': [[236, -236, 66], [166, -307, 3]],
  }],
]

function insideRing(ring, x, z) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside
  }
  return inside
}

// Flying inside a footprint raises the camera to the roof, which silently
// turns a street view into a roof view.
function assertOutdoors(buildings, { file, from: [x, z, alt = EYE] }) {
  const hit = buildings.find(b => alt < b.h + 2 && insideRing(b.p, x, z) &&
    !b.holes?.some(hole => insideRing(hole, x, z)))
  if (hit) throw Error(`${file}: the camera is inside ${hit.code} ${hit.name}`)
}

function link([x, z, alt = EYE], [tx, tz, height]) {
  const yaw = Math.atan2(tx - x, z - tz)
  const pitch = Math.atan2(height - alt, Math.hypot(tx - x, tz - z))
  const hash = viewLink('', { x, z, yaw, pitch, alt, mode: 1 })
  if (!parseView(hash)) throw Error(`The simulator refuses ${hash}`)
  return { query: '?photo=1', hash }
}

async function plannedViews() {
  const { buildings } = await readJSON(resolve(root, 'public/data/campus.json'))
  return BUILDINGS.flatMap(([number, name, anchor, views]) =>
    Object.entries(views).map(([view, [from, to]]) => {
      const file = `${number}-${view}.png`
      assertOutdoors(buildings, { file, from })
      return { file, number, name, anchor, view, ...link(from, to) }
    }))
}

async function readJSON(path) {
  return JSON.parse(await readFile(path, 'utf8'))
}

const portFree = port => new Promise(done => {
  const probe = createServer()
  probe.once('error', () => done(false))
  probe.listen(port, '127.0.0.1', () => probe.close(() => done(true)))
})

async function serve(site) {
  let port = 4310
  while (!(await portFree(port))) if (++port > 4360) throw Error('No free port near 4310')
  const server = spawn(process.execPath, [resolve(root, 'node_modules/vite/bin/vite.js'),
    'preview', '--outDir', site, '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] })
  const base = `http://127.0.0.1:${port}/`
  const stop = () => new Promise(done => {
    if (server.exitCode !== null || server.signalCode) return done()
    server.once('exit', done)
    server.kill('SIGTERM')
  })
  for (let tries = 0; tries < 150; tries++) {
    if (server.exitCode !== null) throw Error('vite preview exited early')
    try {
      if ((await fetch(base)).ok) return { base, stop, pid: server.pid }
    } catch { /* Not listening yet. */ }
    await new Promise(done => setTimeout(done, 200))
  }
  await stop()
  throw Error('vite preview did not answer')
}

async function capture(context, base, entry, path) {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => message.type() === 'error' && errors.push(message.text()))
  try {
    await page.clock.setFixedTime(new Date(DATE))
    await page.goto(base + entry.query + entry.hash, { waitUntil: 'load' })
    await page.waitForSelector('#loading', { state: 'detached', timeout: 180000 })
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(SETTLE_MS)
    await page.screenshot({ path })
    const gpu = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      const info = gl?.getExtension('WEBGL_debug_renderer_info')
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown'
    })
    return { gpu, errors }
  } finally {
    await page.close()
  }
}

// Keep entries for views this run did not touch, so a partial retake is safe.
// Entries whose picture has been deleted are dropped.
async function saveManifest(path, rendered) {
  const previous = (existsSync(path) ? await readJSON(path) : [])
    .filter(entry => existsSync(resolve(dirname(path), entry.file)))
  const merged = new Map([...previous, ...rendered].map(entry => [entry.file, entry]))
  const sorted = [...merged.values()].sort((a, b) => a.file.localeCompare(b.file))
  await writeFile(path, JSON.stringify(sorted, null, 2) + '\n')
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string' },
      site: { type: 'string', default: '.cache/visual/site' },
      replay: { type: 'string' },
    },
  })
  if (!values.out) throw Error('--out <dir> is required, so the baseline is never overwritten by accident')
  const out = resolve(root, values.out), site = resolve(root, values.site)
  if (!existsSync(resolve(site, 'index.html')))
    throw Error(`No build in ${site}. Run: npx vite build --outDir ${values.site} --emptyOutDir`)
  const all = values.replay ? await readJSON(resolve(values.replay)) : await plannedViews()
  // A positional argument is a building number or one view such as 043-street-east.
  const wanted = all.filter(entry => !positionals.length ||
    positionals.some(p => p === entry.number || `${p}.png` === entry.file))
  if (!wanted.length) throw Error('No view matches ' + positionals.join(' '))
  await mkdir(out, { recursive: true })

  const server = await serve(site)
  let browser
  const failed = []
  try {
    browser = await chromium.launch({
      executablePath: CHROME,
      args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
    })
    const context = await browser.newContext({
      viewport: SIZE, deviceScaleFactor: 1, serviceWorkers: 'block',
    })
    await context.addInitScript(quality => localStorage.setItem('caltech.quality', quality), QUALITY)
    for (const entry of wanted) {
      const started = Date.now()
      try {
        const { gpu, errors } = await capture(context, server.base, entry, resolve(out, entry.file))
        if (/swiftshader|llvmpipe/i.test(gpu)) throw Error('Software rendering: ' + gpu)
        await saveManifest(resolve(out, 'manifest.json'), [{
          ...entry, date: DATE, quality: QUALITY, ...SIZE, gpu, errors,
        }])
        console.log(`${entry.file} ${((Date.now() - started) / 1000).toFixed(1)}s` +
          (errors.length ? ` errors: ${errors.join(' | ')}` : ''))
      } catch (error) {
        failed.push(entry.file)
        console.error(`${entry.file} failed: ${error.message}`)
      }
    }
  } finally {
    await browser?.close()
    await server.stop()
  }
  console.log(`${wanted.length - failed.length} of ${wanted.length} views in ${out}`)
  if (failed.length) {
    console.error('Failed: ' + failed.join(', '))
    process.exitCode = 1
  }
}

await main()
