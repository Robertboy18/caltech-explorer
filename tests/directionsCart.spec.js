import { test, expect } from '@playwright/test'

test('a walk keeps its destination through a cart ride and a photo', async ({ page }) => {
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
  await expect(hud).toContainText('Park to walk there')
  await hud.click()
  await expect(page.locator('#routePreview')).toContainText('Park the cart to continue.')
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
