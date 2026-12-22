import { test, expect } from '@playwright/test'

function collectErrors(page) {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && /shader|WebGL/i.test(m.text())) errors.push(m.text())
  })
  return errors
}
test('a delayed speaker error belongs to the request that started it', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('./#rain')
  await page.click('#time', { timeout: 90000 })
  await page.click('#conditions')
  const audio = page.locator('#ambience')
  await page.evaluate(() => {
    const resume = AudioContext.prototype.resume
    AudioContext.prototype.resume = function () {
      AudioContext.prototype.resume = resume
      return new Promise((_, reject) => {
        window.lateError = () => reject(Error('Old output is gone'))
      })
    }
  })
  await audio.click()
  await expect(audio).toContainText('On')
  await audio.click()
  await expect(audio).toContainText('Off')
  await audio.click()
  await expect(audio).toContainText('On')
  await page.evaluate(() => window.lateError())
  await expect(audio).toContainText('On')
  await audio.click()
  await expect(audio).toContainText('Off')
  expect(errors).toEqual([])
})

test('rain, a real audio output meter and clear skies work without changing manual quality', async ({
  page,
}, info) => {
  const errors = collectErrors(page)
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'high')
    const connect = AudioNode.prototype.connect
    window.meters = []
    AudioNode.prototype.connect = function (dest, ...args) {
      if (this instanceof GainNode && dest === this.context.destination) {
        const meter = this.context.createAnalyser()
        connect.call(this, meter)
        window.meters.push(meter)
      }
      return connect.call(this, dest, ...args)
    }
  })
  await page.goto('./#rain')
  await page.click('#time', { timeout: 90000 })
  await expect(page.locator('#conditions small')).toHaveText('Rain')
  await page.screenshot({ path: info.outputPath('clock.jpg') })
  await page.click('#conditions')
  await expect(page.locator('#ambience')).toHaveAttribute('aria-pressed', 'false')
  const count = () => page.evaluate(() => window.meters.length)
  const initial = await count()
  await page.click('#ambience')
  await expect.poll(count).toBe(initial + 1)
  await expect
    .poll(() =>
      page.evaluate(() => {
        const meter = window.meters.at(-1)
        const data = new Float32Array(meter.fftSize)
        meter.getFloatTimeDomainData(data)
        return Math.max(...data)
      }),
    )
    .toBeGreaterThan(0.0005)
  await page.screenshot({ path: info.outputPath('sound.jpg') })
  await page.click('#ambience')
  const state = () => page.evaluate(() => window.meters.at(-1).context.state)
  await expect.poll(state).toBe('suspended')
  await page.click('#ambience')
  await expect.poll(state).toBe('running')
  expect(await count()).toBe(initial + 1)
  await page.click('#applyWeather')
  await page.goto('./#inside-051')
  await expect(page.locator('#roomType')).toContainText('Red Door')
  await page.click('#exitGym')
  await page.goto('./#stargazing')
  await page.click('#time')
  await expect(page.locator('#conditions small')).toHaveText('Clear · Sound on')
  await page.uncheck('#skyOptions [name=clear]')
  await expect(page.locator('#conditions small')).toHaveText('Scattered clouds · Sound on')
  await page.click('#conditions')
  await page.click('#ambience')
  await page.click('[data-weather=marine]')
  await page.click('#skyBack')
  await expect(page.locator('#conditions small')).toHaveText('Marine layer')
  await expect(page.locator('canvas[data-quality]')).toHaveAttribute('data-quality', 'high')
  expect(errors).toEqual([])
})

test.describe('offline weather on a phone', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 360, height: 680 } })
  test('adjust wind, rotate to landscape, stop rain and keep wet paving', async ({
    page,
    context,
  }, info) => {
    const errors = collectErrors(page)
    await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
    await page.goto('./#red-door')
    await page.tap('#settings', { timeout: 90000 })
    await expect(page.locator('#install')).toContainText('Ready offline')
    await context.setOffline(true)
    await page.goto('./#rain')
    await page.reload()
    await page.tap('#time', { timeout: 90000 })
    await page.tap('#conditions')
    await expect(page.locator('[data-weather=rain]')).toHaveAttribute('aria-pressed', 'true')
    await page.locator('#wind').press('Home')
    await expect(page.locator('#weather output')).toHaveText('0 m/s')
    await page.screenshot({ path: info.outputPath('phone.jpg') })
    await page.setViewportSize({ width: 680, height: 360 })
    await page.tap('[data-weather=after]')
    await page.locator('#wind').press('End')
    await expect(page.locator('#weather output')).toHaveText('9 m/s')
    await page.tap('#applyWeather')
    await expect(page.locator('canvas[data-quality]')).toHaveAttribute('data-quality', 'low')
    await page.screenshot({ path: info.outputPath('after.jpg') })
    await page.tap('#time')
    await expect(page.locator('#conditions small')).toHaveText('After rain')
    expect(errors).toEqual([])
  })
})
