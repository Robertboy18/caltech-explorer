import { test, expect } from '@playwright/test'

async function setup(page) {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    Date.now = () => Date.parse('2026-12-18T13:30-08:00')
    localStorage.setItem('caltech.quality', 'low')
    window.livePainters = 0
    window.Worker = class extends Worker {
      constructor(url, options) {
        super(url, options)
        this.painter = String(url).includes('diskWorker')
        if (this.painter) livePainters++
      }
      terminate() {
        if (this.painter) livePainters--
        super.terminate()
      }
    }
    const draw = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
      if (this.canvas.id === 'eyepiece' && image instanceof HTMLCanvasElement)
        window.paintedSize = image.width
      return draw.call(this, image, ...args)
    }
  })
  return errors
}
const ready = (page, name) =>
  expect(page.locator(`#eyepiece[data-target="${name}"]`)).toHaveAttribute('data-state', 'ready')
const closed = async (page) => {
  await expect(page.locator('#scope')).toHaveCount(0)
  expect(await page.evaluate(() => livePainters)).toBe(0)
}
const field = (page) => page.locator('#fieldWidth').innerText()

test('follow the Moon from the clock, find a star and aim the outdoor camera', async ({
  page,
}, info) => {
  const errors = await setup(page)
  await page.goto('./#stargazing')
  await page.click('#time', { timeout: 90000 })
  await page.click('#telescope')
  await ready(page, 'Moon')
  await expect(page.locator('#scopeTime')).toContainText('9:30 PM PT')
  await expect(page.locator('#coordinates')).toContainText('70.0%')
  const samples = () =>
    page.locator('#eyepiece').evaluate((c) => {
      const n = c.width,
        d = c.getContext('2d').getImageData(0, 0, n, n).data
      const intensity = (x, y) => d[4 * (Math.round(n * x) + n * Math.round(n * y))]
      return [intensity(0.69, 0.48), intensity(0.35, 0.26), intensity(0.5, 0.73)]
    })
  const upright = await samples()
  expect(upright[2]).toBeGreaterThan(upright[1] + 80)
  await page.click('#scopeNorth')
  await ready(page, 'Moon')
  expect(await samples()).not.toEqual(upright)
  await page.screenshot({ path: info.outputPath('north.jpg') })
  await page.click('#scopeLater')
  await ready(page, 'Moon')
  await expect(page.locator('#scopeTime')).toContainText('10:30 PM PT')
  await expect(page.locator('#targetName')).toHaveText('Moon')
  await page.click('#fieldWide')
  expect(await field(page)).toBe('62.0°')
  await page.locator('#eyepiece').click()
  await ready(page, 'Moon')
  expect(await field(page)).toMatch(/′$/)
  await page.fill('#objectName', 'vega')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('#targetName')).toHaveText('Vega')
  await expect(page.locator('#pointSky')).toBeDisabled()
  await page.fill('#objectName', 'Neptune')
  await page.keyboard.press('Enter')
  await ready(page, 'Neptune')
  await expect(page.locator('#observing')).toContainText('only shown in the telescope')
  await expect(page.locator('#pointSky')).toBeDisabled()
  await page.fill('#objectName', 'HR 2491')
  await page.keyboard.press('Enter')
  await ready(page, 2491)
  await expect(page.locator('#targetName')).toHaveText('Sirius')
  await expect(page.locator('#coordinates')).toContainText('HR 2491')
  // In this north-up, 62° field centered on Sirius, Rigel is right and
  // a little above center. Use the actual point rather than its label.
  await page.click('#fieldWide')
  await ready(page, 2491)
  const size = await page.locator('#eyepiece').evaluate((c) => c.clientWidth)
  const radius = size / 2 - 5
  await page.locator('#eyepiece').click({
    position: { x: size / 2 + 0.692 * radius, y: size / 2 - 0.2313 * radius },
  })
  await ready(page, 1713)
  await expect(page.locator('#targetName')).toHaveText('Rigel')
  await page.click('[data-object="2491"]')
  await page.click('#pointSky')
  await closed(page)
  await expect(page.locator('#time')).toContainText('10:30')
  await expect(page.locator('#modes .selected')).toContainText('Fly')
  await page.click('#time')
  await expect(page.locator('.sky-speed select')).toHaveValue('0')
  await page.click('#telescope')
  await ready(page, 2491)
  await page.click('[data-object=Saturn]')
  await ready(page, 'Saturn')
  expect(await page.evaluate(() => livePainters)).toBe(1)
  await page.click('#returnSky')
  await closed(page)
  await page.click('#telescope')
  await page.click('[data-object=Moon]')
  await ready(page, 'Moon')
  await page.keyboard.press('Escape')
  await closed(page)
  expect(errors).toEqual([])
})

test('a stalled lunar texture cannot block other planets and a missing map still shows phase', async ({
  page,
}) => {
  const errors = await setup(page)
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode
    HTMLImageElement.prototype.decode = function () {
      if (!this.src.includes('moon-')) return decode.call(this)
      return new Promise((_, reject) => {
        window.failMap = () => reject(new Error('unavailable'))
      })
    }
  })
  await page.goto('./#telescope')
  await page.waitForFunction(() => typeof window.failMap === 'function', null, { timeout: 90000 })
  await expect(page.locator('#eyepiece')).toHaveAttribute('data-state', 'drawing')
  await page.click('[data-object=Jupiter]')
  await ready(page, 'Jupiter')
  expect(
    await page
      .locator('#eyepiece')
      .evaluate((c) => c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data[0]),
  ).toBeGreaterThan(100)
  await page.evaluate(() => failMap())
  await page.click('[data-object=Moon]')
  await expect(page.locator('#eyepiece')).toHaveAttribute('data-state', 'limited')
  await expect(page.locator('#scopeCaption')).toContainText('phase only')
  await page.click('#close')
  await closed(page)
  expect(errors).toEqual([])
})

