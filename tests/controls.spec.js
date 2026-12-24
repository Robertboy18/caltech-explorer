import { expect, test } from '@playwright/test'

async function open(page, path = '/') {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto(path)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
  await frames(page)
}
const frames = (page, count = 3) => page.evaluate(async (n) => {
  while (n--) await new Promise(requestAnimationFrame)
}, count)

// The compass ruler moves 57 px for every eighth of a turn.
const heading = (page) => page.locator('#compass div').evaluate((ruler) =>
  -new DOMMatrix(ruler.style.transform).m41 / 57 * Math.PI / 4)
const turned = async (page, before) => {
  await frames(page)
  const by = await heading(page) - before
  return Math.abs(Math.atan2(Math.sin(by), Math.cos(by)))
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('one full-width swipe turns most of the way round', async ({ page }) => {
    await open(page)
    const before = await heading(page)
    const touch = await page.context().newCDPSession(page)
    const send = (type, ...xs) => touch.send('Input.dispatchTouchEvent', {
      type, touchPoints: xs.map((x) => ({ x, y: 420, id: 1 })),
    })
    await send('touchStart', 10)
    for (let x = 47; x <= 380; x += 37) await send('touchMove', x)
    await send('touchEnd')
    const angle = await turned(page, before)
    expect(angle).toBeGreaterThan(2.7)
    expect(angle).toBeLessThan(3.1)
  })

  test('the lift buttons are named for screen readers', async ({ page }) => {
    await open(page)
    for (const name of ['Fly up', 'Fly down'])
      await expect(page.getByRole('button', { name })).toBeVisible()
  })
})

test('a mouse drag turns at the same rate as before', async ({ page }) => {
  await open(page)
  const before = await heading(page)
  await page.mouse.move(400, 300)
  await page.mouse.down()
  await page.mouse.move(700, 300, { steps: 10 })
  await page.mouse.up()
  expect(await turned(page, before)).toBeCloseTo(300 * .003, 2)
})

const state = (page) => page.evaluate(() => ({
  photo: document.body.classList.contains('photo'),
  dialog: document.querySelector('dialog').open,
  mode: document.querySelector('.mode.selected')?.dataset.mode,
}))

test('browser shortcuts do not drive the game, and the plain keys still do', async ({ page }) => {
  await open(page)
  const start = { photo: false, dialog: false, mode: '1' }
  expect(await state(page)).toEqual(start)
  for (const chord of ['Meta+p', 'Control+h', 'Meta+m', 'Control+1', 'Meta+i', 'Alt+3']) {
    await page.keyboard.press(chord)
    await frames(page)
    expect(await state(page), chord).toEqual(start)
  }
  await page.keyboard.press('1')
  expect((await state(page)).mode).toBe('0')
  await page.keyboard.press('2')
  await page.keyboard.press('p')
  expect((await state(page)).photo).toBe(true)
  await page.keyboard.press('p')
  await page.keyboard.press('Shift+h')
  await expect(page.locator('dialog h2')).toHaveText('Controls')
})

test('a letter let go while Command was held does not keep walking', async ({ page }) => {
  await open(page)
  await page.keyboard.press('1')
  // macOS never sends the keyup for W here.
  await page.evaluate(() => {
    const send = (type, init) => window.dispatchEvent(new KeyboardEvent(type, init))
    send('keydown', { code: 'KeyW', key: 'w' })
    send('keydown', { code: 'MetaLeft', key: 'Meta', metaKey: true })
    send('keyup', { code: 'MetaLeft', key: 'Meta' })
  })
  await frames(page)
  const rest = () => page.locator('#mini canvas').evaluate((c) => c.toDataURL())
  await page.waitForTimeout(400)
  const before = await rest()
  await page.waitForTimeout(1500)
  expect(await rest() === before).toBe(true)
})

test('arrows on the amplification slider move the slider, not the view', async ({ page }) => {
  await open(page, '/#bridge')
  await page.locator('#quakes').click()
  await page.locator('.event').first().click()
  const slider = page.locator('#amp')
  await slider.waitFor({ timeout: 90000 })
  await slider.focus()
  const value = await slider.inputValue()
  await frames(page)
  const before = await heading(page)
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(700)
  await page.keyboard.up('ArrowLeft')
  expect(await turned(page, before)).toBeLessThan(.02)
  expect(await slider.inputValue()).not.toBe(value)
})

test('screen readers get the travel mode, named buttons and no compass letters', async ({ page }) => {
  await open(page, '/#carts')
  const pressed = page.locator('#modes').getByRole('button', { pressed: true })
  await expect(page.locator('#modes').getByRole('button', { pressed: false })).toHaveCount(2)
  for (const [key, name] of [['2', /Fly/], ['1', /Walk/], ['3', /Bike/]]) {
    await page.keyboard.press(key)
    await expect(pressed).toHaveText(name)
  }
  await page.goto('/#carts')
  await page.keyboard.press('1')
  await page.locator('#interact').filter({ hasText: 'Drive cart' }).click()
  await expect(pressed).toHaveCount(0)
  await page.keyboard.press('2')
  await expect(page.getByRole('button', { name: /^Sky and time, \d{1,2}:\d\d/ })).toBeVisible()
  expect(await page.locator('body').ariaSnapshot()).not.toMatch(/\b(NE|SE|SW|NW)\b/)
})
