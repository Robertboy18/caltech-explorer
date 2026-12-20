import { test, expect } from '@playwright/test'

async function setup(page, hash = '#hunts') {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('./' + hash)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  return errors
}
const progress = (page) =>
  page.evaluate(
    () =>
      document.cookie
        .split(/;\s*/)
        .find((c) => c.startsWith('caltech_hunts_v1='))
        ?.split('=')[1],
  )
const button = (page, name) => page.locator('#hunt').getByRole('button', { name, exact: true })
async function hint(page) {
  const el = page.locator('#hunt-hint')
  if ((await el.getAttribute('open')) === null) await el.locator('summary').click()
}

test('a self-guided hunt preserves the route preview and never awards from flight or a stale tab', async ({
  page,
  context,
}) => {
  const errors = await setup(page, '#red-door')
  await page.click('#mini')
  await page.locator('#routeModes button', { hasText: 'Walk' }).click()
  await page.fill('#search', 'Braun Gym')
  await page.locator('#stops button').first().click()
  await page.click('#startTrip')
  const readout = page.locator('#routeReadout')
  await expect(readout).toContainText('Braun Gym')
  await page.click('#games')
  await page.locator('.game', { hasText: 'Campus hunts' }).click()
  await page.click('[data-chapter="0"]')
  await hint(page)
  await page.click('#hunt-route')
  await expect(page.locator('#routePreview')).toContainText('Beckman Auditorium')
  await expect(page.locator('#startTrip')).toHaveText('Start walk')
  await expect(page.locator('#finder > small')).toContainText('Simulator routes only')
  // Another tab pauses the hunt while a preview is ready to replace the route.
  await context.addCookies([{ name: 'caltech_hunts_v1', value: '-1.0.0', url: page.url() }])
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.locator('#routePreview')).toBeHidden({ timeout: 2000 })
  await page.click('#close')
  await expect(readout).toContainText('Braun Gym')
  await page.click('#games')
  await page.locator('.game', { hasText: 'Campus hunts' }).click()
  await page.click('[data-chapter="0"]')
  await hint(page)
  await page.click('#hunt-route')
  await page.locator('#routeModes button').last().click()
  await expect(page.locator('#startTrip')).toHaveText('Start ride')
  await page.click('#startTrip')
  await expect(readout).toContainText('Beckman Auditorium')
  await page.click('#games')
  await page.click('#hunt-pause')
  await page.click('#close')
  await expect(readout).toBeHidden()
  await page.goto('./#beckman-front')
  await expect(page.locator('.mode.selected')).toContainText('Fly')
  await page.click('#games')
  await page.locator('.game', { hasText: 'Campus hunts' }).click()
  await page.click('[data-chapter="0"]')
  await expect(page.locator('.answers')).toHaveCount(0)
  await hint(page)
  await page.click('#hunt-jump')
  await expect(page.locator('#games')).toHaveAttribute('data-near', 'true')
  await page.click('#games')
  await button(page, 'A square').click()
  await expect(page.locator('#hunt-feedback')).toHaveText(/another look/)
  expect(await progress(page)).toBe('0.0.0')
  await button(page, 'A circle').click()
  expect(await progress(page)).toBe('0.1.0')
  await page.click('#hunt-next')
  await expect(page.locator('#hunt')).toContainText('sustainability')
  // Simulate another tab resuming the other chapter before this page refocuses.
  const [cookie] = (await context.cookies()).filter((c) => c.name === 'caltech_hunts_v1')
  expect(cookie.sameSite).toBe('Lax')
  await context.addCookies([{ name: cookie.name, value: '1.1.2', url: page.url() }])
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.locator('#hunt')).toContainText('porch')
  await button(page, 'Other games').click()
  await expect(page.locator('.game').first()).toBeVisible()
  await page.click('#close')
  await page.click('#settings')
  await page.click('#clearVisits')
  expect(await progress(page)).toBeUndefined()
  await expect(page.locator('#games')).not.toHaveAttribute('data-clue')
  expect(errors).toEqual([])
})

test('a hash link can replace a hunt route preview before a pause', async ({ page }) => {
  const errors = await setup(page, '#red-door')
  await page.click('#games')
  await page.locator('.game', { hasText: 'Campus hunts' }).click()
  await page.click('[data-chapter="0"]')
  await hint(page)
  await page.click('#hunt-route')
  await expect(page.locator('#startTrip')).toHaveText('Start walk')
  await page.goto('./#hunts')
  await page.click('#hunt-pause', { timeout: 5000 })
  await expect(page.locator('.chapter')).toHaveCount(2)
  expect(errors).toEqual([])
})

test('a cart driver needs to park to follow a clue on a bike', async ({ page }) => {
  const errors = await setup(page, '#carts')
  await expect(page.locator('#interact')).toHaveText('Drive cart')
  await page.click('#interact')
  await expect(page.locator('#interact')).toHaveText('Park cart')
  await page.click('#games')
  await page.locator('.game', { hasText: 'Campus hunts' }).click()
  await page.click('[data-chapter="1"]')
  await hint(page)
  await page.click('#hunt-route')
  await page.locator('#routeModes button').last().click()
  await expect(page.locator('#routePreview')).toContainText(/park the cart/i, { timeout: 2000 })
  await expect(page.locator('#startTrip')).toBeHidden()
  expect(errors).toEqual([])
})

test.describe('campus hunts on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('answer offline, expand a visit, reload and complete both chapters in both orientations', async ({
    page,
    context,
  }) => {
    const errors = await setup(page)
    await page.tap('#close')
    await page.tap('#settings')
    await expect(page.locator('#install')).toContainText('Ready offline')
    await context.setOffline(true)
    await page.tap('#close')
    await page.tap('#games')
    await page.locator('.game', { hasText: 'Campus hunts' }).tap()
    const answers = [
      ['Patio umbrellas', 'Spokes', 'A round clock', 'A star'],
      ['A circle', 'Diagonal stripes', 'Boulders', 'Horizontal bands'],
    ]
    for (let chapter = 0; chapter < answers.length; chapter++) {
      await page.tap('[data-chapter="' + (1 - chapter) + '"]')
      for (let i = 0; i < 4; i++) {
        await hint(page)
        await page.tap('#hunt-jump')
        await expect(page.locator('#games')).toHaveAttribute('data-near', 'true')
        if (chapter === 0 && i === 0) {
          await expect(page.locator('#hunt-place')).toBeVisible()
          await expect(page.locator('#card article')).toBeHidden()
          await page.tap('#hunt-place')
          await expect(page.locator('#card .enterRoom')).toBeVisible()
        }
        if (chapter === 0 && i === 1) {
          await page.reload()
          await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
          await expect(page.locator('#games')).toHaveAttribute('data-clue', '2')
          await expect(page.locator('#hunt-place')).toBeVisible()
          await page.setViewportSize({ width: 680, height: 360 })
        }
        if (chapter === 0 && i === 3) await expect(page.locator('#switch-lights')).toBeVisible()
        await page.tap('#games')
        const choose = button(page, answers[chapter][i])
        await expect(choose).toBeInViewport({ ratio: 0.98 })
        await choose.tap()
        await expect(page.locator('#hunt-next')).toBeVisible()
        await page.tap('#hunt-next')
      }
      await expect(page.locator('.chapter').nth(1 - chapter)).toContainText('4 / 4')
    }
    expect(await progress(page)).toBe('-1.4.4')
    await expect(page.locator('#games')).not.toHaveAttribute('data-clue')
    expect(errors).toEqual([])
  })
})
