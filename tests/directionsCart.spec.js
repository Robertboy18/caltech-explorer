import { test, expect } from '@playwright/test'

test('a walk becomes a drive in a cart, and a walk again after it', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('./#carts')
  const action = page.locator('#interact')
  await expect(action).toHaveText('Drive cart', { timeout: 90000 })

  await page.keyboard.press('m')
  await page.locator('#routeModes button', { hasText: 'Walk' }).click()
  await page.locator('#search').fill('Braun Gym')
  await page.locator('#stops button').first().click()
  await page.click('#startTrip')
  const hud = page.locator('#routeReadout')
  await expect(hud).toContainText(/\d+ m · /)

  await action.click()
  await expect(action).toHaveText('Park cart')
  // A hidden readout keeps its old text, so check that it still shows.
  await expect(hud).toBeVisible()
  await expect(hud).toContainText('Braun Gym')
  // The same place, now by road, leaving a short walk at the far end.
  await expect(hud).toContainText(/Drive · \d+ m|Park here and walk \d+ m/)
  await hud.click()
  await expect(page.locator('#routePreview')).toContainText(/\d+ m drive · walk \d+ m/)
  await page.keyboard.press('Escape')

  await action.click()
  await expect(hud).toBeVisible()
  await expect(hud).toContainText(/\d+ m · /)

  await page.keyboard.press('p')
  await expect(page.locator('body')).toHaveClass(/photo/)
  await page.keyboard.press('p')
  await expect(page.locator('body')).not.toHaveClass(/photo/)
  await expect(hud).toBeVisible()
  await expect(hud).toContainText('Braun Gym')
  await expect(hud).toContainText(/\d+ m · /)
  expect(errors).toEqual([])
})

test('a reload keeps the destination and finds the way again', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('./#carts')
  await expect(page.locator('#interact')).toHaveText('Drive cart', { timeout: 90000 })
  await page.keyboard.press('m')
  await page.locator('#routeModes button', { hasText: 'Walk' }).click()
  await page.locator('#search').fill('Braun Gym')
  await page.locator('#stops button').first().click()
  await page.click('#startTrip')
  const hud = page.locator('#routeReadout')
  await expect(hud).toContainText(/\d+ m · /)

  await page.reload()
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
  await expect(hud).toContainText('Braun', { timeout: 30000 })
  await expect(hud).toContainText(/\d+ m · /, { timeout: 30000 })

  // Ending the trip is remembered too.
  await page.getByRole('button', { name: 'End route' }).click()
  await page.reload()
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
  await expect(page.locator('#interact')).toHaveText('Drive cart', { timeout: 90000 })
  await expect(hud).toBeHidden()
  expect(errors).toEqual([])
})
