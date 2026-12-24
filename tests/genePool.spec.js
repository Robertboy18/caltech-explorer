import { test, expect } from '@playwright/test'

test('the Gene Pool walk belongs to the Institute and links back to its bench', async ({
  page,
}) => {
  await page.goto('/#institute-pool')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 85000 })
  const card = page.locator('#card')
  await expect(card.locator('h3')).toHaveText('Beckman Institute')
  await card.locator('.tour-note summary').click()
  await expect(card.locator('.tour-note')).toContainText('double helix')
  await card.getByRole('link', { name: /Gene Pool bench/ }).click()
  await expect(page.locator('#interact')).toHaveText('Sit on bench')
  await page.keyboard.press('e')
  await expect(page.locator('#interact')).toHaveText('Stand up')
  await page.keyboard.press('e')
  await page.evaluate(() => (location.hash = 'beckman'))
  await expect(card.locator('h3')).toHaveText('Beckman Auditorium')
})
