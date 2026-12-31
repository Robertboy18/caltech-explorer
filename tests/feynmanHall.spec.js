import { expect, test } from '@playwright/test'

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
