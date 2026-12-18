// Run from the checkout with Node 24. Hooks live only in this temporary Vite
// build. ROOT can be an archived revision with the same module boundaries.
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const root = resolve(process.env.ROOT || '.')
const run = process.argv[2] || 'current'
if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(run)) throw Error('Use a simple run name')
const dir = resolve('.cache/realism', run)
const quality = process.env.QUALITY || 'high'
await mkdir(dir, { recursive: true })
const outDir = resolve(dir, 'build')
const hooks = {
  name: 'local-camera-fixture',
  enforce: 'pre',
  transform(code, file) {
    if (process.env.TRIALS === '1' && file.endsWith('/src/relief.js'))
      return code.replace(
        'const enabled = renderer.shadowMap.enabled &&',
        'const enabled = scene.userData.qaMirror !== false &&',
      )
    if (file.endsWith('/src/places.js'))
      return code.replace(
        '    browse,',
        '    get point(){return here}, get current(){return room}, browse,',
      )
    if (file.endsWith('/src/main.js')) {
      return code
        .replace('const wet = waterEdges', "performance.mark('data-ready'); const wet = waterEdges")
        .replace('const updateSignals =', "performance.mark('campus-built'); const updateSignals =")
        .replace(
          'mountains(scene, terrain)',
          "performance.mark('routes-built'); mountains(scene, terrain)",
        )
        .replace(
          'frame(last)',
          "performance.mark('start-render'); frame(last); performance.mark('end-render')",
        )
        .replace('expose(scene, cam, low)', 'expose(scene, cam, low || qa.raw)')
        .replace('dt = Math.min(0.16, delta)', 'dt = qa.record ? 1/60 : Math.min(0.16, delta)')
        .replace(
          'function frame(now) {',
          `
        renderer.info.autoReset = false
        const qa = window.qa = {
          rooms, renderer, p, cam, setMode, scene, ground, keys, skyOptions,
          fixed(time) {
            syncClock = false
            speed = 0
            ms = Date.parse(time)
            drawn = null
          },
          get low(){return low}, photoMode, stats: [],
        }
        const gl=renderer.getContext(), timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
        const pending=[]
        function frame(now) {
          while (pending.length && gl.getQueryParameter(pending[0][0],gl.QUERY_RESULT_AVAILABLE)) {
            const [query,row]=pending.shift()
            if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) row[4]=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6
            gl.deleteQuery(query)
          }
          const q=timer && qa.record && qa.stats.length%4===0 ? gl.createQuery() : null
          if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT,q)
          renderer.info.reset()
          const t=performance.now()
          tick(now)
          if (q) gl.endQuery(timer.TIME_ELAPSED_EXT)
          if (qa.record) {
            const row = [now,performance.now()-t,renderer.info.render.calls,renderer.info.render.triangles]
            qa.stats.push(row)
            if (q) pending.push([q,row])
            if (qa.stats.length===qa.limit) {
              qa.record=false
              qa.keys[qa.input]=false
            }
          }
        }
        function tick(now) {`,
        )
    }
  },
}
await build({ root, plugins: [hooks], logLevel: 'error', build: { outDir, emptyOutDir: true } })
const server = await preview({
  root,
  build: { outDir },
  preview: { host: '127.0.0.1', port: 4195 },
  logLevel: 'error',
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'],
})
const viewport = { width: 1200, height: 740 }
const day = '2026-12-18T13:30:00-08:00',
  night = '2026-12-18T21:30:00-08:00'
const page = await browser.newPage({ viewport })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e)
})
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
await page.addInitScript(
  ({ quality, day }) => {
    let seed = 131
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    Date.now = () => Date.parse(day)
    if (quality) localStorage.setItem('caltech.quality', quality)
  },
  { quality: process.env.QUALITY || 'high', day },
)
const settle = (n = 5) =>
  page.evaluate(async (n) => {
    while (n--) await new Promise(requestAnimationFrame)
  }, n)
