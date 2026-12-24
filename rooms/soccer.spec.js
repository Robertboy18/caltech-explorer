import { expect, test } from '@playwright/test'

async function visitor(page, url, errors) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value) => { window.invite = value } },
    })
    window.matches = []
    const Socket = WebSocket
    window.WebSocket = class extends Socket {
      constructor(...args) {
        super(...args)
        if (!this.url.includes('/_room/')) return
        this.addEventListener('message', (e) => {
          if (e.data === 'pong') return
          const soccer = JSON.parse(e.data).changes?.soccer
          if (soccer) window.matches.push(soccer)
        })
      }
    }
  })
  await page.goto(url)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 60000 })
}
const click = (p, name) => p.getByRole('button', { name, exact: true }).click()

test('a kick in a shared room moves the ball for both visitors', async ({ page: a, browser }) => {
  const errors = []
  const context = await browser.newContext()
  const b = await context.newPage()
  try {
    await visitor(a, '/#at=-99.4,334.4,0.00,0.00,1.8,0', errors)
    await click(a, 'Play together')
    await click(a, 'Create private room')
    await click(a, 'Copy invitation')
    await visitor(b, await a.evaluate(() => window.invite), errors)
    await click(b, 'Join room')
    await click(b, 'Close')
    await click(a, 'Close')
    await a.evaluate(() => { location.hash = '#at=-99.4,334.4,0.00,0.00,1.8,0' })
    await expect(a.locator('#score')).toHaveText('North Field · 0 – 0')
    await expect(a.locator('#interact')).toHaveText('Kick the ball')
    await a.keyboard.press('Space')
    for (const page of [a, b]) await expect.poll(() => page.evaluate(() => window.matches.length)).toBeGreaterThan(0)
    const [sent, heard] = await Promise.all([a, b].map((page) => page.evaluate(() => window.matches.at(-1)[0])))
    expect(heard).toEqual(sent)
    // Kicked from the south, facing north, along the pitch.
    expect(sent.du).toBeLessThan(-5)
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})
