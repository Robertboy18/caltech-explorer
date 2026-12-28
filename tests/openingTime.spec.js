import { expect, test } from '@playwright/test'

// A first visit, with nothing remembered.
test.use({ storageState: { cookies: [], origins: [] } })

const ready = (page) => expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })

test('a night visit opens at night and offers daylight once', async ({ page }) => {
  // 11:05 pm in Pasadena.
  await page.clock.setFixedTime(new Date('2026-12-25T07:05:00Z'))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/')
  await ready(page)
  await expect(page.locator('#time')).toContainText('11:05')
  await page.getByRole('button', { name: /See daylight/ }).click()
  await expect(page.locator('#time')).toContainText('2:30')
  await expect(page.locator('#daylight')).toHaveCount(0)
})

test('a daytime visit offers nothing, and the menu links to the source', async ({ page }) => {
  // 11:00 am in Pasadena.
  await page.clock.setFixedTime(new Date('2026-06-21T18:00:00Z'))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/')
  await ready(page)
  await expect(page.locator('#time')).toContainText('11:00')
  await expect(page.locator('#daylight')).toHaveCount(0)
  await page.locator('#settings').click()
  await expect(page.locator('dialog')).not.toContainText('Visits open at')
  await expect(page.locator('dialog')).toContainText('Reset walk')
  const source = page.getByRole('link', { name: 'Source Code' })
  await expect(source).toHaveAttribute('href', 'https://github.com/Robertboy18/caltech-explorer/tree/main')
  await expect(source).toHaveAttribute('target', '_blank')
  // Last in the menu.
  await expect(page.locator('dialog > :last-child')).toHaveText('Source Code')
})

test('a game that takes over the clock withdraws the daylight offer', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-25T07:05:00Z'))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/')
  await ready(page)
  await expect(page.locator('#daylight')).toBeVisible()
  await page.locator('#games').click()
  await page.locator('.game').first().click()
  await page.getByRole('button', { name: 'Begin search' }).click()
  // Well inside the offer's thirty seconds.
  await expect(page.locator('#daylight')).toHaveCount(0, { timeout: 5000 })
})

test.describe('night arrivals on a landscape phone', () => {
  test.use({ viewport: { width: 843, height: 389 }, isMobile: true, hasTouch: true })

  test('the daylight offer stays out of the way of the room exit', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-25T07:05:00Z'))
    await page.addInitScript(() => localStorage.setItem('caltech.quality', 'performance'))
    await page.goto('/#building-093')
    await ready(page)
    await expect(page.locator('#daylight')).toBeVisible()
    await expect(page.locator('#interact')).toContainText('Moore')
    await page.tap('#interact')
    await expect(page.locator('#roomType')).toContainText('Marandi optics lab')
    await expect(page.locator('#daylight')).toBeHidden({ timeout: 2000 })
    await page.tap('#exitGym', { timeout: 5000 })
    await expect(page.locator('body')).not.toHaveClass(/indoors/)
    await expect(page.locator('#interact')).toContainText('Moore')
  })
})
