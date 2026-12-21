import { expect, test } from '@playwright/test'

const named = (p, name) => p.getByRole('button', { name, exact: true })
const click = (p, name) => named(p, name).click()
const tab = (p, name) => p.locator('.room-tabs button').filter({ hasText: name }).click()
const shot = async (p, label) => {
  if (!process.env.SNAPSHOTS) return
  await p.screenshot({
    path: process.env.SNAPSHOTS + '/' + label + '.jpg',
    quality: 90,
    animations: 'disabled',
  })
}

async function visitor(page, url, errors) {
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.stack)
  })
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    // Don't overwrite the machine clipboard when testing the invitation.
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (value) => {
          window.invite = value
        },
      },
    })
    window.roomUpdates = []
    const Socket = WebSocket
    window.WebSocket = class extends Socket {
      constructor(...args) {
        super(...args)
        if (!this.url.includes('/_room/')) return
        window.roomSocket = this
        this.addEventListener('close', (e) => (window.lastClose = e.code))
        this.addEventListener('message', (e) => {
          if (e.data !== 'pong') window.roomUpdates.push(JSON.parse(e.data))
        })
      }
    }
  })
  await page.goto(url)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 60000 })
}

test('two local visitors join, review chat, play together, ride, reconnect and leave', async ({
  page: a,
  browser,
}) => {
  const errors = []
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })
  const b = await ctx.newPage()
  try {
    await visitor(a, '/#carts', errors)
    await expect(a.locator('#interact')).toHaveText('Drive cart')
    await click(a, 'Play together')
    await shot(a, 'start')
    await click(a, 'Create private room')
    await click(a, 'Copy invitation')
    const url = await a.evaluate(() => window.invite)
    expect(url).toMatch(/^http:\/\/127.0.0.1:4201\/#invite=/)
    await visitor(b, url, errors)
    await expect(b).toHaveURL('http://127.0.0.1:4201/')
    expect(await b.evaluate(() => window.roomSocket)).toBeUndefined()
    await shot(b, 'join')
    await click(b, 'Join room')
    await expect(b.locator('.room-list')).toContainText('Comet · You')
    await click(b, 'Jade scarf')
    await expect(named(b, 'Jade scarf')).toHaveAttribute('aria-pressed', 'true')
    await expect(a.locator('#together')).toHaveAttribute('data-count', '2')
    await shot(a, 'roster')
    await shot(b, 'roster-mobile')
    await click(b, 'Close')
    await b.evaluate(() => (location.hash = 'carts'))
    await expect(b.locator('#interact')).toHaveText('Drive cart')
    await click(b, 'Play together')
    await tab(b, 'Nearby')
    await b.getByLabel('Message nearby').fill('Ready for Ditch Day?')
    await click(b, 'Ask host')
    await expect(b.locator('.room-log')).not.toContainText('Ready for Ditch Day?')
    await expect(a.locator('#together')).toHaveAttribute('data-review', '1')
    await tab(a, 'Nearby')
    await shot(a, 'review')
    await click(a, 'Share nearby')
    await expect(b.locator('.room-log')).toContainText('Ready for Ditch Day?')
    await click(a, '👋')
    await expect(b.locator('.room-log')).toContainText('👋')
    await shot(b, 'nearby-mobile')
    await tab(a, 'Games')
    await a.getByText('Ditch Day stack', { exact: false }).first().click()
    await tab(b, 'Games')
    for (const [p, i] of [
      [a, 0],
      [b, 1],
      [a, 2],
    ]) {
      const before = await p.locator('.room-switches').innerText()
      await p.locator('.room-switches button').nth(i).click()
      for (const v of [a, b]) await expect(v.locator('.room-switches')).not.toHaveText(before)
    }
    await expect(b.locator('#room-panel')).toContainText('Stack solved!')
    await shot(b, 'solved-mobile')
    await click(a, 'Next house')
    await expect(b.locator('#room-panel')).toContainText('Dabney')
    await click(a, 'Close')
    await click(b, 'Close')
    await a.locator('#interact').click()
    await expect(a.locator('#interact')).toHaveText('Park cart')
    await expect(b.locator('#interact')).toHaveText('Ride along')
    await shot(a, 'driver-solo')
    await shot(b, 'driver')
    await b.locator('#interact').click()
    await expect(b.locator('#interact')).toHaveText('Leave cart')
    await expect(b.locator('#stick')).toBeHidden()
    await shot(a, 'driver-paired')
    await shot(b, 'passenger')
    const position = () =>
      b.evaluate(() => window.roomUpdates.findLast((m) => m.type === 'move' && m.id === 1)?.pose.z)
    const before = await position()
    await a.keyboard.down('w')
    try {
      await expect.poll(position).toBeGreaterThan(before + 1.2)
    } finally {
      await a.keyboard.up('w')
    }
    await expect(b.locator('#interact')).toHaveText('Leave cart')
    await shot(b, 'ride')
    await b.locator('#interact').click()
    await expect(b.locator('#interact')).toHaveText('Ride along')
    await a.locator('#interact').click()
    await expect(a.locator('#interact')).toHaveText('Drive cart')
    // Simulate an interrupted socket inside this browser instance.
    await b.evaluate(() => window.roomSocket.close(4010, 'link interruption'))
    await expect
      .poll(
        () =>
          b.evaluate(() => ({
            ids: window.roomUpdates.filter((m) => m.type === 'joined').map((m) => m.id),
            closed: window.lastClose,
            ready: window.roomSocket.readyState,
          })),
        { timeout: 8000 },
      )
      .toEqual({ ids: [2, 2], closed: 4010, ready: 1 })
    await expect(b.locator('#together')).toHaveAttribute('data-count', '2')
    await click(a, 'Play together')
    await tab(a, 'People')
    await click(a, 'Lock room')
    await expect(named(a, 'Unlock room')).toBeVisible()
    await click(a, 'Leave room')
    await expect(a.locator('#together')).not.toHaveAttribute('data-count', '2')
    await click(b, 'Play together')
    await expect(b.locator('.room-list')).toContainText('Host')
    await expect(named(b, 'Unlock room')).toBeVisible()
    await tab(b, 'Games')
    await click(b, 'End game')
    await b.locator('.room-game').filter({ hasText: 'Campus relay' }).click()
    await click(b, 'Show route')
    await expect(b.locator('#directions')).toContainText('Caltech Hall')
    await shot(b, 'relay')
    await b.locator('#routeReadout').click()
    await expect(b.locator('#routePreview')).toContainText('Caltech Hall')
    await shot(b, 'relay-map')
    await click(b, 'Close')
    await click(b, 'Play together')
    await tab(b, 'People')
    await click(b, 'Leave room')
    await expect(b.locator('dialog')).not.toBeVisible()
    await expect(b.locator('.visitor-name')).toHaveCount(0)
    await expect(b.locator('#directions')).toBeHidden()
    expect(errors).toEqual([])
  } finally {
    await ctx.close()
  }
})

