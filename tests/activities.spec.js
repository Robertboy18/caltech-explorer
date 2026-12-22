import { test, expect } from '@playwright/test'

async function campus(page, hash = '#olive-walk') {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    Date.now = () => Date.parse('2026-12-18T13:30:00-08:00')
  })
  await page.goto('./' + hash)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  return errors
}
async function play(page, title) {
  await page.click('#games')
  await page.locator('.game').filter({ hasText: title }).click()
}
function disjoint(a, b) {
  return (
    a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y
  )
}
test.describe('games on a touchscreen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('keep the puzzle controls in view between taps', async ({ page }) => {
    const errors = await campus(page)
    await page.setViewportSize({ width: 680, height: 360 })
    for (const title of ['Rose Bowl', 'Ditch Day']) {
      await play(page, title)
      const key = page.locator('.bank button').last()
      await key.scrollIntoViewIfNeeded()
      await key.tap()
      await expect(key).toBeInViewport({ ratio: 0.95 })
      await expect(key).toBeFocused()
      await page.tap('#close')
    }
    expect(errors).toEqual([])
  })
  test('steer the Fleming cart without covering the objective, then see the ball and the meter in landscape', async ({
    page,
  }, info) => {
    const errors = await campus(page)
    await play(page, 'Fleming cannon')
    await page.tap('#start')
    await expect(page.locator('#mission')).toContainText('Find the cart')
    const box = (selector) => page.locator(selector).boundingBox()
    const panel = () => box('#activity section')
    const stick = await box('#stick')
    expect(disjoint(stick, await panel())).toBe(true)
    const session = await page.context().newCDPSession(page)
    const send = (type, offset) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          offset === null
            ? []
            : [{ x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 + offset }],
      })
    const initial = await page.locator('#mission').innerText()
    await send('touchStart', 0)
    await send('touchMove', -54)
    await expect(page.locator('#mission')).not.toHaveText(initial)
    await send('touchEnd', null)
    await page.screenshot({ path: info.outputPath('mission.jpg') })
    await page.tap('#end')
    await page.setViewportSize({ width: 680, height: 360 })
    for (const title of ['Quantum Hoops', 'GALCIT']) {
      await play(page, title)
      await page.tap('#start')
      await expect(page.locator('#end')).toBeInViewport()
      expect(disjoint(await panel(), { x: 275, width: 130, y: 48, height: 282 })).toBe(true)
      if (title === 'Quantum Hoops') {
        await expect(page.locator('#throw')).toBeInViewport()
        await page.tap('#throw')
        await expect(page.locator('#throw')).toBeDisabled()
        await expect(page.locator('#stats')).toContainText('made in 1 shot')
      }
      await page.screenshot({ path: info.outputPath(title + '.jpg') })
      await page.tap('#end')
      if (await page.locator('#exitGym').isVisible()) await page.tap('#exitGym')
    }
    expect(errors).toEqual([])
  })
})

test('pause for a quick conversation on the Mall and pick it back up', async ({ page }) => {
  const errors = await campus(page, '#at=-22,-22.6,0,0,1.8,0')
  const talk = page.locator('#talk')
  await expect(talk).toBeVisible()
  const name = await talk.innerText()
  await page.keyboard.press('t')
  await page.click('[data-topic="pond"]')
  await expect(page.locator('#reply')).toContainText(/turtles|rocks|log|bridge/i)
  await page.keyboard.press('Escape')
  await expect(talk).toHaveText(name)
  await talk.click()
  await expect(page.locator('dialog .welcome')).toContainText('turtles')
  await page.keyboard.press('Escape')
  await page.keyboard.down('a')
  await expect(talk).toBeHidden()
  await page.keyboard.up('a')
  expect(errors).toEqual([])
})
