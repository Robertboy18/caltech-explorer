import { test, expect, devices } from '@playwright/test'

const phone = devices['Pixel 7']
test.use({ ...phone })

test('compact graphics ignore unchanged sizes and keep manual detail on rotation', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const view = page.locator('#world')
  const size = () =>
    view.evaluate((canvas) => ({
      width: canvas.width,
      height: canvas.height,
      display: [canvas.clientWidth, canvas.clientHeight],
      level: canvas.dataset.quality,
      preference: canvas.dataset.preference,
    }))
  await page.goto('./#inside-043')
  await page.locator('body.room-view').waitFor({ timeout: 90000 })
  await expect(view).toHaveAttribute('data-quality', 'low')
  const { width, height } = phone.viewport
  expect(await size()).toEqual({
    width: Math.floor(width * 0.66),
    height: Math.floor(height * 0.66),
    display: [width, height],
    level: 'low',
    preference: 'auto',
  })
  const repeats = await view.evaluate((canvas) => {
    const watch = new MutationObserver(() => {})
    watch.observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] })
    for (let i = 0; i < 15; i++) window.dispatchEvent(new Event('resize'))
    const count = watch.takeRecords().length
    watch.disconnect()
    return count
  })
  expect(repeats).toBe(0)
  await page.tap('#settings')
  await page.selectOption('#quality', 'maximum')
  await page.tap('#close')
  for (const [w, h] of [
    [height, width],
    [width, height],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    await expect.poll(size).toEqual({
      width: w * 2,
      height: h * 2,
      display: [w, h],
      level: 'maximum',
      preference: 'maximum',
    })
  }
  await page.tap('#settings')
  await page.selectOption('#quality', 'auto')
  await page.tap('#close')
  await expect(view).toHaveAttribute('data-quality', 'low')
  await page.setViewportSize({ width: height, height: width })
  await expect.poll(size).toEqual({
    width: Math.floor(height * 0.66),
    height: Math.floor(width * 0.66),
    display: [height, width],
    level: 'low',
    preference: 'auto',
  })
  expect(errors).toEqual([])
})
