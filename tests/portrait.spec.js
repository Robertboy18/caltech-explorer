import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 393, height: 659 }, hasTouch: true, isMobile: true })

test('a portrait arrival keeps the door in sight and can still open the full walking note', async ({
  page,
}) => {
  await page.goto('/#red-door')
  const card = page.locator('#card article')
  await expect(card.locator('h3')).toContainText('Red Door', { timeout: 90000 })
  const details = card.getByRole('button', { name: 'Details' })
  const enter = card.getByRole('button', { name: 'Enter building', exact: true })
  await expect(enter.locator('svg')).toBeVisible()
  for (const [width, height] of [
    [393, 659],
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    const [box, map] = await Promise.all([card.boundingBox(), page.locator('#mini').boundingBox()])
    expect(box.y + box.height).toBeLessThan(height * 0.4)
    expect(box.x + box.width).toBeLessThan(map.x)
    await expect(enter).toBeInViewport()
    await expect(card.locator('p').first()).toHaveText(
      'Hameetman Center replaced the former Winnett Student Center.',
      { useInnerText: true },
    )
    await expect(details).toHaveAttribute('aria-expanded', 'false')
  }
  await details.tap()
  await expect(details).toHaveAttribute('aria-expanded', 'true')
  await expect(card.locator('p').first()).toContainText('Red Door shares', { useInnerText: true })
  const summary = card.locator('.tour-note summary')
  await expect(summary).toContainText('Stop 9')
  await summary.tap()
  await expect(card.locator('.tour-note a')).toBeVisible()
  await details.tap()
  await expect(summary).toBeHidden()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(summary).toBeVisible()
  await expect(details).toBeHidden()
  await page.setViewportSize({ width: 393, height: 659 })
  await expect(details).toBeVisible()
  await enter.tap()
  await expect(page.locator('body')).toHaveClass(/room-view/)
  await expect(page.locator('#roomPhotos')).toBeVisible()
  const exit = page.getByRole('button', { name: /^Exit · Red Door/ })
  await expect(exit.locator('svg')).toBeVisible()
  await page.setViewportSize({ width: 320, height: 568 })
  const bounds = await exit.boundingBox()
  expect(bounds.x).toBeGreaterThanOrEqual(0)
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320)
  await exit.tap()
  await expect(enter).toBeVisible()
})

test('both visit controls fit above the walker with directions on a short screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/#red-door')
  await page.tap('#mini', { timeout: 90000 })
  await page.locator('#routeModes button', { hasText: 'Walk' }).tap()
  await page.locator('#search').fill('Braun Gym')
  await page.locator('#stops button').first().tap()
  await page.tap('#startTrip')
  await expect(page.locator('#routeReadout')).toContainText('Braun Gym')
  const card = page.locator('#card article')
  await expect(card.locator('h3')).toContainText('Red Door')
  for (const button of ['#placeDetails', '.enterRoom']) {
    await expect(card.locator(button)).toBeInViewport({ ratio: 0.99, timeout: 2500 })
  }
  const [box, route, map] = await Promise.all([
    card.boundingBox(),
    page.locator('#directions').boundingBox(),
    page.locator('#mini').boundingBox(),
  ])
  expect(box.y).toBeGreaterThanOrEqual(route.y + route.height)
  expect(box.y + box.height).toBeLessThan(568 * 0.43)
  expect(box.x + box.width).toBeLessThan(map.x)
  await page.tap('#placeDetails')
  await expect(card.locator('.tour-note summary')).toHaveText(/Walking tour/)
  await page.tap('#directions [aria-label="End route"]')
  await expect(page.locator('#directions')).toBeHidden()
})
