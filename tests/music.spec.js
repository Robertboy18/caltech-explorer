import { expect, test } from '@playwright/test'
import { tracks } from '../src/soundtrack/tracks.js'

const titlesOf = (pool) => tracks.filter((t) => t.pools.includes(pool)).map((t) => t.title)
const escape = (title) => title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const anyOf = (titles) => new RegExp('♪ (' + titles.map(escape).join('|') + ') ·')

// Meter the music bus, which is the only output at this level.
async function meter(page) {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (target, ...args) {
      if (this instanceof GainNode && this.gain.value.toFixed(2) === '0.54' && target === this.context.destination) {
        window.meter = this.context.createAnalyser()
        window.meter.fftSize = 32768
        connect.call(this, window.meter)
      }
      return connect.call(this, target, ...args)
    }
  })
}
const loudness = (page) =>
  page.evaluate(() => {
    const data = new Float32Array(window.meter.fftSize)
    window.meter.getFloatTimeDomainData(data)
    return 10 * Math.log10(data.reduce((sum, x) => sum + x * x, 0) / data.length + 1e-12)
  })
const card = (page) => page.locator('#nowPlaying')
test.use({ actionTimeout: 60000 })

async function open(page) {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await meter(page)
  await page.goto('/')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
  return errors
}

test('music plays a track for the time of day, quietly, and follows a moved sky', async ({ page }) => {
  const errors = await open(page)
  expect(await page.evaluate(() => performance.getEntriesByType("resource").filter((r) => r.name.includes("/music/")).length)).toBe(0)
  const fetched = []
  page.on('request', (r) => r.url().includes('/music/') && fetched.push(r.url()))
  await page.locator('#music').click()
  await expect(page.locator('#music')).toHaveAttribute('aria-pressed', 'true')
  // The specs open in the afternoon.
  await expect(card(page)).toHaveText(anyOf(titlesOf('day')))
  expect(fetched).toHaveLength(1)
  // Audible, and no louder than a background should be.
  await expect.poll(() => loudness(page)).toBeGreaterThan(-55)
  await page.waitForTimeout(3000)
  expect(await loudness(page)).toBeLessThan(-22)
  await page.locator('#time').click()
  await page.locator('.sky-moon').click()
  // Escape needs no settled frame, which a busy night scene may not offer.
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toBeHidden()
  await expect(card(page)).toHaveText(anyOf(titlesOf('night')), { timeout: 30000 })
  await page.locator('#music').click()
  await expect(page.locator('#music')).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => loudness(page)).toBeLessThan(-70)
  expect(errors).toEqual([])
})

test('a track can be chosen or skipped, and the composers are credited', async ({ page }) => {
  const errors = await open(page)
  await page.locator('#music').click()
  await expect(card(page)).toHaveText(/♪/)
  await page.locator('#settings').click()
  await expect(page.locator('#musicPiece optgroup')).toHaveCount(4)
  await page.locator('#musicPiece').selectOption({ label: 'Snowy Village' })
  await expect(card(page)).toHaveText(/♪ Snowy Village · Louswan/)
  await page.locator('#musicNext').click()
  await expect(page.locator('#musicPiece')).toHaveValue('auto')
  // Another track is named, not merely a request for one.
  await expect(card(page)).toHaveText(/^♪ (?!Snowy)/, { timeout: 30000 })
  await expect.poll(() => loudness(page)).toBeGreaterThan(-55)
  await page.locator('#musicCredits').click()
  await expect(page.locator('#musicCreditsList li')).toHaveCount(tracks.length)
  await expect(page.locator('#musicCreditsList')).toContainText('Copyright 2021 Joseph Collard')
  await expect(page.locator('dialog a[href="https://creativecommons.org/licenses/by/3.0/"]').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('without the recordings the original theme still plays', async ({ page }) => {
  await page.route('**/music/*.mp3*', (route) => route.abort())
  const errors = await open(page)
  await page.locator('#music').click()
  await expect(card(page)).toHaveText(/♪ Olive Walk \(original theme\)/, { timeout: 60000 })
  await expect.poll(() => loudness(page)).toBeGreaterThan(-55)
  // Failed downloads are reported by the browser; nothing else may be.
  expect(errors.filter((e) => !/Failed to load resource/.test(e))).toEqual([])
})
