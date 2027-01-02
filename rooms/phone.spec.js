import { test, expect } from './roomTest.js'

// Two 3D pages are slow on a busy machine. A stuck click should still fail.
test.use({ actionTimeout: 90000 })

const click = (page, name) => page.getByRole('button', { name, exact: true }).click()
const tab = (page, name) => page.locator('.room-tabs button').filter({ hasText: name }).click()

async function visitor(page, url, errors) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value) => (window.invite = value) },
    })
  })
  await page.goto(url)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 60000 })
}

test('two visitors become contacts, text privately, and the host switches phones off', async ({
  page: host,
  browser,
}) => {
  const errors = []
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const guest = await context.newPage()
  try {
    await visitor(host, '/#carts', errors)
    await click(host, 'Play together')
    await click(host, 'Create private room')
    await click(host, 'Copy invitation')
    await visitor(guest, await host.evaluate(() => window.invite), errors)
    await click(guest, 'Join room')
    await expect(guest.locator('.room-list')).toContainText('You')

    await tab(host, 'Phone')
    await click(host, 'Add')
    await expect(host.locator('#room-panel')).toContainText('Request sent')
    await tab(guest, 'Phone')
    await click(guest, 'Accept')
    await expect(host.locator('#room-panel')).toContainText('Contact')

    await guest.keyboard.press('Escape')
    await click(host, 'Message')
    await host.getByRole('textbox', { name: 'Text message' }).fill('Meet by the pond')
    await click(host, 'Send')
    await expect(host.locator('.phone-mine')).toHaveText('Meet by the pond')

    const ring = guest.locator('#tourInvite')
    await expect(ring).toContainText('sent you a text')
    // Typing keys must not move anyone, whatever is focused.
    await ring.getByRole('button', { name: 'Open phone' }).click()
    await expect(guest.locator('.phone-theirs')).toHaveText('Meet by the pond')
    const before = await guest.evaluate(() => location.hash)
    await guest.getByRole('textbox', { name: 'Text message' }).pressSequentially('on my way wasd', { delay: 30 })
    await click(guest, 'Send')
    await expect(host.locator('.phone-theirs')).toHaveText('on my way wasd')
    expect(await guest.evaluate(() => location.hash)).toBe(before)

    await click(host, '← All people')
    await click(host, 'Turn phones off for everyone')
    await expect(guest.locator('#room-panel')).toContainText('The host has turned phones off.')
    await click(host, 'Turn phones on')
    await tab(host, 'People')
    await host.keyboard.press('Escape')
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})
