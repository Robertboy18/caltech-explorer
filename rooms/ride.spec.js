import { readFileSync } from 'node:fs'
import { test, expect } from './roomTest.js'

const stops = JSON.parse(readFileSync(new URL('../src/gameplay/tours/stops.json', import.meta.url)))
const click = (page, name) => page.getByRole('button', { name, exact: true }).click()

async function visitor(page, url, errors) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value) => (window.invite = value) },
    })
  })
  await page.goto(url)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 60000 })
}

// Two 3D pages are slow on a busy machine. A stuck click should still fail.
test.use({ actionTimeout: 90000 })

test('a passenger is told where the driver is heading', async ({ page: driver, browser }) => {
  const errors = []
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const rider = await context.newPage()
  try {
    await visitor(driver, '/#carts', errors)
    await expect(driver.locator('#interact')).toHaveText('Drive cart')
    await click(driver, 'Play together')
    await click(driver, 'Create private room')
    await click(driver, 'Copy invitation')
    await visitor(rider, await driver.evaluate(() => window.invite), errors)
    await click(rider, 'Join room')
    await expect(rider.locator('.room-list')).toContainText('You')
    await click(rider, 'Close')
    await rider.evaluate(() => (location.hash = 'carts'))
    await expect(rider.locator('#interact')).toHaveText('Drive cart')
    // Keep the passenger's map open. Taking a parked cart must redraw it
    // even if the passenger never pans or changes zoom.
    await rider.keyboard.press('m')
    const map = rider.locator('#atlas canvas')
    await expect(map).toBeVisible()
    await map.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
    await map.evaluate(canvas => {
      const ctx = canvas.getContext('2d')
      const drawImage = ctx.drawImage.bind(ctx)
      ctx.drawImage = (...args) => {
        canvas.dataset.redrawn = 'yes'
        return drawImage(...args)
      }
    })
    await driver.keyboard.press('Escape')
    await driver.locator('#interact').click()
    await expect(driver.locator('#interact')).toHaveText('Park cart')
    await expect(map).toHaveAttribute('data-redrawn', 'yes')
    await rider.keyboard.press('Escape')
    await expect(rider.locator('#interact')).toHaveText('Ride along')
    await rider.locator('#interact').click()
    await expect(rider.locator('#interact')).toHaveText('Leave cart')

    // A passenger is not given the drive: the place is kept for afterwards.
    await rider.keyboard.press('m')
    await rider.locator('#routeModes button', { hasText: 'Walk' }).click()
    await rider.locator('#search').fill('Braun Gym')
    await rider.locator('#stops button').first().click()
    await expect(rider.locator('#routePreview [role=status]')).toContainText('you are riding along')
    await expect(rider.locator('#startTrip')).toHaveText('Go after the ride')
    await rider.keyboard.press('Escape')

    await driver.keyboard.press('m')
    await driver.locator('#routeModes button', { hasText: 'Walk' }).click()
    await driver.locator('#search').fill('Braun Gym')
    await driver.locator('#stops button').first().click()
    await driver.click('#startTrip')
    await expect(driver.locator('#routeReadout')).toContainText(/Drive · \d+ m|Park here/)

    const card = rider.locator('#tourInvite')
    await expect(card).toContainText(`Riding to ${stops.braun.name}`)
    await rider.screenshot({ path: '.cache/opus/ride-card.png' })

    await driver.getByRole('button', { name: 'End route' }).click()
    await expect(card).toHaveCount(0)
    await driver.keyboard.press('m')
    await driver.locator('#routeModes button', { hasText: 'Walk' }).click()
    await driver.locator('#search').fill('Braun Gym')
    await driver.locator('#stops button').first().click()
    await driver.click('#startTrip')
    await expect(card).toContainText('Riding to')
    await card.getByRole('button', { name: 'Dismiss' }).click()
    await expect(card).toHaveCount(0)
    await driver.locator('#interact').click()
    await rider.waitForTimeout(1000)
    await expect(card).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})
