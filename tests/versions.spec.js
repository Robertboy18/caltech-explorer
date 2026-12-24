import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { extname } from 'node:path'

// Exercise the real worker under a project path on an isolated loopback
// origin. Give each release its own app entry, lazy chunk and survey text.
function releases() {
  const files = new Map(
    readdirSync('dist', { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => {
        const path = e.parentPath + '/' + e.name
        return [path.slice(5), readFileSync(path)]
      }),
  )
  const original = files
    .get('sw.js')
    .toString()
    .match(/^const revision = "([a-f0-9]{20})"/)[1]
  const digest = (bytes) => 'sha256-' + createHash('sha256').update(bytes).digest('base64')
  const landmarks = files.get('data/landmarks.json')
  const survey = (version) => {
    const list = JSON.parse(landmarks)
    list[22].text = 'Saved survey ' + version
    return JSON.stringify(list)
  }
  const types = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.json': 'application/json',
    '.webmanifest': 'application/manifest+json',
    '.woff2': 'font/woff2',
  }
  let version = 'a',
    fail = false
  const rewrite = (bytes) =>
    bytes
      .toString()
      .replaceAll(original, version.repeat(20))
      .replace(/\b(index|hunts)-([\w-]+\.js)\b/g, version + '-$1-$2')
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1')
    res.setHeader('Cache-Control', 'no-store')
    if (url.pathname === '/control') {
      res.setHeader('Content-Type', 'text/html')
      res.end('<title>Update observer</title>')
      return
    }
    if (!url.pathname.startsWith('/world/')) {
      res.writeHead(404).end()
      return
    }
    const key = (url.pathname.slice(7) || 'index.html').replace(
      'assets/' + version + '-',
      'assets/',
    )
    if (!files.has(key) || (fail === 'failed' && key === 'data/landmarks.json')) {
      res.writeHead(503).end()
      return
    }
    res.setHeader('Content-Type', types[extname(key)] || 'application/octet-stream')
    let data = files.get(key)
    if (/\.js$|\.html$/.test(key)) data = rewrite(data)
    if (key === 'sw.js') {
      data = data.replace(digest(landmarks), digest(survey(version)))
      for (const [path, bytes] of files) {
        if (path.startsWith('assets/') && path.endsWith('.js'))
          data = data.replace(digest(bytes), digest(rewrite(bytes)))
      }
    }
    if (fail === 'chunk' && key.startsWith('assets/') && key.endsWith('.js'))
      data = '<title>File missing</title>'
    if (key === 'data/landmarks.json') data = survey(fail === 'mismatch' ? 'wrong' : version)
    res.end(data)
  })
  return {
    async start() {
      await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
      return 'http://127.0.0.1:' + server.address().port
    },
    publish(id, broken = false) {
      version = id
      fail = broken
    },
    close() {
      server.close()
      server.closeAllConnections()
    },
  }
}
test('keep one complete earlier edition, let open tabs finish and recover offline', async ({
  context,
  page,
}) => {
  const site = releases()
  const origin = await site.start()
  const root = origin + '/world/'
  const errors = []
  async function visitor() {
    const tab = await context.newPage()
    tab.on('pageerror', (e) => errors.push(e.message))
    return tab
  }
  const check = async (tab, id) => {
    await expect(tab.locator('#card')).toContainText('Saved survey ' + id, { timeout: 90000 })
    expect(await tab.locator('html').getAttribute('data-release')).toBe(id.repeat(20))
    expect(await tab.locator('script[type="module"]').first().getAttribute('src')).toContain(
      '/' + id + '-index-',
    )
  }
  const prepare = async (id, broken = false) => {
    site.publish(id, broken)
    return page.evaluate(async (url) => {
      const reg = await navigator.serviceWorker.getRegistration(url)
      await reg.update()
      const pending = reg.installing || reg.waiting
      if (!pending) return 'none'
      return new Promise((resolve) => {
        const check = () => {
          if (['redundant', 'installed'].includes(pending.state)) resolve(pending.state)
        }
        pending.addEventListener('statechange', check)
        check()
      })
    }, root)
  }
  // Seeing an active worker isn't enough. Wait until the intended
  // edition has finished writing its marker and pruning older caches.
  const activated = (id) =>
    expect
      .poll(
        () =>
          page.evaluate(
            async ({ url, id }) => {
              const reg = await navigator.serviceWorker.getRegistration(url)
              if (reg?.active?.state !== 'activated' || reg.waiting || reg.installing) return false
              return new Promise((resolve) => {
                const { port1, port2 } = new MessageChannel()
                const timer = setTimeout(() => {
                  port1.close()
                  resolve(false)
                }, 1000)
                port1.onmessage = (e) => {
                  clearTimeout(timer)
                  port1.close()
                  resolve(e.data?.current === id)
                }
                reg.active.postMessage('campus-editions', [port2])
              })
            },
            { url: root, id: id.repeat(20) },
          ),
        { timeout: 15000 },
      )
      .toBe(true)
  try {
    await page.goto(origin + '/control')
    // Other project scopes must survive cleanup.
    await page.evaluate(async () => {
      await caches.open('caltech-explorer:' + location.origin + '/another/:keep')
    })
    const a = await visitor()
    await a.goto(root + '#red-door')
    await check(a, 'a')
    await a.click('#settings')
    await expect(a.locator('#install')).toContainText('Ready offline')
    expect(await prepare('f', 'failed')).toBe('redundant')
    expect(await prepare('d', 'mismatch')).toBe('redundant')
    expect(await prepare('e', 'chunk')).toBe('redundant')
    expect(await prepare('b')).toBe('installed')
    await a.click('#close')
    await check(a, 'a')
    // The origin now serves B. If A loses a file it must not silently
    // replace its own survey with B's bytes.
    expect(
      await a.evaluate(async (root) => {
        const name = 'caltech-explorer:' + root + ':' + 'a'.repeat(20)
        const cache = await caches.open(name)
        const key = root + 'data/landmarks.json'
        const original = await cache.match(key)
        await cache.delete(key)
        try {
          const r = await fetch(key + '?v=' + 'a'.repeat(20), { cache: 'reload' })
          return r.ok
        } catch {
          return false
        } finally {
          await cache.put(key, original)
        }
      }, root),
    ).toBe(false)
    await a.close()
    await activated('b')
    const b = await visitor()
    await b.goto(root + '?source=app#red-door')
    await check(b, 'b')
    await b.evaluate(async (root) => {
      const cache = await caches.open('caltech-explorer:' + root + ':' + 'b'.repeat(20))
      const url = (await cache.keys()).find(
        (r) => r.url.includes('/assets/ui-') && r.url.endsWith('.js'),
      ).url
      await cache.delete(url)
    }, root)
    await b.click('#settings')
    await expect(b.locator('#install')).toContainText('Offline copy incomplete')
    await b.click('#diagnostics')
    await expect(b.locator('#restore-campus')).toHaveText(/previous/i)
    await expect(b.locator('#save-status')).toContainText('incomplete')
    await context.setOffline(true)
    await b.click('#repair-campus')
    await expect(b.locator('#save-status')).toContainText('Repair unavailable')
    await b.click('#restore-campus')
    await check(b, 'a')
    expect(new URL(b.url()).searchParams.get('source')).toBe('app')
    expect(new URL(b.url()).hash).toBe('#red-door')
    await b.click('#games')
    await b.locator('.game', { hasText: 'Campus hunts' }).click()
    await expect(b.locator('.chapter')).toHaveCount(2)
    expect(
      await b.evaluate(() =>
        performance.getEntriesByType('resource').some((e) => e.name.includes('/a-hunts-')),
      ),
    ).toBe(true)
    await b.click('#close')
    const second = await visitor()
    await second.goto(root + '#red-door')
    await check(second, 'b')
    // Without an entry script, no main menu can open. The HTML carries
    // its own recovery controls. Shorten only the long-load timer.
    await second.evaluate(async (root) => {
      const cache = await caches.open('caltech-explorer:' + root + ':' + 'b'.repeat(20))
      await cache.delete(document.querySelector('script[type="module"]').src)
    }, root)
    const stalled = await context.newPage()
    await stalled.addInitScript(() => {
      const later = window.setTimeout
      window.setTimeout = (cb, ms, ...args) => later(cb, ms === 16000 ? 150 : ms, ...args)
    })
    await stalled.goto(root + '?source=app#red-door')
    await expect(stalled.locator('#retry')).toBeVisible()
    await stalled.getByText('Open previous offline copy').click({ timeout: 5000 })
    await check(stalled, 'a')
    await stalled.close()
    await b.reload()
    await check(b, 'a')
    await b.click('#settings')
    await b.click('#diagnostics')
    await expect(b.locator('#save-status')).toContainText('incomplete')
    await context.setOffline(false)
    await b.click('#repair-campus')
    await expect(b.locator('#repair-campus')).toBeHidden()
    await context.setOffline(true)
    await expect(b.locator('#restore-campus')).toHaveText(/current/i)
    await b.click('#restore-campus')
    await check(b, 'b')
    expect(new URL(b.url()).searchParams.get('restore')).toBe(null)
    // An unreadable record should also recover from the built-in manifest.
    await b.evaluate(async (root) => {
      const cache = await caches.open('caltech-explorer:' + root + ':' + 'b'.repeat(20))
      await cache.put(root + '.offline-edition', new Response(''))
    }, root)
    await b.click('#settings')
    await b.click('#diagnostics')
    await expect(b.locator('#restore-campus')).toHaveText(/previous/i)
    await b.click('#close')
    // Evict the entry point and metadata together. A normal navigation
    // must still reach A offline, repair B on request and return to it.
    await b.evaluate(async (root) => {
      const cache = await caches.open('caltech-explorer:' + root + ':' + 'b'.repeat(20))
      await cache.delete(root)
      await cache.delete(root + '.offline-edition')
    }, root)
    await b.reload()
    await check(b, 'a')
    await b.click('#settings')
    await b.click('#diagnostics')
    await expect(b.locator('#save-status')).toContainText('incomplete')
    await context.setOffline(false)
    await b.click('#repair-campus')
    await expect(b.locator('#restore-campus')).toHaveText(/current/i)
    await context.setOffline(true)
    await b.click('#restore-campus')
    await check(b, 'b')
    await context.setOffline(false)
    await second.close()
    expect(await prepare('c')).toBe('installed')
    await b.close()
    await activated('c')
    const names = await page.evaluate(() => caches.keys())
    expect(
      names.filter((name) => name.startsWith('caltech-explorer:' + root + ':')).sort(),
    ).toEqual(['b', 'c'].map((id) => 'caltech-explorer:' + root + ':' + id.repeat(20)))
    expect(names).toContain('caltech-explorer:' + origin + '/another/:keep')
    // Evict a single file from B. Neither a partial edition nor a stale
    // A bookmark should be served as a working saved version.
    await page.evaluate(
      async ({ url, b }) => {
        const cache = await caches.open('caltech-explorer:' + url + ':' + b)
        await cache.delete(url + 'data/stars.json')
      },
      { url: root, b: 'b'.repeat(20) },
    )
    const c = await visitor()
    await c.goto(root + '?restore=previous#red-door')
    await check(c, 'c')
    await c.click('#settings')
    await c.click('#diagnostics')
    await expect(c.locator('#save-status')).toContainText(/unavailable/i)
    await expect(c.locator('#restore-campus')).toBeHidden()
    await c.goto(root + '?restore=' + 'a'.repeat(20) + '#red-door')
    await check(c, 'c')
    expect(errors).toEqual([])
  } finally {
    site.close()
  }
})
