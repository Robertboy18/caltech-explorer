import { test, expect } from '@playwright/test'

test('install from Settings and open the cached campus offline with a saved GPU choice', async ({ page, context }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const menu = page.locator('#settings')
  const install = page.locator('#install')
  const canvas = page.locator('#world')
  const power = () => canvas.evaluate(el => el.getContext('webgl2').getContextAttributes().powerPreference)

  await page.goto('./')
  await menu.click({ timeout: 90000 })
  await expect(install).toContainText('Ready offline')
  expect(await power()).toBe('default')
  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel=manifest]')
    return (await fetch(link.href)).json()
  })
  expect(manifest).toMatchObject({ start_url: './', scope: './', display: 'standalone' })
  expect(manifest.icons.map(icon => icon.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))

  // Private Playwright contexts don't expose the OS prompt. Exercise its
  // event contract, including dismissal, re-offer and delayed completion.
  const offer = outcome => page.evaluate(outcome => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    event.prompt = () => { window.calls = (window.calls || 0) + 1 }
    event.userChoice = Promise.resolve({ outcome })
    return !window.dispatchEvent(event)
  }, outcome)
  expect(await offer('dismissed')).toBe(true)
  await install.click()
  await install.click()
  await expect(page.locator('#installHelp')).toBeVisible()
  expect(await offer('accepted')).toBe(true)
  await install.click()
  expect(await page.evaluate(() => window.calls)).toBe(2)
  await expect(install).toBeEnabled()
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await expect(install).toBeDisabled()

  await page.selectOption('#quality', 'maximum')
  await expect(page.locator('#gpu')).toBeVisible()
  await page.selectOption('#quality', 'auto')
  await expect(page.locator('#gpu')).toBeHidden()
  await page.selectOption('#quality', 'maximum')
  await context.setOffline(true)
  await page.click('#gpu button')
  await expect(canvas).toHaveAttribute('data-preference', 'maximum', { timeout: 90000 })
  expect(await power()).toBe('high-performance')
  await menu.click()
  await expect(install).toContainText('Ready offline')
  await expect(page.locator('#gpu')).toBeHidden()
  await page.selectOption('#quality', 'high')
  await expect(page.locator('#gpu')).toBeVisible()

  // A fresh offline navigation must serve index.html plus the versioned
  // survey URLs, while preserving the requested interior and query string.
  const response = await page.goto('./?source=app#inside-051')
  expect(response.fromServiceWorker()).toBe(true)
  await expect(page.locator('#roomType')).toContainText('Red Door', { timeout: 90000 })
  expect(await power()).toBe('default')
  expect(errors).toEqual([])
})
