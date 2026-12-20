import { test, expect } from '@playwright/test'

test.describe('ground vehicles on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('a cart follows the stick from sprint to braking, reverse and idle', async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() => {
      localStorage.setItem('caltech.quality', 'low')
      // Watch the real looping engine voice, not the ignition sample.
      window.rates = []
      // Keep the WebKit wrappers alive during this observation.
      const engines = new Set()
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) engines.add(this.playbackRate)
        return start.apply(this, args)
      }
      const set = AudioParam.prototype.setTargetAtTime
      AudioParam.prototype.setTargetAtTime = function (value, ...args) {
        if (engines.has(this)) window.rates.push(value)
        return set.call(this, value, ...args)
      }
    })
    await page.goto('/#carts')
    const action = page.locator('#interact')
    await expect(action).toHaveText('Drive cart', { timeout: 90000 })
    await action.tap()
    await expect(action).toHaveText('Park cart')
    const rates = () => page.evaluate(() => window.rates)
    await expect.poll(rates).toHaveLength(1)
    const [idle] = await rates()
    const rect = await page.locator('#stick').boundingBox()
    const drag = (dy) => page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2 + dy)
    await drag(0)
    await page.mouse.down()
    try {
      await drag(-64)
      await expect(page.locator('#stick')).toHaveClass(/sprinting/)
      expect(await page.evaluate(() => getSelection().isCollapsed)).toBe(true)
      await expect.poll(async () => Math.max(...(await rates()))).toBeGreaterThan(idle)
      await drag(34)
      await expect.poll(async () => Math.min(...(await rates()))).toBeLessThan(idle)
    } finally {
      await page.mouse.up()
    }
    await expect.poll(async () => (await rates()).at(-1)).toBe(idle)
    await action.tap()
    await expect(action).toHaveText('Drive cart')
    expect(errors).toEqual([])
  })
})
