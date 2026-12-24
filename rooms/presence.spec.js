import { expect, test } from './roomTest.js'

async function arrive(page, url) {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value) => (window.invite = value) },
    })
  })
  await page.goto(url)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
}
const click = (page, name) => page.getByRole('button', { name, exact: true }).click()
// Whether the room notice is drawn over any of a control.
const covered = (page, control) => page.evaluate((control) => {
  const [a, b] = ['#room-flash', control].map((q) => document.querySelector(q).getBoundingClientRect())
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}, control)

test('a lost connection stays on screen, and teammates are announced coming and going', async ({ page: a, browser }) => {
  // The second visitor is on a phone.
  const context = await browser.newContext({
    serviceWorkers: 'block', viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true,
  })
  const b = await context.newPage()
  try {
    await arrive(a, '/')
    await click(a, 'Play together')
    await click(a, 'Create private room')
    await click(a, 'Copy invitation')
    const url = await a.evaluate(() => window.invite)
    await click(a, 'Close')
    await arrive(b, url)
    await click(b, 'Join room')
    await expect(b.locator('.room-list')).toContainText('You')
    await click(b, 'Close')
    const flashA = a.locator('#room-flash'), flashB = b.locator('#room-flash')
    await expect(flashA).toHaveText(/^\w+ joined$/)
    await expect(flashA).toBeHidden({ timeout: 8000 })

    // A blink of the network says nothing to the others.
    await context.setOffline(true)
    await expect(flashB).toHaveText(/reconnect/i)
    await context.setOffline(false)
    await expect(a.locator('#together')).toHaveAttribute('data-count', '2')
    await a.waitForTimeout(7000)
    await expect(flashA).toHaveText('')

    await context.setOffline(true)
    await expect(flashB).toHaveText('Offline. Waiting to reconnect…')
    await expect(flashA).toHaveText(/^\w+ left$/, { timeout: 12000 })
    await b.waitForTimeout(10000)
    await expect(flashB).toHaveText('Offline. Waiting to reconnect…')
    // Opening and closing the room panel does not lose it either.
    await click(b, 'Play together')
    await expect(b.locator('#room-panel')).toContainText('Offline. Waiting to reconnect…')
    await click(b, 'Close')
    await expect(flashB).toHaveText('Offline. Waiting to reconnect…')

    // On a phone the notice stays clear of the map and of the way out.
    await expect.poll(() => covered(b, '#mini')).toBe(false)
    await b.evaluate(() => { location.hash = '#inside-051' })
    await expect(b.locator('#exitGym')).toBeVisible()
    for (const control of ['#exitGym', '#roomInfo'])
      await expect.poll(() => covered(b, control), { message: control }).toBe(false)

    await context.setOffline(false)
    await expect(flashB).not.toHaveText(/reconnect/i)
    await expect(flashA).toHaveText(/^\w+ joined$/)
  } finally {
    await context.close()
  }
})