test.describe('phone telescope', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
  test('tap the altitude chart, keep the time through a target change and aim at night high', async ({
    page,
  }, info) => {
    const errors = await setup(page)
    await page.goto('./#telescope')
    await page.tap('#showNight', { timeout: 90000 })
    await page.tap('[data-object=Jupiter]')
    await ready(page, 'Jupiter')
    const slider = page.locator('#nightMinute')
    const when = page.locator('#scopeTime time')
    const point = page.locator('#pointSky')
    const dialog = page.locator('dialog')
    await expect(slider).toBeVisible()
    await expect(page.locator('#coordinates')).toBeHidden()
    expect(
      await dialog.evaluate((d) => [
        d.scrollWidth - d.clientWidth,
        d.scrollHeight - d.clientHeight,
      ]),
    ).toEqual([0, 0])
    await page.screenshot({ path: info.outputPath('night.jpg') })
    const box = await slider.boundingBox()
    await slider.tap({ position: { x: box.width / 3, y: box.height / 3 } })
    const selected = await when.getAttribute('datetime')
    expect(Date.parse(selected)).toBeLessThan(Date.parse('2026-12-19T04:10:00Z'))
    await expect(point).toBeDisabled()
    await page.tap('[data-object="2491"]')
    await expect(when).toHaveAttribute('datetime', selected)
    await expect(point).toBeEnabled()
    await slider.press('ArrowRight')
    await expect(when).toHaveAttribute(
      'datetime',
      new Date(Date.parse(selected) + 60000).toISOString(),
    )
    for (const [name, note] of [
      ['HR 4730', 'Below the horizon'],
      ['Polaris', 'Above the horizon'],
      ['Neptune', 'telescope only'],
    ]) {
      await page.fill('#objectName', name)
      await page.press('#objectName', 'Enter')
      await expect(page.locator('#observing')).toContainText(note)
      if (name !== 'Neptune') {
        await expect(page.locator('#nightRise')).toBeDisabled()
        await expect(page.locator('#nightSet')).toBeDisabled()
      }
      if (name === 'Polaris') await expect(point).toBeEnabled()
      else await expect(point).toBeDisabled()
    }
    await page.tap('[data-object=Jupiter]')
    for (const id of ['#nightRise', '#nightSet', '#nightBest']) {
      await page.tap(id)
      await expect(point).toBeEnabled()
    }
    const best = await when.getAttribute('datetime')
    expect(Math.abs(Date.parse(best) - Date.parse('2026-12-19T11:58Z'))).toBeLessThan(60000)
    await page.tap('#showNight')
    await expect(slider).toBeHidden()
    await expect(when).toHaveAttribute('datetime', best)
    await expect(page.locator('#coordinates')).toContainText('69.2°')
    const stamp = await page.locator('#scopeTime time').innerText()
    await point.tap()
    await closed(page)
    await expect(page.locator('#time')).toContainText(stamp.split(' PT')[0])
    expect(errors).toEqual([])
  })

  test('open offline, pinch the lens without zooming the page, then rotate and choose a satellite system', async ({
    page,
    context,
  }, info) => {
    const errors = await setup(page)
    await page.goto('./#red-door')
    await page.tap('#settings', { timeout: 90000 })
    await expect(page.locator('#install')).toContainText('Ready offline')
    await context.setOffline(true)
    await page.goto('./#telescope')
    await page.reload()
    await page.waitForSelector('#eyepiece', { timeout: 90000 })
    await ready(page, 'Moon')
    const dialog = page.locator('dialog')
    expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0)
    await page.tap('#showNight')
    await page.tap('#nightBest')
    await expect(page.locator('#scopeTime time')).toContainText('7:1')
    await page.tap('#showNight')
    await page.tap('#fieldWide')
    await ready(page, 'Moon')
    const box = await page.locator('#eyepiece').boundingBox()
    const session = await context.newCDPSession(page)
    const spread = (type, r) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: r
          ? [-1, 1].map((k, id) => ({
              id,
              x: box.x + box.width / 2 + k * r,
              y: box.y + box.height / 2,
            }))
          : [],
      })
    await spread('touchStart', 28)
    await spread('touchMove', 56)
    await spread('touchEnd')
    await ready(page, 'Moon')
    expect(parseFloat(await field(page))).toBeCloseTo(31, 0)
    expect(await page.evaluate(() => visualViewport.scale)).toBe(1)
    await page.screenshot({ path: info.outputPath('phone.jpg') })
    await page.setViewportSize({ width: 680, height: 360 })
    await page.tap('[data-object=Jupiter]')
    await ready(page, 'Jupiter')
    for (let k = 0; k < 3; k++) await page.tap('#lensOut')
    await expect(page.locator('#observing')).toContainText('Galilean moons')
    await expect(page.locator('#eyepiece')).toBeInViewport({ ratio: 0.95 })
    expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0)
    await page.screenshot({ path: info.outputPath('satellites.jpg') })
    await page.tap('#fieldTight')
    await ready(page, 'Jupiter')
    const landscape = await page.evaluate(() => paintedSize)
    expect(landscape).toBeGreaterThan(100)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect.poll(() => page.evaluate(() => paintedSize)).toBeGreaterThan(landscape)
    await ready(page, 'Jupiter')
    await page.tap('#returnSky')
    await closed(page)
    expect(errors).toEqual([])
  })
})