async function go(hash) {
  await page.evaluate((hash) => (location.hash = hash), hash)
  await page.waitForFunction((hash) => location.hash === '#' + hash, hash)
  await settle()
}
async function shot(name) {
  await settle()
  await page.locator('#world').screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
}
async function pose(x, z, yaw, pitch = -0.06) {
  await page.evaluate(
    ({ x, z, yaw, pitch }) => {
      Object.assign(qa.rooms.point, { x, z })
      Object.assign(qa.p, { yaw, pitch })
    },
    { x, z, yaw, pitch },
  )
}
async function outdoor(x, z, yaw, pitch, alt = 1.7) {
  await page.evaluate(
    (p) => {
      qa.setMode(1)
      Object.assign(qa.p, p)
    },
    { x, z, yaw, pitch, alt },
  )
}
async function exportScene() {
  const scene = await page.evaluate(() => {
    const { cam, scene } = qa.rooms.current,
      meshes = []
    scene.traverse((obj) => {
      if (!obj.isMesh || obj.isReflector) return
      const g = obj.geometry,
        m = obj.material
      meshes.push({
        name: obj.name,
        position: Array.from(g.attributes.position.array),
        uv: Array.from(g.attributes.uv.array),
        index: Array.from(g.index.array),
        matrices: obj.instanceMatrix
          ? Array.from(obj.instanceMatrix.array.slice(0, obj.count * 16))
          : obj.matrixWorld.toArray(),
        colors: obj.instanceColor
          ? Array.from(obj.instanceColor.array.slice(0, obj.count * 3))
          : m.color.toArray(),
        map: m.map?.image?.toDataURL(),
      })
    })
    return { camera: cam.matrixWorld.toArray(), fov: cam.fov, aspect: cam.aspect, meshes }
  })
  await writeFile(dir + '/reference.json', JSON.stringify(scene))
}
async function capture() {
  await page.evaluate(() => qa.photoMode(true))
  await page.addStyleTag({ content: '#hud {display:none !important}' })
  await shot('approach')
  await outdoor(137, 17.8, -2.47, 0.13)
  await shot('entrance')
  await outdoor(151.6, 14.1, -2.43, 0.08)
  await shot('terrace')
  await outdoor(142, 86, -0.13, 0.095)
  await shot('passage')
  await go('inside-051')
  await page.waitForSelector('body.room-view')
  await shot('arrival')
  // The original illustrative room had a different plan. Keep fixed coordinates
  // for direct comparisons and capture its counter head-on separately.
  await pose(0, 2.35, 0)
  await shot('aisle')
  await pose(-0.45, -4.36, 2.38, -0.052)
  await shot('counter')
  if (process.env.EXPORT_SCENE) await exportScene()
  await pose(-2.74, 4.36, 1.06, -0.12)
  await shot('table')
  await page.evaluate(() => qa.fixed('2026-12-18T09:00:00-08:00'))
  await pose(-0.45, -4.36, 2.38, -0.052)
  await shot('morning')
  await page.evaluate((t) => qa.fixed(t), day)
  await pose(0.04, 0.08, 1.58, -0.19)
  await shot('espresso')
  await pose(1.5, -3.38, 2.85, -0.04)
  await shot('reverse')
  await pose(0, 1.45, Math.PI, 0)
  await shot('exit')
  await pose(0, -0.74, -0.24, -0.1)
  await shot('original-bar')
  if (await page.evaluate(() => qa.rooms.current.blocked(0, -10) === false)) {
    await pose(0, -12, 3.12, -0.035)
    await shot('lounge')
    await pose(7.1, -2.05, 2.48, -0.12)
    await shot('shop')
  }
  await page.evaluate((t) => qa.fixed(t), night)
  await pose(-0.45, -4.36, 2.38, -0.052)
  await shot('evening')
  await pose(0, 1.45, Math.PI, 0)
  await shot('night-exit')
  await page.keyboard.press('Escape')
  await shot('returned')
  await go('inside-052')
  await shot('browne')
}
function percent(values, p) {
  return values.sort((a, b) => a - b)[Math.ceil(values.length * p) - 1]
}
async function sample(key, frames = 150) {
  // Drive the usual movement code at a fixed simulation step. Measure real
  // requestAnimationFrame intervals, including long frames, after warm-up.
  await page.evaluate(
    ({ key, frames }) => {
      qa.stats = []
      qa.input = key === 'w' ? 'KeyW' : key
      qa.limit = frames + 20
      qa.keys[qa.input] = true
      qa.record = true
    },
    { key, frames },
  )
  await page.waitForFunction(() => !qa.record, null, { timeout: 120000 })
  await settle(6)
  const data = await page.evaluate(() => {
    qa.record = false
    return qa.stats.slice(20)
  })
  const painted = data.filter((x) => x[2] > 0)
  if (painted.length < 0.95 * frames)
    throw Error('Too few active frames in ' + key + ': ' + painted.length)
  const gpu = painted.filter((x) => x[4] > 0).map((x) => x[4])
  const delta = data
    .slice(1)
    .map(([t, , calls], i) => (calls ? Math.round((t - data[i][0]) * 10) / 10 : null))
    .filter((v) => v !== null)
  return {
    frames: data.length,
    painted: painted.length,
    p50: percent(delta, 0.5),
    p95: percent(delta, 0.95),
    p99: percent(delta, 0.99),
    over33: delta.filter((v) => v > 33.5).length,
    gpuSamples: gpu.length,
    gpu95: gpu.length ? Math.round(percent(gpu, 0.95) * 10) / 10 : null,
    cpu95:
      Math.round(
        percent(
          painted.map((x) => x[1]),
          0.95,
        ) * 10,
      ) / 10,
    draws: percent(
      painted.map((x) => x[2]),
      0.5,
    ),
    triangles: percent(
      painted.map((x) => x[3]),
      0.5,
    ),
  }
}
async function memory() {
  return page.evaluate(() => ({
    ...qa.renderer.info.memory,
    programs: qa.renderer.info.programs.length,
    heap: performance.memory?.usedJSHeapSize,
  }))
}
async function start(reload = false) {
  if (reload) await page.reload()
  else await page.goto(server.resolvedUrls.local[0] + '#red-door')
  await page.waitForFunction(() => window.qa && !document.querySelector('#loading'), null, {
    timeout: 90000,
  })
  if (quality === 'low' && !(await page.evaluate(() => qa.low))) {
    await page.click('#settings')
    await page.click('#quality')
    await page.keyboard.press('Escape')
  }
  if ((await page.evaluate(() => qa.low)) !== (quality === 'low'))
    throw Error('Wrong graphics setting')
  const selected = await page.locator('#world').getAttribute('data-quality')
  if (selected && quality !== 'auto' && selected !== quality)
    throw Error('Wrong effective level: ' + selected)
  return page.evaluate((day) => {
    qa.fixed(day)
    const resources = performance.getEntriesByType('resource')
    return {
      phases: Object.fromEntries(
        performance.getEntriesByType('mark').map((m) => [m.name, Math.round(m.startTime)]),
      ),
      ready: Math.round(performance.now()),
      lastResponse: Math.round(Math.max(...resources.map((r) => r.responseEnd))),
      bytes: resources.reduce((s, r) => s + r.transferSize, 0),
      body: resources.reduce((s, r) => s + r.decodedBodySize, 0),
    }
  }, day)
}
async function bench(report) {
  report.warm = await start(true)
  const gl = await page.evaluate(() => {
    const gl = qa.renderer.getContext(),
      debug = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      gpu: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      gpuTimer: !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    }
  })
  Object.assign(report, gl)
  await go('bike')
  report.bike = await sample('w', 110)
  await go('browne-plaza')
  report.turn = await sample('ArrowRight')
  await outdoor(80, 172, -0.4, -0.45, 60)
  await page.keyboard.down('Shift')
  report.flight = await sample('w')
  await page.keyboard.up('Shift')
  await go('inside-051')
  report.indoor = await sample('ArrowRight')
  await page.keyboard.press('Escape')
  await settle()
  report.before = await memory()
  report.transitions = []
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('e')
    await page.waitForSelector('body.room-view')
    await settle(2)
    await page.keyboard.press('Escape')
    await settle(3)
    report.transitions.push(await memory())
  }
  await go('stargazing')
  await page.evaluate((t) => qa.fixed(t), night)
  report.night = await sample('ArrowRight')
}
// Isolate individual costs on the same hardware and in one browser. Use a
// separate run for timing and instrumentation to avoid skewing measurements.
async function trials(report) {
  const results = {}
  for (const variant of [
    'high',
    'resolution',
    'post',
    'shadows',
    'reflections',
    'balanced',
    'low',
    'maximum',
    'high-repeat',
  ]) {
    await page.evaluate((variant) => {
      const graphics = document.querySelector('#settings')
      graphics.click()
      const choice = document.querySelector('#quality')
      choice.value = ['balanced', 'low', 'maximum'].includes(variant) ? variant : 'high'
      choice.dispatchEvent(new Event('change'))
      document.querySelector('#close').click()
      if (variant === 'resolution') qa.renderer.setPixelRatio(0.83)
      qa.raw = variant === 'post'
      if (variant === 'shadows') qa.renderer.shadowMap.enabled = false
      qa.scene.userData.qaMirror = !['low', 'reflections'].includes(variant)
    }, variant)
    await go('bike')
    const bike = await sample('w', 100)
    await outdoor(80, 172, -0.4, -0.45, 60)
    await page.keyboard.down('Shift')
    const flight = await sample('w', 100)
    await page.keyboard.up('Shift')
    await shot(variant)
    await go('hall-pool')
    const pool = await sample('ArrowRight', 48)
    await shot(variant + '-pool')
    results[variant] = { bike, flight, pool }
    console.log(variant, JSON.stringify(results[variant]))
    await writeFile(dir + '/trials.json', JSON.stringify(results, null, 2))
    await go('browne-plaza')
  }
  report.trials = results
}
async function profile() {
  await go('bike')
  const result = await page.evaluate(async () => {
    const { renderer, scene } = qa,
      rows = {}
    const draw = renderer.renderBufferDirect
    renderer.renderBufferDirect = function (camera, s, g, m, obj, group) {
      const attributes = g.attributes
      const count = Math.min((g.index || attributes.position).count, g.drawRange.count)
      const kind = obj.isInstancedMesh
        ? 'instances'
        : obj.userData.staticTile
          ? 'terrain/decor'
          : obj.userData.range
            ? 'district'
            : g.type
      const id = kind + ' ' + m.type + ' ' + Object.keys(attributes).join(',')
      const item = (rows[id] ??= { calls: 0, triangles: 0 })
      item.calls++
      item.triangles += Math.floor(((obj.isInstancedMesh ? obj.count : 1) * count) / 3)
      return draw.call(this, camera, s, g, m, obj, group)
    }
    qa.p.yaw += 0.08
    await new Promise(requestAnimationFrame)
    renderer.renderBufferDirect = draw
    const buffers = new Map()
    scene.traverse((o) => {
      if (!o.geometry) return
      for (const a of [
        ...Object.values(o.geometry.attributes),
        o.geometry.index,
        o.instanceMatrix,
        o.instanceColor,
      ]) {
        if (a?.array) buffers.set(a.array.buffer, a.array.byteLength)
      }
    })
    return {
      rows: Object.entries(rows).sort((a, b) => b[1].triangles - a[1].triangles),
      scope:
        'Backing buffers of attached scene geometry, excluding inactive LODs, textures, render targets and driver allocations',
      used: [...buffers.values()].reduce((a, b) => a + b, 0),
      reserved: [...buffers.keys()].reduce((sum, b) => sum + b.byteLength, 0),
    }
  })
  await writeFile(dir + '/geometry.json', JSON.stringify(result, null, 2))
}

try {
  const report = {
    viewport,
    quality,
    day,
    nightTime: night,
    browser: browser.version(),
    cold: await start(),
    errors,
  }
  if (process.env.PROFILE === '1') {
    await profile()
  } else if (process.env.TRIALS === '1') {
    await profile()
    await go('browne-plaza')
    await trials(report)
  } else if (process.env.VISUAL_ONLY !== '1') await bench(report)
  console.log(JSON.stringify(report))
  await writeFile(dir + '/metrics.json', JSON.stringify(report, null, 2))
  if (process.env.TIMING_ONLY !== '1' && process.env.TRIALS !== '1') {
    await go('red-door')
    await page.evaluate((t) => {
      qa.fixed(t)
      Object.assign(qa.skyOptions, { dark: false, clear: false, names: false, lines: false })
    }, day)
    await capture()
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
  await server.close()
}
