import { test, expect } from './roomTest.js'

const click = (page, name) => page.getByRole('button', { name, exact: true }).click()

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
// Five shots at the gym's station, one ball after another.
async function shoot(page) {
  await page.bringToFront()
  await page.locator('#games').click()
  await page.locator('.game').nth(4).click()
  await page.locator('#start').click()
  // The race's card stays up through the round, clear of the way to end it.
  await expect(page.locator('#tourInvite')).toBeVisible()
  const [card, end] = await Promise.all(['#tourInvite', '#end'].map((s) => page.locator(s).boundingBox()))
  expect(
    card.y + card.height <= end.y || end.y + end.height <= card.y ||
      card.x + card.width <= end.x || end.x + end.width <= card.x,
    'the card covers End',
  ).toBe(true)
  for (let n = 0; n < 5; n++) {
    await expect(page.locator('#throw')).toBeEnabled()
    await page.locator('#throw').click()
    await page.waitForTimeout(1700)
  }
  await page.keyboard.press('Escape')
}

// Two 3D pages are slow on a busy machine. A stuck click should still fail.
test.use({ actionTimeout: 90000 })

test('two visitors each shoot five and both see who made more', async ({ page: host, browser }) => {
  const errors = []
  const context = await browser.newContext({ viewport: { width: 1100, height: 700 } })
  const guest = await context.newPage()
  try {
    await visitor(host, '/#carts', errors)
    await click(host, 'Play together')
    await click(host, 'Create private room')
    await click(host, 'Copy invitation')
    await visitor(guest, await host.evaluate(() => window.invite), errors)
    await click(guest, 'Join room')
    await expect(guest.locator('.room-list')).toContainText('You')
    await guest.keyboard.press('Escape')

    await host.locator('.room-tabs button').filter({ hasText: 'Games' }).click()
    await host.locator('.room-game').filter({ hasText: 'Quantum Hoops shoot-out' }).click()
    await expect(host.locator('#room-panel')).toContainText('1 waiting')
    await host.locator('.room-tabs button').filter({ hasText: 'People' }).click()
    await host.keyboard.press('Escape')

    const invite = guest.locator('#tourInvite')
    await expect(invite).toContainText('opened a shoot-out')
    await invite.getByRole('button', { name: 'Join' }).click()
    await host.locator('#tourInvite').getByRole('button', { name: 'Start' }).click()
    await expect(guest.locator('#tourInvite')).toContainText(/Braun Gym · \d+ s to start/)
    await expect(guest.locator('#routeReadout')).toBeVisible()

    for (const page of [host, guest]) {
      await page.evaluate(() => (location.hash = 'inside-003'))
      await expect(page.locator('body')).toHaveClass(/indoors/, { timeout: 50000 })
    }
    await shoot(host)
    await expect(host.locator('#tourInvite')).toContainText('of 5 · waiting for the rest')
    await shoot(guest)
    for (const page of [host, guest]) {
      await expect(page.locator('#tourInvite')).toContainText('results')
      // Both are listed; equal scores share first place.
      await expect(page.locator('#tourInvite')).toContainText(/1\. .+ · [0-5] of 5.*[12]\. .+ · [0-5] of 5/)
    }
    await guest.screenshot({ path: '.cache/opus-shootout.png' })
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})