test('parking during a menu and moving between real interiors keeps the room in sync', async ({
  page: a,
  browser,
}) => {
  const errors = []
  const ctx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  const b = await ctx.newPage()
  try {
    await visitor(a, '/#carts', errors)
    await click(a, 'Play together')
    await click(a, 'Create private room')
    await click(a, 'Copy invitation')
    await visitor(b, await a.evaluate(() => window.invite), errors)
    await click(b, 'Join room')
    await expect(b.locator('.room-player')).toHaveCount(2)
    await shot(b, 'join-landscape')
    for (const page of [a, b]) await click(page, 'Close')
    await b.evaluate(() => (location.hash = 'carts'))
    await expect(b.locator('#interact')).toHaveText('Drive cart')
    await a.keyboard.press('e')
    await expect(b.locator('#interact')).toHaveText('Ride along')
    await b.keyboard.press('e')
    await expect(b.locator('#interact')).toHaveText('Leave cart')
    await click(b, 'Play together')
    await a.keyboard.down('w')
    try {
      await expect
        .poll(() =>
          b.evaluate(
            () => window.roomUpdates.findLast((m) => m.type === 'move' && m.id === 1)?.pose.z,
          ),
        )
        .toBeGreaterThan(-104)
    } finally {
      await a.keyboard.up('w')
    }
    await a.keyboard.press('e')
    await expect(a.locator('#interact')).toHaveText('Drive cart')
    await expect(b.locator('.room-list')).not.toContainText('Passenger')
    await click(b, 'Close')
    await expect(b.locator('#interact')).toHaveText('Drive cart')
    const join = async (page, hash, label) => {
      await page.evaluate((hash) => (location.hash = hash), hash)
      await expect(page.locator('#roomType')).toContainText(label)
    }
    await join(a, 'inside-051', 'Red Door')
    await shot(a, 'cafe-alone')
    await join(b, 'inside-051', 'Red Door')
    await expect
      .poll(() =>
        a.evaluate(
          () => window.roomUpdates.findLast((m) => m.type === 'move' && m.id === 2)?.pose.room,
        ),
      )
      .toBe('051')
    await b.keyboard.down('w')
    try {
      await expect(a.locator('.visitor-name')).toBeVisible()
    } finally {
      await b.keyboard.up('w')
    }
    await shot(a, 'cafe-peer')
    await shot(b, 'cafe-landscape')
    for (let cycle = 0; cycle < 2; cycle++) {
      await join(b, 'inside-052', 'Browne')
      await expect(a.locator('.visitor-name')).not.toBeVisible()
      await join(b, 'inside-051', 'Red Door')
    }
    await click(a, 'Play together')
    await click(a, 'Mute')
    await click(b, 'Play together')
    await tab(b, 'Nearby')
    await expect(b.locator('#room-panel')).toContainText('muted')
    await click(a, 'Remove')
    await click(a, 'Remove & lock')
    await expect(b.locator('#room-panel')).toContainText('closed')
    await expect(a.locator('.visitor-name')).toHaveCount(0)
    await click(a, 'Leave room')
    expect(errors).toEqual([])
  } finally {
    await ctx.close()
  }
})
