// Test the real built assets under production origins without contacting either host.
import { chromium, expect } from '@playwright/test'
import { resolve, sep } from 'node:path'
import { access } from 'node:fs/promises'
import { protocol } from '../src/together/protocol.js'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  for (const [dir, site, status, expected] of [
    ['dist', 'https://caltech.world/', null, 'solo'],
    ['dist', 'https://robertboy18.github.io/caltech-explorer/', null, 'solo'],
    ['dist-hosted', 'https://caltech.world/', null, 'missing'],
    ['dist-hosted', 'https://caltech.world/', 'campus-room-v1', 'mismatch'],
    ['dist-hosted', 'https://caltech.world/', 'campus-room-v3', 'mismatch'],
    ['dist-hosted', 'https://caltech.world/', protocol, 'ready'],
  ]) {
    const page = await browser.newPage({
      serviceWorkers: 'block',
      viewport: { width: 840, height: 580 },
    })
    let probes = 0,
      errors = 0
    page.on('pageerror', () => errors++)
    await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== new URL(site).origin) return route.abort()
      if (url.pathname.startsWith('/_room/')) {
        probes++
        if (!status) return route.fulfill({ status: 404, body: '' })
        return route.fulfill({ json: { service: 'campus-rooms', protocol: status } })
      }
      const path = resolve(dir, url.pathname.slice(new URL(site).pathname.length) || 'index.html')
      if (!path.startsWith(resolve(dir) + sep)) return route.abort()
      try {
        await access(path)
      } catch {
        return route.fulfill({ status: 404, body: '' })
      }
      await route.fulfill({ path })
    })
    await page.goto(site + '#carts', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#interact')).toHaveText('Drive cart', { timeout: 90000 })
    if (expected === 'ready')
      await expect(page.locator('#together')).toBeVisible({ timeout: 15000 })
    else await expect(page.locator('#together')).toHaveCount(0)
    if (expected === 'mismatch')
      await expect(page.locator('#campusUpdate')).toContainText('version mismatch')
    expect(probes).toBe(expected === 'solo' ? 0 : 1)
    expect(errors).toBe(0)
    console.log(dir, site, expected, probes)
    await page.close()
  }
} finally {
  await browser.close()
}
