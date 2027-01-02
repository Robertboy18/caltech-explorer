import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { once } from 'node:events'

// Change releases on one origin without closing any tabs. Use the real
// worker and update code with a small stand-in for the WebGL scene.
test('returning visitors get a complete release while other tabs stay playable', async ({ context, page }) => {
  const worker = await readFile('src/app/offline-worker.js', 'utf8')
  const install = await readFile('src/app/install.js', 'utf8')
  let version = 1
  let broken = false
  // How long the host takes to answer the update check. Infinity never does.
  let lag = 0
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.url === '/campus/sw.js') {
      res.setHeader('Content-Type', 'text/javascript')
      const script = 'const revision = "' + String(version).repeat(20) + '", integrity = {}, files = ["index.html", "install.js", "data.json", "data/relief.bin", "data/heights.packed"]\n' + worker
      if (lag !== Infinity) setTimeout(() => res.end(script), lag)
    } else if (req.url === '/campus/install.js') {
      res.setHeader('Content-Type', 'text/javascript')
      res.end(install)
    } else if (req.url.startsWith('/campus/data/relief.bin')) {
      res.end(Buffer.alloc(1001 * 1201 * 2))
    } else if (req.url === '/campus/data.json') {
      res.statusCode = broken ? 503 : 200
      res.end(String(version))
    } else if (req.url.startsWith('/campus/')) {
      res.setHeader('Content-Type', 'text/html')
      res.end(`<html data-release="${String(version).repeat(20)}"><div id="loading"></div><output></output><script type="module">
        import { checkForUpdate, saveCampus } from './install.js'
        await checkForUpdate()
        document.querySelector('output').textContent = '${version}:' + await (await fetch('./data.json')).text()
        document.querySelector('#loading').remove()
        await saveCampus()
      </script>`)
    } else {
      res.writeHead(404).end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/campus/?source=app#inside-093'
    await page.goto(url)
    await expect(page.locator('output')).toHaveText('1:1')
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await page.evaluate(() => localStorage.setItem('caltech.quality', 'low'))
    version = 2
    const visitor = await context.newPage()
    await visitor.goto(url)
    await expect(visitor.locator('output')).toHaveText('2:2')
    await expect(visitor).toHaveURL(url)
    expect(await visitor.evaluate(() => localStorage.getItem('caltech.quality'))).toBe('low')
    await expect(page.locator('output')).toHaveText('1:1')
    await page.getByRole('button', { name: /update ready/i }).click()
    await expect(page.locator('output')).toHaveText('2:2')
    version = 3
    broken = true
    await visitor.reload()
    await expect(visitor.locator('output')).toHaveText('2:2')
    await context.setOffline(true)
    await visitor.reload()
    await expect(visitor.locator('output')).toHaveText('2:2')

    // A slow host delivers the next release after play has started, so the
    // visitor chooses when to reload.
    version = 2
    broken = false
    await context.setOffline(false)
    await visitor.evaluate(async () => (await navigator.serviceWorker.ready).update())
    version = 4
    lag = 1500
    const slow = await context.newPage()
    await slow.goto(url)
    await expect(slow.locator('output')).toHaveText('2:2')
    await slow.getByRole('button', { name: /update ready/i }).click()
    await expect(slow.locator('output')).toHaveText('4:4')

    // A host that never answers does not keep the saved campus from opening.
    lag = Infinity
    await slow.reload()
    await expect(slow.locator('output')).toHaveText('4:4')
  } finally {
    server.close()
    server.closeAllConnections()
  }
})
