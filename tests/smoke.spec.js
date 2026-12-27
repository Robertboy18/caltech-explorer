import { test, expect } from '@playwright/test'

test('load the campus, leave Red Door and re-enter from outside', async ({ page }) => {
  test.setTimeout(240000)
  await page.setViewportSize({ width: 640, height: 400 })
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url())
  })
  const scene = expect.configure({ timeout: 90000 })
  // Cloudflare Pages canonicalizes index.html even during worker installation.
  await page.context().route('**/index.html', route =>
    route.fulfill({ status: 308, headers: { location: './' } }))
  await page.goto('/#inside-051')
  const room = page.locator('#roomType')
  const enter = page.locator('#interact')
  await scene(room).toContainText('Red Door')
  await scene(page.locator('#exitGym')).toBeVisible()
  await page.keyboard.press('Escape')
  await scene(enter).toBeVisible()
  await scene(enter).toContainText('Enter Red Door')
  // Away from the pitches there is no scoreboard, not even an empty one.
  await expect(page.locator('#score')).toBeHidden()
  await page.keyboard.press('e')
  await scene(page.locator('#exitGym')).toBeVisible()
  await scene(room).toContainText('Red Door')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 90000 })
  const response = await page.reload()
  expect(response.fromServiceWorker()).toBe(true)
  await scene(room).toContainText('Red Door')
  expect(errors).toEqual([])
})
