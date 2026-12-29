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
// On the dash's start line, facing east down the track's south straight.
const line = (page, z) => page.evaluate((h) => (location.hash = h), `at=-150,${z},1.570796,-0.1,1.7,0`)
const run = async (page) => {
  await page.bringToFront()
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
}

// Two 3D pages are slow on a busy machine. A stuck click should still fail.
test.use({ actionTimeout: 90000 })

test('two visitors race down the track and both see the result', async ({ page: host, browser }) => {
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
    await host.locator('.room-game').filter({ hasText: 'Track dash' }).click()
    await expect(host.locator('#room-panel')).toContainText('1 waiting')
    await host.locator('.room-tabs button').filter({ hasText: 'People' }).click()
    await host.keyboard.press('Escape')

    const invite = guest.locator('#tourInvite')
    await expect(invite).toContainText('opened a race')
    await invite.getByRole('button', { name: 'Join' }).click()
    await expect(host.locator('#tourInvite')).toContainText('2 racing')
    await line(host, 538)
    await line(guest, 540)
    await host.waitForTimeout(1500)

    await host.locator('#tourInvite').getByRole('button', { name: 'Start' }).click()
    await expect(guest.locator('#tourInvite')).toContainText(/Go in \d|Gate 1 of 2/)
    await expect(guest.locator('#tourInvite')).toContainText('Gate 1 of 2')
    await run(host)
    await run(guest)
    try {
      await expect(host.locator('#tourInvite')).toContainText('results', { timeout: 60000 })
    } finally {
      for (const page of [host, guest]) {
        await page.keyboard.up('w')
        await page.keyboard.up('Shift')
      }
    }
    for (const page of [host, guest]) {
      await expect(page.locator('#tourInvite')).toContainText(/1\. .+ · \d+\.\d s/)
      await expect(page.locator('#tourInvite')).toContainText(/2\. .+ · \d+\.\d s/)
    }
    await host.screenshot({ path: '.cache/opus-race-results.png' })
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})
