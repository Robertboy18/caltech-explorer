import { expect, test } from '@playwright/test'
import { recordings, tracks } from '../src/soundtrack/tracks.js'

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
  expect(await page.locator('#musicPiece optgroup').evaluateAll(gs => gs.map(g => g.label)))
    .toEqual(['Morning', 'Day', 'Evening', 'Night', 'Games'])
  await expect(page.locator('#musicPiece optgroup option')).toHaveCount(recordings.length)
  await page.locator('#musicPiece').selectOption({ label: 'Snowy Village' })
  await expect(card(page)).toHaveText(/♪ Snowy Village · Louswan/)
  await page.locator('#musicNext').click()
  await expect(page.locator('#musicPiece')).toHaveValue('auto')
  // Another track is named, not merely a request for one.
  await expect(card(page)).toHaveText(/^♪ (?!Snowy)/, { timeout: 30000 })
  await expect.poll(() => loudness(page)).toBeGreaterThan(-55)
  await page.locator('#musicCredits').click()
  await expect(page.locator('#musicCreditsList li')).toHaveCount(recordings.length)
  await expect(page.locator('#musicCreditsList')).toContainText('Off the Clock')
  await expect(page.locator('#musicCreditsList')).toContainText('Night Lanes')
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

test('music stays idle until requested and personal ratings and volume survive a reload', async ({ page }) => {
  const requests = []
  page.on('request', r => {
    if (/\/(music|listen\/games)\/.*\.mp3/.test(r.url())) requests.push(r.url())
  })
  const errors = await open(page)
  const settings = async () => {
    await page.locator('#settings').click()
    await page.getByText('Listening preferences', { exact: true }).click()
  }
  const favorite = page.getByRole('button', { name: 'Favorite', exact: true })
  const less = page.getByRole('button', { name: 'Play less', exact: true })
  const volume = page.getByRole('slider', { name: 'Music volume' })
  await settings()
  await expect(favorite).toBeDisabled()
  await volume.press('ArrowLeft')
  await expect(volume).toHaveValue('99')
  expect(requests).toHaveLength(0)
  await page.keyboard.press('Escape')
  await page.locator('#music').click()
  await expect(card(page)).toHaveText(/♪/)
  await settings()
  await less.click()
  await expect(less).toHaveAttribute('aria-pressed', 'true')
  await favorite.click()
  await expect(less).toHaveAttribute('aria-pressed', 'false')
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await page.locator('#music').click()
  const before = requests.length
  await page.reload()
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
  await settings()
  await expect(volume).toHaveValue('99')
  expect(requests.length).toBe(before)
  await page.keyboard.press('Escape')
  await page.locator('#music').click()
  await expect(card(page)).toHaveText(/♪/)
  await settings()
  await expect(favorite).toHaveAttribute('aria-pressed', 'true')
  expect(errors).toEqual([])
})

test('the new mixes play from Settings and Auto returns to the sky after a fast track', async ({ page }) => {
  const requests = []
  page.on('request', req => {
    if (req.url().includes('/music/')) requests.push(new URL(req.url()).pathname)
  })
  const errors = await open(page)
  await page.locator('#settings').click()
  const select = page.locator('#musicPiece')
  await select.selectOption('off-the-clock')
  expect(requests).toHaveLength(0)
  await page.keyboard.press('Escape')
  await page.locator('#music').click()
  await expect(card(page)).toHaveText('♪ Off the Clock · Caltech World')
  await expect.poll(() => loudness(page)).toBeGreaterThan(-55)
  await page.locator('#settings').click()
  for (const [id, title] of [['quiet-hours', 'Quiet Hours'], ['after-hours', 'After Hours']]) {
    await select.selectOption(id)
    await expect(card(page)).toHaveText('♪ ' + title + ' · Caltech World')
    await page.waitForTimeout(2000)
    await expect.poll(() => loudness(page)).toBeGreaterThan(-55)
  }
  await select.selectOption('auto')
  await expect(card(page)).toHaveText(anyOf(titlesOf('day')))
  expect(requests.slice(0, 3)).toEqual(['/music/off-the-clock.mp3', '/music/quiet-hours.mp3', '/music/after-hours.mp3'])
  await page.keyboard.press('Escape')
  await page.locator('#music').click()
  await expect.poll(() => loudness(page)).toBeLessThan(-70)
  expect(errors).toEqual([])
})
