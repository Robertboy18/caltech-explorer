// Node 24, after npm run build. Supply the saved baseline dist as argument one.
// Compare on the same device with other browsers and render jobs idle.
// Each run uses a clean profile, fixed camera, afternoon sky and a held turn.
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import { resolve } from 'node:path'
import { access } from 'node:fs/promises'
import { strict as assert } from 'node:assert'

const dirs = [process.argv[2], process.argv[3] || 'dist']
if (!dirs[0]) throw Error('Provide a baseline build directory')
for (const dir of dirs) await access(resolve(dir, 'index.html'))

async function sample(browser, url, mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 760 },
    isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block',
  })
  try {
    const requests = []
    page.on('request', req => {
      const path = new URL(req.url()).pathname
      if (path.includes('/music/')) requests.push(path)
    })
    const devtools = await page.context().newCDPSession(page)
    const heap = async () => Math.round((await devtools.send('Runtime.getHeapUsage')).usedSize / 1024)
    await page.addInitScript(() => {
      Date.now = () => Date.UTC(2026, 5, 21, 21, 30) + Math.floor(performance.now())
      localStorage.setItem('caltech.quality', 'low')
      localStorage.setItem('caltech.start', 'afternoon')
      localStorage.setItem('caltech.music', 'arcades-long')
      const decode = BaseAudioContext.prototype.decodeAudioData
      window.decodes = []
      BaseAudioContext.prototype.decodeAudioData = async function (data, ...args) {
        const start = performance.now(), bytes = data.byteLength
        const record = { bytes }
        window.decodes.push(record)
        const buffer = await decode.call(this, data, ...args)
        record.pcmBytes = buffer.numberOfChannels * buffer.length * 4
        record.ms = Math.round(performance.now() - start)
        return buffer
      }
    })
    const startup = async (reload = false) => {
      if (reload) await page.reload()
      else await page.goto(url + '#red-door')
      await page.waitForSelector('#loading', { state: 'detached', timeout: 120000 })
      return page.evaluate(() => Math.round(performance.now()))
    }
    const disabled = async () => {
      const counts = { requests: requests.length, decodes: await page.evaluate(() => window.decodes.length) }
      assert.deepEqual(counts, { requests: 0, decodes: 0 })
      return counts
    }
    const cold = await startup()
    const coldDisabled = await disabled()
    // The same fixed input on both versions, first silent and then playing.
    const turn = async () => {
      const key = 'ArrowRight'
      const heading = () => page.locator('#compass div').first().evaluate(el => el.style.transform)
      const initial = await heading()
      await page.keyboard.down(key)
      const rates = await page.evaluate(() => new Promise(resolve => {
        const start = performance.now(), ms = []
        let previous
        function tick(now) {
          if (now - start > 800 && previous) ms.push(now - previous)
          previous = now
          if (now - start < 5800) return requestAnimationFrame(tick)
          ms.sort((a, b) => a - b)
          const quantile = q => Math.round(ms[Math.floor(q * ms.length)] * 10) / 10
          resolve({ frames: ms.length, median: quantile(0.5), p95: quantile(0.95) })
        }
        requestAnimationFrame(tick)
      }))
      await page.keyboard.up(key)
      assert.notEqual(await heading(), initial, 'Camera did not turn')
      assert.ok(rates.frames > 0, 'No frames captured')
      return rates
    }
    const silent = await turn()
    const silentHeapKiB = await heap()
    const off = await disabled()
    const warm = await startup(true)
    const warmDisabled = await disabled()
    await page.locator('#music').click()
    await page.waitForFunction(() => document.querySelector('#nowPlaying')?.textContent.includes('♪'))
    const playing = await turn()
    const playingHeapKiB = await heap()
    const decodes = await page.evaluate(() => window.decodes)
    assert.ok(decodes.some(d => d.pcmBytes > 0))
    assert.ok(requests.some(path => path.endsWith('/music/arcades-long.mp3')))
    await page.locator('#music').click()
    await page.waitForTimeout(1000)
    const mutedHeapKiB = await heap()
    // JS heap samples exclude native audio memory. PCM bytes are the decoded
    // size of each buffer, not a measurement of how long it stays resident.
    return { mobile, cold, warm, coldDisabled, off, warmDisabled, decodes,
      silent, playing, silentHeapKiB, playingHeapKiB, mutedHeapKiB }
  } finally {
    await page.close()
  }
}

const repeats = Number(process.argv[4] ?? 3)
assert.ok(Number.isSafeInteger(repeats) && repeats > 0)
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  for (let run = 1; run <= repeats; run++) for (const mobile of [false, true]) {
    for (const index of mobile === (run % 2 === 1) ? [1, 0] : [0, 1]) {
      const server = await preview({ configFile: false, logLevel: 'error',
        build: { outDir: resolve(dirs[index]) }, preview: { host: '127.0.0.1', port: 0 } })
      try {
        const url = server.resolvedUrls.local[0]
        console.log(JSON.stringify({ run, build: dirs[index], ...await sample(browser, url, mobile) }))
      } finally {
        await server.close()
      }
    }
  }
} finally {
  await browser.close()
}
