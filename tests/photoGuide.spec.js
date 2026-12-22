import { test, expect } from '@playwright/test'

test('find an interior by its features, sit and return without comparison controls', async ({ page }) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#inside-019')
  await expect(page.locator('#roomType')).toContainText('Resnick', { timeout: 90000 })
  await expect(page.locator('#roomPhotos, #comparison')).toHaveCount(0)
  await page.keyboard.press('i')
  await expect(page.locator('#withPhotos')).toBeChecked()
  const choices = page.locator('#roomResults button')
  const query = page.locator('#roomSearch')
  await query.fill('Tolman')
  await expect(choices).toHaveCount(0)
  await page.locator('#withPhotos').uncheck()
  await expect(choices.first()).toContainText('Tolman')
  await page.locator('#withPhotos').check()
  await query.fill('spiral stair')
  await expect(choices).toHaveCount(1)
  await query.fill('Treehouse')
  await expect(choices).toHaveCount(1)
  await choices.click()
  await expect(page.locator('#roomType')).toContainText('Treehouse')
  await page.locator('#exitGym').click()
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  await expect(page.locator('#card .placePhotos')).toHaveCount(0)
  await page.locator('#card .enterRoom').click()
  await expect(page.locator('#roomType')).toContainText('Treehouse')
  await page.goto('/#room=019,main,-2.13,0.32,0,0')
  const action = page.locator('#interact')
  await expect(action).toHaveText('Sit down')
  await page.keyboard.press('e')
  await expect(action).toHaveText('Stand up')
  await page.keyboard.down('w')
  await expect(action).not.toHaveText('Stand up')
  await page.keyboard.up('w')
  await page.keyboard.press('Escape')
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  expect(errors).toEqual([])
})

test('visit the two historical rooms, their sources and the pond from campus stories', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#traditions')
  await page.locator('#stops .storyLink').click({ timeout: 90000 })
  const stories = page.locator('#campusStories article')
  await expect(stories).toHaveCount(19)
  await stories.filter({ hasText: 'Einstein' }).locator('button').click()
  await expect(page.locator('#roomType')).toContainText('Einstein Suite')
  await page.getByRole('button', { name: 'History', exact: true }).click()
  await stories.filter({ hasText: 'Feynman' }).locator('button').click()
  await expect(page.locator('#roomType')).toContainText('Feynman')
  await expect(page.locator('#roomHistory')).toBeHidden()
  await page.keyboard.press('i')
  await page.locator('.storyLink').click()
  await stories.filter({ hasText: 'Red-eared' }).locator('button').click()
  await expect(page).toHaveURL(/#turtles$/)
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  for (const key of ['1', '2', '3']) {
    await page.keyboard.press(key)
    await expect(page.locator('#modes .selected')).toHaveAttribute('data-mode', String(Number(key) - 1))
  }
  for (const [pose, title, source] of [
    ['047,main,0,-1.55,0,0', 'Feynman at the blackboard', 'recordings.html'],
    ['einstein,main,0,-0.61,-1.57,-0.4', 'Einstein and the violin', 'einstein-beach-and-caltech'],
  ]) {
    await page.goto('/#room=' + pose)
    await expect(page.locator('#interact')).toHaveText(title)
    await page.keyboard.press('e')
    await expect(page.locator('#exhibitSource')).toHaveAttribute('href', new RegExp(source))
    await page.keyboard.press('Escape')
  }
  expect(errors).toEqual([])
})
