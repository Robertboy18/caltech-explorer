import { test, expect } from '@playwright/test'

async function campus(page, errors) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('./')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 120000 })
}
async function practise(page, side) {
  // Phones show only the icon, so the button has no name there.
  await page.locator('#games').click()
  await page.locator('.game', { hasText: 'Hide-and-seek' }).click()
  await page.locator('#hideSetup button', { hasText: side }).click()
}

test('practice: seek computer beavers blindfolded first, then tag', async ({ page }) => {
  const errors = []
  await campus(page, errors)
  await practise(page, 'You seek')
  await expect(page.locator('#hideBlind')).toBeVisible()
  // No flying away while a round is on.
  await page.keyboard.press('2')
  await expect(page.locator('#hideBlind')).toHaveCount(0, { timeout: 90000 })
  await expect(page.locator('#hideBanner')).toContainText('Seek')
  await expect(page.locator('#interact')).toContainText('Tag')
  await page.screenshot({ path: '.cache/hide/practice-seeking.png' })
  await page.locator('#hideBanner button', { hasText: 'Quit practice' }).click()
  await expect(page.locator('#hideBanner')).toHaveCount(0)
  await page.keyboard.press('2')
  await expect(page.locator('#modes [aria-pressed="true"]')).toContainText('Fly')
  expect(errors).toEqual([])
})

test('practice: hide, crouch, and the computer comes looking', async ({ page }) => {
  const errors = []
  await campus(page, errors)
  await practise(page, 'You hide')
  await expect(page.locator('#hideBanner')).toContainText('Hide now')
  // Touch screens have a button; keyboards use C.
  const button = page.locator('#crouch')
  if (await button.isVisible()) await button.tap()
  else await page.keyboard.press('c')
  await page.screenshot({ path: '.cache/hide/practice-hiding.png' })
  await expect(page.locator('#hideBanner')).toContainText('Stay hidden', { timeout: 90000 })
  await page.locator('#hideBanner button', { hasText: 'Quit practice' }).click()
  await expect(page.locator('#hideBanner')).toHaveCount(0)
  expect(errors).toEqual([])
})
