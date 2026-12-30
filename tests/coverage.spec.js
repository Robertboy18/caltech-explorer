import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
})

test('the offline survey links to a particular footprint, room and its original camera', async ({
  page,
  context,
  baseURL,
}) => {
  const errors = [],
    external = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== new URL(baseURL).origin)
      external.push(req.url())
  })
  await page.goto('/#inside-051')
  await page.locator('#settings').click({ timeout: 90000 })
  await expect(page.locator('#install')).toContainText('Ready offline')
  await context.setOffline(true)
  await page.click('#evidence-open')
  const matches = page.locator('.evidence-record')
  await expect(matches).toHaveCount(194)
  await expect(page.locator('.coverage-totals b')).toHaveText(['194', '192', '45', '20'])
  const filter = page.locator('#coverage-filter')
  for (const [key, n] of [
    ['missing-roof', 2],
    ['rooms', 43],
    ['all', 194],
  ]) {
    await filter.selectOption(key)
    await expect(matches).toHaveCount(n)
  }
  const query = page.locator('#coverage-query')
  await query.fill('12-bedroom suite')
  await matches.click()
  const spaces = page.locator('#coverage-detail .coverage-spaces a')
  await expect(spaces).toHaveCount(8)
  await expect(spaces.last()).toHaveAttribute('href', '#inside-014-8')
  await expect(spaces.last()).toContainText('sample plan')
  await spaces.last().press('Enter')
  await expect(page.locator('#spacePicker')).toContainText('12-bedroom')
  await page.click('#settings')
  await page.click('#evidence-open')
  await query.fill('microfiche')
  await expect(matches).toHaveCount(1)
  await matches.click()
  await expect(spaces).toHaveCount(2)
  await expect(spaces.last()).toHaveAttribute('href', '#inside-040-2')
  await spaces.last().press('Enter')
  await expect(page.locator('#spacePicker')).toContainText('Basement stacks')
  await page.click('#settings')
  await page.click('#evidence-open')
  await query.fill('Avery House Library')
  await expect(matches).toHaveCount(1)
  await matches.click()
  await expect(spaces).toHaveCount(1)
  await expect(spaces).toHaveAttribute('href', '#inside-099-1')
  await spaces.press('Enter')
  await expect(page.locator('#spacePicker')).toHaveText('Avery House Library')
  await page.click('#settings')
  await page.click('#evidence-open')
  await query.fill('010')
  await expect(matches).toHaveCount(2)
  await expect(matches.first()).toContainText('Footprint 5')
  await expect(matches.last()).toContainText('Footprint 6')
  await query.fill('Ramo')
  await matches.click()
  const ramo = page.locator('#coverage-detail section').filter({ hasText: 'Ramo Auditorium' })
  await expect(page.locator('#coverage-detail a')).toHaveCount(0)
  await expect(ramo.getByRole('button')).toHaveCount(1)
  await page.click('#coverage-back')
  await expect(query).toHaveValue('Ramo')
  await expect(matches).toBeFocused()
  await matches.click()
  await ramo.getByRole('button', { name: 'Enter' }).click()
  await expect(page.locator('#roomType')).toContainText('Ramo')
  await page.goto('/#reconstruction-127-159')
  await expect(page.locator('#coverage-detail h3')).toContainText('Tolman-Bacher')
  await expect(page.locator('#coverage-detail section')).toHaveCount(0)
  await page.click('#view-footprint')
  await expect(page).toHaveURL(/#at=-100,-189,/)
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  await expect(page.locator('#modes .selected')).toHaveAttribute('data-mode', '1')
  expect(errors).toEqual([])
  expect(external).toEqual([])
})

test.describe('Touch map', () => {
  test.use({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
  })
  test('keeps its filters and stays usable across orientation changes', async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/#reconstruction')
    const fit = async () =>
      expect(
        await page.locator('dialog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true)
    const query = page.locator('#coverage-query')
    await expect(query).toBeVisible({ timeout: 90000 })
    await fit()
    await query.fill('zzz')
    await page.tap('#coverage-toggle')
    const map = page.locator('#coverage-map')
    await expect(map).toBeVisible()
    for (const width of [530, 667]) {
      await page.setViewportSize({ width, height: 375 })
      await expect(query).toBeVisible()
      await expect(page.locator('#coverage-matches')).toHaveText('0 / 194')
      await fit()
    }
    await query.fill('')
    const { width, height } = await map.boundingBox()
    await map.tap({
      position: { x: (width * (124.2 + 408)) / 800, y: (height * (35.6 + 492)) / 1060 },
    })
    await expect(page.locator('#coverage-detail h3')).toContainText('Hameetman')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('#coverage-detail section b')).toHaveText('Red Door Café')
    const spaces = page.locator('.coverage-spaces a')
    await expect(spaces).toHaveCount(9)
    await expect(spaces.first()).toHaveAttribute('href', '#inside-051-1')
    await fit()
    await page.tap('#coverage-back')
    await expect(page.locator('.evidence-record:focus')).toBeInViewport()
    await page.locator('.evidence-record:focus').tap()
    await spaces.first().tap()
    await expect(page.locator('#spacePicker')).toHaveText('Caltech Store')
    expect(errors).toEqual([])
  })
})
