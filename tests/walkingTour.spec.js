import { test, expect } from '@playwright/test'

test('walk independently, open a guide note, and resume the walk', async ({ page }) => {
  await page.goto('/#beckman')
  const note = page.locator('.tour-note')
  await note.locator('summary').click({ timeout: 90000 })
  await expect(note).toContainText('32 tapered columns')
  await expect(note.locator('a')).toHaveAttribute('href', /Walking_Tour_2024.pdf#page=3$/)

  const openTour = async () => {
    await page.keyboard.press('m')
    await page.locator('#types button', { hasText: 'Tour' }).click()
    await expect(page.locator('#stops button')).toHaveCount(21)
  }
  await openTour()
  await expect(page.locator('#stops .suggested')).toContainText('Beckman Institute')
  await page.locator('#stops button', { hasText: 'Moore Laboratory' }).click()
  await expect(note.locator('summary')).toContainText('Stop 6')
  await page.reload()
  await expect(note.locator('summary')).toContainText('Stop 1', { timeout: 90000 })
  await openTour()
  await expect(page.locator('#stops h4')).toContainText('2 of 21')
  await expect(page.locator('#stops .walked')).toHaveCount(2)
  await expect(page.locator('#stops .suggested')).toContainText('Beckman Institute')
})
