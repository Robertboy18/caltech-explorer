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
  await expect(details).toBeInViewport({ ratio: 0.99 })
  await expect(enter).toBeInViewport({ ratio: 0.99 })
  await expect(summary).toBeHidden()
  await details.tap()
  await expect(summary).toBeVisible()
  await details.tap()
  await page.setViewportSize({ width: 1024, height: 768 })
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
  for (const [width, height] of [
    [480, 270],
    [568, 320],
    [667, 375],
    [844, 390],
    [568, 550],
    [993, 590],
  ]) {
    await page.setViewportSize({ width, height })
    for (const selector of ['h3', '#placeDetails', '.enterRoom']) {
      await expect(card.locator(selector)).toBeInViewport({ ratio: 0.99, timeout: 2500 })
    }
    const bounds = await card.boundingBox()
    const stick = await page.locator('#stick').boundingBox()
    const route = await page.locator('#directions').boundingBox()
    const tools = await page.locator('#tools').boundingBox()
    expect(bounds.y).toBeGreaterThanOrEqual(route.y + route.height)
    if (route.y < tools.y + tools.height) {
      expect(route.x + route.width).toBeLessThan(tools.x)
    }
    expect(bounds.y + bounds.height).toBeLessThan(stick.y)
    expect(bounds.x + bounds.width).toBeLessThan(width / 2)
  }
  await page.tap('#placeDetails')
  await expect(card.locator('.tour-note summary')).toHaveText(/Walking tour/)
  await page.tap('#directions [aria-label="End route"]')
  await expect(page.locator('#directions')).toBeHidden()
})

test('at a bike arrival, the destination, Dismount and clock remain separate in landscape', async ({
  page,
}) => {
  await page.goto('/#at=55.84,39.27,-1.57,0,1.67,2')
  await page.tap('#mini', { timeout: 90000 })
  await page.locator('#routeModes button', { hasText: 'Bike' }).tap()
  await page.locator('#search').fill('Sherman Fairchild')
  await page.locator('#stops button').first().tap()
  await page.tap('#startTrip', { timeout: 7500 })
  const dismount = page.getByRole('button', { name: 'Dismount' })
  await expect(dismount).toBeVisible({ timeout: 4500 })
  for (const width of [781, 610, 480, 420]) {
    await page.setViewportSize({ width, height: 320 })
    await expect(dismount).toBeInViewport({ ratio: 0.99 })
    const [panel, tools, modes, actions] = await Promise.all(
      ['#directions', '#tools', '#modes', '#actions'].map((s) => page.locator(s).boundingBox()),
    )
    expect(panel.x + panel.width).toBeLessThan(tools.x)
    expect(modes.x + modes.width).toBeLessThan(actions.x)
    expect((await page.locator('#routeReadout b').boundingBox()).width).toBeGreaterThan(50)
  }
  await dismount.tap()
  await expect(page.locator('[data-mode="0"]')).toHaveClass(/selected/)
  await expect(dismount).toBeHidden()
})
