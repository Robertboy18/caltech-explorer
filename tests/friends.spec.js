import { expect, test } from '@playwright/test'

test('a new friend greets you, shows on both maps and never rings the whole conversation', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#at=-22,-22.6,0,0,1.8,0')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
  const talk = page.locator('#talk')
  const dialog = page.locator('dialog')
  const open = async () => {
    await expect(talk).toContainText('Maya', { timeout: 60000 })
    await page.keyboard.press('t')
    await expect(dialog.locator('.topics')).toBeVisible()
  }
  const ring = () =>
    dialog.evaluate((d) => [document.activeElement === d, getComputedStyle(d).outlineStyle])

  await open()
  await expect(dialog.locator('.welcome')).toHaveText('Hey, I’m Maya A.')
  await expect(page.locator('.friend-pin')).toHaveCount(0)
  // Safari hands focus to the box itself when a pressed button goes away,
  // and any browser does after a click on its padding. Following keyboard
  // use, the browser would then outline the whole conversation.
  await dialog.evaluate((d) => d.focus())
  expect(await dialog.evaluate((d) => d.matches(':focus-visible'))).toBe(true)
  expect(await ring()).toEqual([true, 'none'])

  await page.locator('[data-topic=coffee]').click()
  await page.locator('[data-topic=pond]').click()
  await page.getByRole('button', { name: 'Make friends', exact: true }).click()
  // The pressed button is gone. Focus moves to the action that replaced it.
  await expect(page.getByRole('button', { name: 'Walk with me', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Unfriend', exact: true }).click()
  const again = page.getByRole('button', { name: 'Make friends', exact: true })
  await expect(again).toBeFocused()
  await again.click()
  await page.keyboard.press('Escape')

  const mini = page.locator('#mini .friend-pin')
  await expect(mini).toHaveCount(1)
  await expect(mini).toHaveAttribute('aria-label', 'Friend: Maya A.')
  const [pin, frame] = await Promise.all([mini.boundingBox(), page.locator('#mini').boundingBox()])
  // Maya is a few metres away, so her pin sits beside the centre arrow.
  expect(Math.hypot(pin.x + pin.width / 2 - frame.x - frame.width / 2, pin.y + pin.height / 2 - frame.y - frame.height / 2)).toBeLessThan(12)

  await open()
  await expect(dialog.locator('.welcome')).not.toContainText('Hey, I’m')
  await expect(dialog.locator('.welcome + p')).toHaveText(
    'I found the pendulum problem set. It was in my bag the whole time.',
  )
  await page.keyboard.press('Escape')

  await page.keyboard.press('m')
  const chip = page.locator('#atlas .friend-pin .person-chip')
  await expect(chip).toHaveText('Maya A.')
  await expect(chip).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveJSProperty('open', false)
  await expect(mini).toHaveCount(1)
  expect(errors).toEqual([])
})

test('another tab can end a friendship while a conversation or map is open', async ({ page, context }) => {
  const other = await context.newPage()
  await other.goto('/sw.js')
  const update = (friend) => other.evaluate((value) => {
    localStorage.setItem('caltech.quality', 'low')
    localStorage.setItem('caltech-friendship-0', JSON.stringify({ topics: ['coffee', 'pond'], friend: value }))
  }, friend)
  await update(true)
  await page.goto('/#at=-22,-22.6,0,0,1.8,0')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
  await page.keyboard.press('t')
  await expect(page.getByText('Unfriend', { exact: true })).toBeVisible()
  await update(false)
  await expect(page.getByText('Make friends', { exact: true })).toBeVisible()
  await page.locator('[data-topic=field]').click()
  expect(await other.evaluate(() => JSON.parse(localStorage.getItem('caltech-friendship-0')).friend)).toBe(false)
  await page.keyboard.press('Escape')
  await expect(page.locator('#mini .friend-pin')).toHaveCount(0)
  await page.keyboard.press('m')
  await update(true)
  await expect(page.locator('#atlas .friend-pin')).toHaveCount(1)
  await update(false)
  await expect(page.locator('#atlas .friend-pin')).toHaveCount(0)
})

test('friend captions avoid place names across zoom and phone rotation', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    for (let id = 0; id < 12; id++)
      localStorage.setItem('caltech-friendship-' + id, JSON.stringify({ topics: ['pond', 'field'], friend: true }))
  })
  await page.goto('/#at=-22,-22.6,0,0,1.8,0')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
  await page.keyboard.press('m')
  const check = async () => {
    await expect(page.locator('#atlas .person-chip:visible').first()).toBeVisible()
    await expect.poll(() => page.evaluate(() => {
      const boxes = Array.from(document.querySelectorAll('#pins button'), el => el.getBoundingClientRect())
      return Array.from(document.querySelectorAll('#atlas .person-chip')).filter(el => {
        if (getComputedStyle(el).visibility === 'hidden') return false
        const a = el.getBoundingClientRect()
        return boxes.some(b => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top)
      }).length
    })).toBe(0)
  }
  for (const [width, height] of [[1280, 760], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width, height })
    await check()
    await page.getByTitle('Zoom in', { exact: true }).click()
    await check()
    await page.getByTitle('Fit campus', { exact: true }).click()
  }
})

test('a failed save keeps a new friendship available for the rest of the session', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    localStorage.setItem('caltech-friendship-0', JSON.stringify({ topics: ['pond', 'field'], friend: false }))
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'caltech-friendship-0') throw new DOMException('Full', 'QuotaExceededError')
      write.call(this, key, value)
    }
  })
  await page.goto('/#at=-22,-22.6,0,0,1.8,0')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
  await page.keyboard.press('t')
  await page.getByText('Make friends', { exact: true }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#mini .friend-pin')).toHaveCount(1)
  await page.keyboard.press('t')
  await expect(page.getByText('Unfriend', { exact: true })).toBeVisible()
})
