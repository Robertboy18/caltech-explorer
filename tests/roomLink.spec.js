import { test, expect } from '@playwright/test'
test.use({ viewport: { width: 900, height: 600 } })

test('Back restores the opening flight and Forward returns to the bike', async ({ page }) => {
  await page.goto('/')
  const mode = page.locator('#modes .selected')
  await expect(mode).toContainText('Fly', { timeout: 90000 })
  await page.goto('/#bike')
  await expect(mode).toContainText('Bike')
  await page.goBack()
  await expect(mode).toContainText('Fly')
  await page.goForward()
  await expect(mode).toContainText('Bike')
})

test('a report from inside Red Door restores its camera and patio exit', async ({ page }) => {
  // Keep the real issue composer but never open GitHub or change the system clipboard.
  await page.addInitScript(() => {
    window.open = url => {
      window.issue = url
      return {}
    }
    Object.defineProperty(navigator, 'clipboard', { value: { write: async () => {} } })
  })
  async function reportLink() {
    await page.locator('#settings').click()
    await page.locator('#report').click()
    await page.locator('#reportIssue').click()
    const url = await page.evaluate(() => {
      const issue = window.issue
      delete window.issue
      return issue
    })
    const body = new URL(url).searchParams.get('body')
    expect(body).toContain('Red Door')
    await page.keyboard.press('Escape')
    return body.match(/Simulator view: (\S+)/)[1]
  }

  await page.goto('/#red-door-patio')
  const button = page.locator('#interact')
  await expect(button).toHaveText('Enter Red Door · Patio', { timeout: 90000 })
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toContainText('Red Door')
  // Turn away from the default entrance view so simply reopening the room fails.
  await page.keyboard.down('ArrowRight')
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.keyboard.up('ArrowRight')
  const link = await reportLink()
  expect(new URL(link).hash).toMatch(/^#room=051,patio,/)
  expect(Number(new URL(link).hash.split(',')[4])).not.toBeCloseTo(Math.PI / 2, 6)
  await page.goto('/#bike')
  await expect(page.locator('#modes .selected')).toContainText('Bike')
  await page.goto(link)
  await expect(page.locator('body')).toHaveClass(/room-view/)
  expect(await reportLink()).toBe(link)
  await page.locator('#exitGym').click()
  await expect(button).toHaveText('Enter Red Door · Patio')
})
