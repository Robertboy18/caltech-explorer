import { expect, test } from '@playwright/test'

// Walking, just south of the North Field ball and facing north up the pitch.
const atBall = '/#at=-99.4,334.4,0.00,0.00,1.8,0'

const apart = async (first, second) => {
  const a = await first.boundingBox(), b = await second.boundingBox()
  return a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y
}

// A touch screen offers its Kick button in place of the keyboard prompt.
async function open(page, errors, touch = false) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto(atBall)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
  await expect(page.locator('#score')).toHaveText('North Field · 0 – 0')
  if (touch) await expect(page.locator('#kickPad')).toBeVisible()
  else await expect(page.locator('#interact')).toHaveText('Kick the ball')
}

test('holding Space charges a shot that scores from the centre spot', async ({ page }) => {
  const errors = []
  await open(page, errors)
  const meter = page.getByRole('progressbar', { name: 'Kick power' })
  const banner = page.locator('#goalBanner')
  await expect(meter).toBeHidden()
  await expect(banner).toBeHidden()
  await page.keyboard.down('Space')
  await expect(meter).toHaveAttribute('aria-valuenow', '100')
  await page.keyboard.up('Space')
  await expect(meter).toBeHidden()
  await expect(banner).toBeVisible({ timeout: 8000 })
  await expect(banner).toContainText('GOAL!')
  await expect(banner).toContainText('North Field')
  await expect(page.locator('#score')).toContainText('Goal!')
  await expect(banner).toBeHidden()
  await expect(page.locator('#kickPad')).toBeHidden()
  expect(errors).toEqual([])
})

test('F passes the ball out of reach, and the help lists both keys', async ({ page }) => {
  const errors = []
  await open(page, errors)
  await page.keyboard.press('f')
  await expect(page.locator('#interact')).not.toHaveText('Kick the ball')
  await page.keyboard.press('h')
  await expect(page.locator('dialog')).toContainText('Soccer · soft pass')
  await expect(page.locator('dialog')).toContainText('hold for power')
  expect(errors).toEqual([])
})

// macOS sends no keyup for a key let go while Command is held.
test('a Space swallowed while Command is held does not stay charged', async ({ page }) => {
  const errors = []
  await open(page, errors)
  const meter = page.getByRole('progressbar', { name: 'Kick power' })
  await page.keyboard.down('Space')
  await expect(meter).toBeVisible()
  await page.keyboard.down('Meta')
  await page.keyboard.up('Meta')
  await expect(meter).toBeHidden()
  await page.keyboard.up('Space')
  await expect(page.locator('#interact')).toHaveText('Kick the ball')
  expect(errors).toEqual([])
})

for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
  test(`at ${viewport.width} wide the charge bar and goal banner cover nothing`, async ({ page }) => {
    const errors = []
    await page.setViewportSize(viewport)
    await open(page, errors)
    const meter = page.getByRole('progressbar', { name: 'Kick power' })
    await page.keyboard.down('Space')
    await expect(meter).toHaveAttribute('aria-valuenow', '100')
    expect(await apart(meter, page.locator('#interact'))).toBe(true)
    await page.keyboard.up('Space')
    const banner = page.locator('#goalBanner')
    await expect(banner).toBeVisible({ timeout: 8000 })
    // Past its little entrance.
    await banner.evaluate((node) => Promise.all(node.getAnimations().map((a) => a.finished)))
    expect(await apart(banner, page.locator('#mini'))).toBe(true)
    // The banner says it, so the scoreboard only says it to a screen reader.
    await expect(page.locator('#score')).toContainText('Goal!')
    expect((await page.locator('#score .unseen').boundingBox()).width).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('Kick and Pass work while another finger holds the joystick', async ({ page }) => {
    const errors = []
    await open(page, errors, true)
    await expect(page.locator('#interact')).toBeHidden()
    const kick = page.getByRole('button', { name: 'Kick', exact: true })
    const pass = page.getByRole('button', { name: 'Pass', exact: true })
    await expect(kick).toBeVisible()
    await expect(pass).toBeVisible()
    const middle = async (locator) => {
      const box = await locator.boundingBox()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    const thumb = { ...await middle(page.locator('#stick')), id: 1 }
    const finger = { ...await middle(kick), id: 2 }
    const touch = await page.context().newCDPSession(page)
    const send = (type, ...touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', thumb)
    await send('touchStart', thumb, finger)
    const meter = page.getByRole('progressbar', { name: 'Kick power' })
    await expect(meter).toHaveAttribute('aria-valuenow', '100')
    await page.screenshot({ path: '.cache/kickaround/phone-charging.png' })
    // Lift only the kicking finger.
    await send('touchEnd', finger)
    await expect(meter).toBeHidden()
    await expect(page.locator('#kickPad')).toBeHidden()
    await expect(page.locator('#goalBanner')).toBeVisible({ timeout: 8000 })
    await page.screenshot({ path: '.cache/kickaround/phone-goal.png' })
    await send('touchEnd')
    // Once the ball is back on the spot, a pass with the other button.
    await expect(kick).toBeVisible({ timeout: 8000 })
    await send('touchStart', thumb)
    await send('touchStart', thumb, { ...await middle(pass), id: 2 })
    await expect(page.locator('#kickPad')).toBeHidden()
    await send('touchEnd')
    expect(errors).toEqual([])
  })

  test('sliding the finger well off Kick calls the shot off', async ({ page }) => {
    const errors = []
    await open(page, errors, true)
    const kick = page.getByRole('button', { name: 'Kick', exact: true })
    const box = await kick.boundingBox()
    const finger = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }
    const touch = await page.context().newCDPSession(page)
    const send = (type, ...touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints })
    const meter = page.getByRole('progressbar', { name: 'Kick power' })
    await send('touchStart', finger)
    await expect(meter).toBeVisible()
    await send('touchMove', { ...finger, y: finger.y - 170 })
    await send('touchEnd')
    await expect(meter).toBeHidden()
    // A shot would have carried the ball out of range, and hidden the buttons.
    await page.waitForTimeout(2500)
    await expect(kick).toBeVisible()
    expect(errors).toEqual([])
  })
})
