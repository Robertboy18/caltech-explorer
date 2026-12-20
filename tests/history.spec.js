import { expect, test } from '@playwright/test'

test('compare the same site from the lawn, the west steps and above, then release it', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/#stories')
  await page.getByRole('button', { name: 'Compare years' }).click({ timeout: 90000 })
  const stage = page.locator('#history canvas')
  const year = async (value) => expect(stage).toHaveAttribute('data-year', String(value))
  await year(1957)
  const context = async () => stage.evaluateHandle((canvas) => canvas.getContext('webgl2'))
  const gl = await context()
  const released = async (handle) =>
    expect.poll(() => handle.evaluate((ctx) => ctx.isContextLost())).toBe(true)

  await page.getByRole('button', { name: 'Plan', exact: true }).click()
  const edge = page.locator('.site-outline')
  await expect(edge).toBeVisible()
  const bound = await edge.boundingBox()
  expect(bound.height / bound.width).toBeCloseTo(62 / 22, 1)
  await page.getByRole('button', { name: 'Hide trees' }).click()
  await page.locator('button[data-year="2026"]').click()
  await year(2026)
  await expect(page.getByRole('button', { name: 'Show trees' })).toBeVisible()
  await expect(page).toHaveURL(/#throop-2026$/)
  expect(await edge.boundingBox()).toEqual(bound)

  // The first drag starts in Plan and must continue into a full orbit.
  const { x, y, width, height } = await stage.boundingBox()
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2 + 12, y + height / 2)
  await expect(stage).toHaveAttribute('data-view', 'lawn')
  const before = await stage.screenshot()
  await page.mouse.move(x + width / 2 + 136, y + height / 2 - 32)
  await page.mouse.up()
  await expect.poll(async () => before.equals(await stage.screenshot())).toBe(false)
  await page.getByRole('button', { name: 'Steps', exact: true }).click()
  await stage.focus()
  for (let i = 0; i < 6; i++) await page.keyboard.press('=')
  await expect(stage).toHaveAttribute('data-zoom', '3.80')
  await page.locator('button[data-year="1910"]').click()
  await year(1910)
  await expect(stage).toHaveAttribute('data-zoom', '3.80')
  await page.goBack()
  await expect(page.locator('#campusStories')).toBeVisible()
  await released(gl)

  await page.goForward()
  await year(1910)
  const next = await context()
  await page.getByRole('link', { name: 'Clock', exact: true }).click()
  await expect(page).toHaveURL(/#throop-clock$/)
  await expect(page.locator('dialog')).toBeHidden()
  await released(next)
  expect(await page.locator('#world').evaluate((c) => c.getContext('webgl2').isContextLost())).toBe(
    false,
  )
  await page.goto('/#turtle-pond')
  await page.locator('.tour-note summary').click()
  await page.locator('.tour-note a[href="#throop"]').click()
  await year(1957)
  await page.keyboard.press('Escape')
  await expect(stage).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Back from a pond comparison returns to the same walk with directions intact', async ({
  page,
}) => {
  await page.goto('/#turtle-pond')
  await page.locator('.tour-note summary').waitFor({ timeout: 90000 })
  // Model arriving on foot from the opening view without a destination hash.
  await page.evaluate(() => history.replaceState(null, '', location.pathname))
  await page.click('#mini')
  await page.locator('#routeModes button', { hasText: 'Walk' }).click()
  await page.fill('#search', 'Braun Gym')
  await page.locator('#stops button').first().click()
  await page.click('#startTrip')
  const remaining = page.locator('#routeReadout')
  await expect(remaining).toContainText('Braun Gym')
  await expect(remaining).toContainText(/\d+ m · /)
  const goal = await remaining.textContent()
  await page.locator('.tour-note summary').click()
  await page.locator('.tour-note a[href="#throop"]').click()
  await page.locator('button[data-year="2026"]').click()
  await page.goBack()
  await expect(page.locator('dialog')).toBeHidden()
  await expect(remaining).toBeVisible({ timeout: 2500 })
  await expect(remaining).toHaveText(goal)
  await expect(page.locator('.mode.selected')).toHaveAttribute('data-mode', '0')

  // A walker who arrived here from the rocks can also choose to jump
  // back to them explicitly. An equal URL isn't a browser traversal.
  await page.evaluate(() => history.replaceState(null, '', '#throop-rocks'))
  const compare = page.locator('.tour-note a[href="#throop"]')
  if (!(await compare.isVisible())) await page.locator('.tour-note summary').click()
  await compare.click()
  await page.getByRole('link', { name: 'Garden', exact: true }).click()
  await expect(page).toHaveURL(/#throop-rocks$/)
  await expect(page.locator('dialog')).toBeHidden()
  await expect(remaining).toBeHidden()
  await expect(page.locator('.mode.selected')).toHaveAttribute('data-mode', '0')
})

test.describe('on a phone', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 568 } })
  test('read the old hall in both orientations and keep working if the extra canvas is unavailable', async ({
    page,
  }) => {
    const issues = []
    page.on('pageerror', (e) => issues.push(e.message))
    await page.goto('/#throop-1910')
    const dialog = page.locator('dialog')
    const stage = dialog.locator('canvas')
    await expect(stage).toHaveAttribute('data-year', '1910', { timeout: 90000 })
    for (const size of [
      { width: 320, height: 568 },
      { width: 640, height: 320 },
    ]) {
      await page.setViewportSize(size)
      await page.locator('button[data-preset="plan"]').tap()
      await page.getByRole('button', { name: 'Zoom in' }).tap()
      await expect(stage).toHaveAttribute('data-zoom', '1.30')
      expect(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth)).toBe(true)
    }
    await page.keyboard.press('Escape')
    await page.evaluate(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        if (this.closest('#history') && kind === 'webgl2') return null
        return original.call(this, kind, ...args)
      }
      location.hash = 'throop-1957'
    })
    await expect(dialog).toContainText('3D view is unavailable')
    await page.locator('button[data-year="2026"]').tap()
    await expect(dialog).toContainText('1971 earthquake')
    await dialog.getByRole('link', { name: 'Garden', exact: true }).tap()
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(/#throop-rocks$/)
    expect(issues).toEqual([])
  })
})
