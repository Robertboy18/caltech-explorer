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
