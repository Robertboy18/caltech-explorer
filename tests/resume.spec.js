import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { inside } from '../src/engine/polygons.js'

const ready = (page) => expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
async function open(page) {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/')
  await ready(page)
}
async function reload(page) {
  await page.reload()
  await ready(page)
}
// The report file states the current view, whatever this build remembers.
async function report(page) {
  await page.locator('#settings').click()
  await page.locator('#report').click()
  const saved = page.waitForEvent('download')
  await page.locator('#reportText').click()
  const text = readFileSync(await (await saved).path(), 'utf8')
  await page.locator('#close').click()
  return text
}
async function view(page) {
  const text = await report(page)
  const [x, z, yaw, pitch, alt, mode] = text.match(/#at=([^\s]*)/)[1].split(',').map(Number)
  return { x, z, yaw, pitch, alt, mode }
}
async function hold(page, key, ms) {
  await page.keyboard.down(key)
  await page.waitForTimeout(ms)
  await page.keyboard.up(key)
}
async function walkOff(page) {
  await page.keyboard.press('1')
  await hold(page, 'w', 2000)
  await hold(page, 'ArrowRight', 500)
  // Let the last frame of movement land.
  await page.waitForTimeout(300)
  return view(page)
}
const near = (a, b) => {
  expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(.5)
  expect(Math.abs(Math.sin((a.yaw - b.yaw) / 2))).toBeLessThan(.02)
  expect(a.mode).toBe(b.mode)
}

test('a reload returns to the same place, heading and travel mode', async ({ page }) => {
  await open(page)
  const start = await view(page)
  const before = await walkOff(page)
  expect(before.mode).toBe(0)
  expect(Math.hypot(before.x - start.x, before.z - start.z)).toBeGreaterThan(5)
  await reload(page)
  near(await view(page), before)
})

test('a fresh visit, an address with a destination and Return to campus view are unchanged', async ({ page }) => {
  await open(page)
  const start = await view(page)
  await walkOff(page)
  // Typing the address again is a new visit.
  await page.goto('/')
  await ready(page)
  near(await view(page), start)
  await walkOff(page)
  await page.evaluate(() => history.replaceState(null, '', '/#turtles'))
  await reload(page)
  near(await view(page), { x: 7.88, z: 102, yaw: 0, mode: 1 })
  await page.evaluate(() => history.replaceState(null, '', '/'))
  await page.locator('#settings').click()
  await page.locator('#home').click()
  await reload(page)
  near(await view(page), start)
})

test.describe('a release that takes over during loading', () => {
  // Held requests must reach the page's own routes.
  test.use({ serviceWorkers: 'block' })

  test('does not bring back the last visit’s place', async ({ page }) => {
    await open(page)
    const start = await view(page)
    await walkOff(page)
    let holding = true
    await page.route('**/data/campus.json*', (route) => holding ? undefined : route.continue())
    // A new visit, then the reload the release makes before it has loaded.
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    holding = false
    await reload(page)
    near(await view(page), start)
  })
})

test('a room and a bike ride are picked up too', async ({ page }) => {
  await open(page)
  await page.keyboard.press('3')
  await hold(page, 'w', 1500)
  await page.waitForTimeout(3000)
  const riding = await view(page)
  expect(riding.mode).toBe(2)
  await reload(page)
  near(await view(page), riding)
  await page.evaluate(() => location.hash = '#inside-051')
  await expect(page.locator('#roomType')).toContainText('Red Door', { timeout: 90000 })
  await expect(page.locator('#exitGym')).toBeVisible()
  await page.evaluate(() => history.replaceState(null, '', '/'))
  await reload(page)
  await expect(page.locator('#roomType')).toContainText('Red Door')
  await expect(page.locator('#exitGym')).toBeVisible()
})

test('after a reload indoors, Exit returns to the door that was used', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#at=16.5,-287.5,1.57,-0.04,0,0,first')
  await ready(page)
  await page.locator('#interact', { hasText: /^Enter .*Bechtel/ }).click({ timeout: 90000 })
  await expect(page.locator('#exitGym')).toBeVisible({ timeout: 90000 })
  const indoors = (await report(page)).match(/#room=\S+/)[0]
  await page.evaluate(() => history.replaceState(null, '', '/'))
  await reload(page)
  await expect(page.locator('#exitGym')).toBeVisible()
  expect((await report(page)).match(/#room=\S+/)[0]).toBe(indoors)
  await page.locator('#exitGym').click()
  const outside = await view(page)
  expect(Math.hypot(outside.x - 16.5, outside.z + 287.5)).toBeLessThan(0.5)
})

test('a place that is now blocked is not restored', async ({ page }) => {
  const { buildings } = JSON.parse(readFileSync('public/data/campus.json', 'utf8'))
  // The middle of a large mapped building, well inside its walls.
  const solid = [...buildings].filter((b) => b.code).sort((a, b) => area(b) - area(a))
    .map((b) => ({ b, at: centre(b) })).find(({ b, at }) => inside(b.p, ...at) && !b.holes.some((ring) => inside(ring, ...at)))
  await open(page)
  const [x, z] = solid.at
  await page.evaluate((link) => {
    addEventListener('pagehide', () => sessionStorage.setItem('caltech.place', link))
    document.addEventListener('visibilitychange', () => sessionStorage.setItem('caltech.place', link))
  }, `#at=${x.toFixed(1)},${z.toFixed(1)},0.00,0.17,1.8,0`)
  await reload(page)
  const after = await view(page)
  expect(after.mode).toBe(0)
  expect(Math.hypot(after.x - x, after.z - z)).toBeLessThan(140)
  expect(Math.hypot(after.x - x, after.z - z)).toBeGreaterThan(.5)
})

function area({ p }) {
  return Math.abs(p.reduce((sum, [x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length]
    return sum + x * Z - X * z
  }, 0)) / 2
}
function centre({ p }) {
  return [0, 1].map((k) => p.reduce((sum, v) => sum + v[k], 0) / p.length)
}
