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

test('a daytime visit offers nothing, and the afternoon can be kept', async ({ page }) => {
  // 11:00 am in Pasadena.
  await page.clock.setFixedTime(new Date('2026-06-21T18:00:00Z'))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/')
  await ready(page)
  await expect(page.locator('#time')).toContainText('11:00')
  await expect(page.locator('#daylight')).toHaveCount(0)
  await page.locator('#settings').click()
  await page.locator('#openingTime').selectOption('afternoon')
  await page.reload()
  await ready(page)
  await expect(page.locator('#time')).toContainText('2:30')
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
