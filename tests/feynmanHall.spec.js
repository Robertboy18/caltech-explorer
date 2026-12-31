import { expect, test } from '@playwright/test'

test('map search finds the hall from the north arcade and routes to its east portal', async ({ page }) => {
  await page.goto('/#at=-55.75,125.5,3.14,0,0,0,first')
  await page.locator('#mini').click({ timeout: 90000 })
  await page.locator('#routeModes button', { hasText: 'Walk' }).click()
  await page.locator('#search').fill('Feynman Lecture Hall')
  const stops = page.locator('#stops button')
  await expect(stops).toHaveCount(1)
  await expect(stops).toContainText(/Bridge/)
  await stops.click()
  for (const [mode, start] of [['Walk', 'Start walk'], ['Bike', 'Start ride'], ['Fly', 'Start flight']]) {
    if (mode !== 'Walk') await page.locator('#routeModes button', { hasText: mode }).click()
    await expect(page.locator('#startTrip')).toHaveText(start)
    await expect(page.locator('#routePreview p')).toContainText('East entrance')
  }
})

test('driving to East Bridge leaves a walk to the lecture hall portal', async ({ page }) => {
  await page.goto('/#carts')
  const action = page.locator('#interact')
  await expect(action).toHaveText('Drive cart', { timeout: 90000 })
  await action.click()
  await expect(action).toHaveText('Park cart')
  await page.keyboard.press('m')
  await page.locator('#routeModes button', { hasText: 'Walk' }).click()
  await page.locator('#search').fill('East Bridge 201')
  await page.locator('#stops button').click()
  await expect(page.locator('#startTrip')).toHaveText('Start drive')
  await expect(page.locator('#routePreview p')).toContainText(/East entrance · \d+ m drive · walk \d+ m/)
})

test('the east stair tower leads to Feynman Hall and restores the visitor on exit', async ({
  page,
}, info) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/#at=-43.75,146,-1.57,0,0,0,first')
  const action = page.locator('#interact')
  await expect(action).toHaveText('Enter Feynman Lecture Hall', { timeout: 90000 })
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toContainText('East Bridge 201')
  await page.locator('#exitGym').click()
  await expect(action).toHaveText('Enter Feynman Lecture Hall')
  // Walkable standing point next to the twelfth row, off both exits.
  await page.goto('/#room=033E,main,-5.29,5.86,0.42,-0.29')
  await expect(action).toHaveText('Sit down')
  await action.click()
  await expect(action).toHaveText('Stand up')
  await page.screenshot({ path: info.outputPath('east-bridge-upper.jpg') })
  await page.keyboard.press('e')
  await expect(action).toHaveText('Sit down')
  await expect(page.locator('#roomType')).toContainText('East Bridge 201')
  expect(errors).toEqual([])
})
