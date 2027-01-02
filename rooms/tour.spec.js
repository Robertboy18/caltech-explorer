import { readFileSync } from 'node:fs'
import { test, expect } from './roomTest.js'

const stops = JSON.parse(readFileSync(new URL('../src/gameplay/tours/stops.json', import.meta.url)))
const stopAt = (key) => {
  const [x, z] = stops[key].at[0]
  return `at=${x},${z + 1.5},0,-0.1,1.7,0`
}
const click = (page, name) => page.getByRole('button', { name, exact: true }).click()
const go = (page, hash) => page.evaluate((h) => (location.hash = h), hash)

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

// Two 3D pages are slow on a busy machine. A stuck click should still fail.
test.use({ actionTimeout: 90000 })

test('a host leads a friend round the campus, hands over and ends the tour', async ({
  page: host,
  browser,
}) => {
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
    await go(guest, 'at=-22,-100,0,-0.1,1.7,0')

    await host.locator('.room-tabs button').filter({ hasText: 'Tour' }).click()
    await host.locator('.room-game').filter({ hasText: 'Caltech walking tour' }).click()
    await expect(host.locator('#room-panel')).toContainText('Stop 1 of 21')
    await host.keyboard.press('Escape')

    const invite = guest.locator('#tourInvite')
    await expect(invite).toContainText('is leading a tour')
    await invite.getByRole('button', { name: 'Join tour' }).click()
    const hud = guest.locator('#routeReadout')
    await expect(hud).toBeVisible()
    await expect(hud).toContainText(stops.beckman.name.slice(0, 18))

    await go(guest, stopAt('beckman'))
    await expect(host.locator('#tourInvite')).toContainText('1 of 2 here')
    await expect(hud).toBeHidden()

    await host.locator('#tourInvite').getByRole('button', { name: 'Next stop' }).click()
    await expect(guest.locator('#tourInvite')).toContainText('Tour stop 2 of 21')
    await expect(hud).toContainText(stops['beckman-institute'].name.slice(0, 18))

    await go(host, stopAt('beckman-institute'))
    await expect(guest.locator('#tourInvite')).toContainText('1 of 2 here')
    await guest.locator('#tourInvite').getByRole('button', { name: 'Catch up' }).click()
    await expect(host.locator('#tourInvite')).toContainText('2 of 2 here')

    await click(host, 'Play together')
    await host.locator('.room-tabs button').filter({ hasText: 'Tour' }).click()
    await click(host, 'Make guide')
    await host.keyboard.press('Escape')
    await expect(guest.locator('#tourInvite').getByRole('button', { name: 'Next stop' })).toBeVisible()
    await expect(host.locator('#tourInvite').getByRole('button', { name: 'Next stop' })).toHaveCount(0)

    await click(host, 'Play together')
    await click(host, 'End tour')
    await expect(host.locator('#room-panel')).toContainText('Caltech walking tour')
    // The cleanup fixture deletes the world from the People tab.
    await host.locator('.room-tabs button').filter({ hasText: 'People' }).click()
    await host.keyboard.press('Escape')
    await expect(guest.locator('#tourInvite')).toHaveCount(0)
    await expect(host.locator('#tourInvite')).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})
