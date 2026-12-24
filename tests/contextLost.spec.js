import { expect, test } from '@playwright/test'

async function open(page) {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
}
const lose = (page) => page.evaluate(() => {
  const gl = document.querySelector('#world').getContext('webgl2')
  // The extension cannot be fetched again while the context is lost.
  window.graphics = gl.getExtension('WEBGL_lose_context')
  window.graphics.loseContext()
})
const restore = (page) => page.evaluate(() => window.graphics.restoreContext())
const notice = (page) => page.getByRole('status').filter({ hasText: 'The 3D view stopped.' })

test('a lost graphics context is explained, and the notice goes when it returns', async ({ page }) => {
  await open(page)
  await lose(page)
  await expect(notice(page)).toBeVisible({ timeout: 12000 })
  await expect(notice(page).getByRole('button', { name: 'Reload' })).toBeVisible()
  await restore(page)
  await expect(notice(page)).toHaveCount(0)
})

test('a context that comes straight back says nothing', async ({ page }) => {
  await open(page)
  await lose(page)
  await page.waitForTimeout(500)
  await restore(page)
  await page.waitForTimeout(4000)
  await expect(notice(page)).toHaveCount(0)
})

test('Reload from the notice keeps the travel mode', async ({ page }) => {
  await open(page)
  await page.keyboard.press('1')
  await lose(page)
  await notice(page).getByRole('button', { name: 'Reload' }).click({ timeout: 12000 })
  await expect(notice(page)).toHaveCount(0)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
  await expect(page.locator('.mode[data-mode="0"]')).toHaveClass(/selected/)
})
