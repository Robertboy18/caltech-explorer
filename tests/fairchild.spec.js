import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

// Both doorways have the same prompt. Inspect a local view link to check
// the actual side reached, without opening the issue tracker.
async function checkView(page, pattern) {
  await page.locator('#settings').click()
  await page.locator('#report').click()
  const saved = page.waitForEvent('download')
  await page.locator('#reportText').click()
  const file = await saved
  const text = await readFile(await file.path(), 'utf8')
  expect(text).toMatch(pattern)
  await page.keyboard.press('Escape')
  await expect(page.locator('#reportForm')).toBeHidden()
}

async function floor(page, title) {
  await expect(page.locator('#libraryLevel')).toContainText(title, { timeout: 90000 })
  await expect(page.locator('#exitGym')).toContainText('Sherman Fairchild')
}

async function choose(page, name) {
  const menu = page.locator('#libraryLevels')
  await expect(menu).toBeVisible()
  await expect(menu.locator('button:disabled')).toHaveCount(1)
  await menu.getByRole('button', { name: new RegExp(name) }).click()
  await floor(page, name)
}

test('cross Fairchild through the power doors and keep the exit after changing floors', async ({
  page,
}) => {
  const prompt = page.locator('#interact')
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('./#at=35.84,39.27,1.57,-0.1,1.7,0')
  await expect(prompt).toHaveText('Enter Fairchild Library', { timeout: 90000 })
  await prompt.click()
  await floor(page, 'Service desk')
  await page.locator('#libraryLevel').click()
  await choose(page, 'Stacks')
  await expect(prompt).toHaveText('Use stairs')
  await page.keyboard.press('e')
  await choose(page, 'Reading room')
  await page.locator('#exitGym').click()
  await expect(prompt).toHaveText('Enter Fairchild Library')
  await checkView(page, /#at=35\.8,39\.3,/)
  await page.keyboard.press('e')
  await floor(page, 'Service desk')
  await checkView(page, /#room=043-1,west,-5\.89/)
  // Stop on the same turn as the exit. Even a single Playwright round trip
  // can allow several extra outdoor frames on a busy GPU.
  await page.evaluate(() => {
    const stop = new MutationObserver(() => {
      if (document.body.classList.contains('indoors')) return
      stop.disconnect()
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w' }))
    })
    stop.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  })
  await page.keyboard.down('w')
  try {
    // Also release the physical test key in finally, including on timeout.
    await page.waitForFunction(() => !document.body.classList.contains('indoors'), null, {
      timeout: 12000,
    })
  } finally {
    await page.keyboard.up('w')
  }
  await expect(prompt).toHaveText('Enter Fairchild Library')
  await checkView(page, /#at=55\.[1-9],39\.3,/)
  await page.goto('./#at=55.1,42.35,-1.57,0,1.7,0')
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  await expect(prompt).toBeHidden()
  await page.goto('./#room=043-2,west,-3.48,11.16,1.571,0')
  await floor(page, 'Stacks')
  await expect(prompt).toHaveText('Use elevator')
  await prompt.click()
  await choose(page, 'Reading room')
  await expect(prompt).toHaveText('Use elevator')
  await prompt.click()
  await choose(page, 'Basement')
  await expect(prompt).toHaveText('Use elevator')
  await checkView(page, /#room=043-b,west,-3\.48/)
  await prompt.click()
  await choose(page, 'Service desk')
  await expect(prompt).toHaveText('Use elevator')
  expect(errors).toEqual([])
})

test.describe('library on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true })
  test('change levels on an active indoor route and return to a saved seat offline', async ({
    page,
    context,
  }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('./#building-043')
    await page.click('#settings', { timeout: 90000 })
    await expect(page.locator('#install')).toContainText('Ready offline', { timeout: 30000 })
    await page.click('#close')
    await context.setOffline(true)
    await page.goto('./#inside-043-1')
    await page.reload()
    await floor(page, 'Service desk')
    await page.tap('#roomMap')
    await page.locator('#routeModes button', { hasText: 'Walk' }).tap()
    await page.locator('#search').fill('Sherman Fairchild')
    await page.locator('#stops button').first().tap()
    await expect(page.locator('#routePreview')).toContainText('Service desk')
    await page.tap('#startTrip')
    const hud = page.locator('#routeReadout')
    await expect(hud).toContainText('Service desk')
    await page.tap('#libraryLevel')
    await choose(page, 'Stacks')
    await expect(hud).toContainText('Stacks')
    await page.setViewportSize({ width: 568, height: 320 })
    // On short screens the prompt used to intercept the floor button.
    // All four controls must be individually tappable with directions on.
    for (const key of ['exitGym', 'libraryLevel', 'roomMap', 'interact']) {
      const button = page.locator('#' + key)
      await button.tap({ trial: true, timeout: 4000 })
      const { x, width } = await button.boundingBox()
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x + width).toBeLessThanOrEqual(568)
    }
    await page.tap('#libraryLevel')
    await expect(page.locator('#libraryLevels')).toBeVisible()
    await expect(page.locator('#libraryLevels button').last()).toBeInViewport({ ratio: 0.96 })
    await choose(page, 'Basement')
    await expect(hud).toContainText('Window study')
    await expect(page.locator('#interact')).toHaveText('Use stairs')
    await page.setViewportSize({ width: 812, height: 375 })
    await page.tap('#interact')
    await choose(page, 'Reading room')
    await expect(hud).toContainText('Reading tables')
    await page.goto('./#room=043,main,0.99,5.36,3.14159265,-0.17,0.99,4.54')
    await page.reload()
    await floor(page, 'Reading room')
    await expect(page.locator('#interact')).toHaveText('Stand up')
    await page.tap('#interact')
    await expect(page.locator('#interact')).toHaveText('Sit down')
    await page.goto('./#inside-043-b')
    await page.reload()
    await floor(page, 'Basement')
    await expect(page.locator('#interact')).toHaveText('Use stairs')
    expect(errors).toEqual([])
  })
})
