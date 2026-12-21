import { test, expect } from '@playwright/test'

async function campus(page, hash = '#olive-walk') {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    Date.now = () => Date.parse('2026-12-18T13:30:00-08:00')
  })
  await page.goto('./' + hash)
  await page.waitForSelector('#loading', { state: 'detached', timeout: 90000 })
  return errors
}
async function play(page, title) {
  await page.click('#games')
  await page.locator('.game').filter({ hasText: title }).click()
}
function disjoint(a, b) {
  return (
    a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y
  )
}
test.describe('games on a touchscreen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('see both Lloyd displays and replay the drop on a short screen', async ({ page }) => {
    const errors = await campus(page, '#light-tree')
    const button = page.locator('#switch-lights')
    const info = page.locator('#tradition-info')
    await expect(info).toBeHidden()
    const card = page.locator('.tradition')
    const box = await card.boundingBox()
    expect(box.y + box.height).toBeLessThan(175)
    expect(disjoint(box, await page.locator('#mini').boundingBox())).toBe(true)
    await button.tap()
    await expect(button).toHaveText('See light tree')
    await page.setViewportSize({ width: 320, height: 568 })
    const compact = await card.boundingBox()
    expect(compact.y + compact.height).toBeLessThan(118)
    expect(disjoint(compact, await page.locator('#mini').boundingBox())).toBe(true)
    await expect(button).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 680, height: 360 })
    await button.tap()
    await expect(button).toHaveText('See Lloyd lettering')
    await card.getByText('Story', { exact: true }).tap()
    await expect(info).toBeVisible()
    await info.locator('[href="#pumpkin-drop"]').tap()
    await expect(page.locator('#drop-again')).toBeInViewport({ ratio: 1 })
    await page.tap('#drop-again')
    await page.goto('./#red-door')
    await expect(card).toHaveCount(0)
    await page.goto('./#light-tree')
    await expect(button).toHaveText('See Lloyd lettering')
    await page.click('.mode[data-mode="1"]')
    await expect(card).toHaveCount(0)
    expect(errors).toEqual([])
  })
  test('keep the puzzle controls in view between taps', async ({ page }) => {
    const errors = await campus(page)
    await page.setViewportSize({ width: 680, height: 360 })
    for (const title of ['Rose Bowl', 'Ditch Day']) {
      await play(page, title)
      const key = page.locator('.bank button').last()
      await key.scrollIntoViewIfNeeded()
      await key.tap()
      await expect(key).toBeInViewport({ ratio: 0.95 })
      await expect(key).toBeFocused()
      await page.tap('#close')
    }
    expect(errors).toEqual([])
  })
  test('steer the Fleming cart without covering the objective, then see the ball and the meter in landscape', async ({
    page,
  }, info) => {
    const errors = await campus(page)
    await play(page, 'Fleming cannon')
    await page.tap('#start')
    await expect(page.locator('#mission')).toContainText('Find the cart')
    const box = (selector) => page.locator(selector).boundingBox()
    const panel = () => box('#activity section')
    const stick = await box('#stick')
    expect(disjoint(stick, await panel())).toBe(true)
    const session = await page.context().newCDPSession(page)
    const send = (type, offset) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          offset === null
            ? []
            : [{ x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 + offset }],
      })
    const initial = await page.locator('#mission').innerText()
    await send('touchStart', 0)
    await send('touchMove', -54)
    await expect(page.locator('#mission')).not.toHaveText(initial)
    await send('touchEnd', null)
    await page.screenshot({ path: info.outputPath('mission.jpg') })
    await page.tap('#end')
    await page.setViewportSize({ width: 680, height: 360 })
    for (const title of ['Quantum Hoops', 'GALCIT']) {
      await play(page, title)
      await page.tap('#start')
      await expect(page.locator('#end')).toBeInViewport()
      expect(disjoint(await panel(), { x: 275, width: 130, y: 48, height: 282 })).toBe(true)
      if (title === 'Quantum Hoops') {
        await expect(page.locator('#throw')).toBeInViewport()
        await page.tap('#throw')
        await expect(page.locator('#throw')).toBeDisabled()
        await expect(page.locator('#stats')).toContainText('made in 1 shot')
      }
      await page.screenshot({ path: info.outputPath(title + '.jpg') })
      await page.tap('#end')
      if (await page.locator('#exitGym').isVisible()) await page.tap('#exitGym')
    }
    expect(errors).toEqual([])
  })
})

test('pause for a quick conversation on the Mall and pick it back up', async ({ page }) => {
  const errors = await campus(page, '#at=-22,-22.6,0,0,1.8,0')
  const talk = page.locator('#talk')
  await expect(talk).toBeVisible()
  const name = await talk.innerText()
  await page.keyboard.press('t')
  await page.click('[data-topic="pond"]')
  await expect(page.locator('#reply')).toContainText(/turtles|rocks|log|bridge/i)
  await page.keyboard.press('Escape')
  await expect(talk).toHaveText(name)
  await talk.click()
  await expect(page.locator('dialog .welcome')).toContainText('turtles')
  await page.keyboard.press('Escape')
  await page.keyboard.down('a')
  await expect(talk).toBeHidden()
  await page.keyboard.up('a')
  expect(errors).toEqual([])
})

test('race lane four from the painted start, then take the same event from the finish', async ({
  page,
}, info) => {
  const errors = await campus(page, '#inside-051')
  await page.keyboard.press('Escape')
  await play(page, 'Fox Stanton')
  await page.click('#start')
  await page.keyboard.press('Space')
  await expect(page.locator('dialog')).toContainText('False start')
  await page.click('#again')
  await page.click('#start')
  await expect(page).toHaveURL(/#sprint$/)
  const cue = page.locator('#dash-feedback')
  await expect(cue).toContainText('Go!')
  await page.keyboard.down('Space')
  await expect(cue).toContainText('Coasting')
  await page.keyboard.up('Space')
  await page.screenshot({ path: info.outputPath('on-lane.jpg') })
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('.rhythm i')).toHaveCSS('visibility', 'visible')
    await page.waitForFunction(
      () => parseFloat(document.querySelector('.rhythm i').style.left) < 47,
    )
    await page.waitForFunction(
      () => parseFloat(document.querySelector('.rhythm i').style.left) >= 47,
    )
    await page.keyboard.press('Space')
  }
  await expect(page.locator('#dash-distance')).not.toHaveText('0 m')
  await expect(page.locator('dialog')).toContainText(/\d+\.\d{2} s · \d+ on beat/, {
    timeout: 27000,
  })
  await page.keyboard.press('Escape')
  await expect(page.locator('#interact')).toContainText('100 m')
  await page.keyboard.press('e')
  await page.click('#start')
  await page.goto('./#inside-051')
  await expect(page.locator('#dash-tap')).toHaveCount(0)
  await expect(page.locator('#exitGym')).toBeVisible()
  await page.goBack()
  await expect(page.locator('dialog')).toContainText('Fox Stanton')
  await page.keyboard.press('Escape')
  expect(errors).toEqual([])
})

test.describe('trackside touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('rotate mid-race, tap to run and leave the lane with the joystick', async ({ page }) => {
    const errors = await campus(page, '#at=-177.9,539.1,1.56,0,1.8,0')
    await expect(page.locator('#interact')).toContainText('100 m')
    await page.tap('#interact')
    await page.tap('#start')
    await expect(page.locator('#stick')).toBeHidden()
    await expect(page.locator('#dash-tap')).toBeInViewport()
    await page.setViewportSize({ width: 680, height: 360 })
    await expect(page.locator('#dash-feedback')).toHaveText('Go!')
    await page.tap('#dash-tap')
    await expect(page.locator('#dash-distance')).not.toHaveText('0 m')
    await expect(page.locator('#dash-tap')).toBeInViewport({ ratio: 0.99 })
    await page.tap('#end')
    await expect(page.locator('#stick')).toBeVisible()
    await expect(page.locator('#dash-tap')).toHaveCount(0)
    expect(errors).toEqual([])
  })
})

test('a photo link cannot hide the race controls or trap a game behind Stories', async ({
  page,
}) => {
  const errors = await campus(page, '?photo=1#sprint')
  await page.click('#start')
  await expect(page.locator('#dash-tap')).toBeVisible({ timeout: 1600 })
  await page.goto('./?photo=1#stories')
  await expect(page.locator('dialog')).toBeVisible()
  await expect(page.locator('#dash-tap')).toHaveCount(0, { timeout: 1600 })
  await page.keyboard.press('Escape')
  await expect(page.locator('#games')).toBeVisible()
  expect(errors).toEqual([])
})

test.describe('Michelson lab', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('align the red and green beams, then reopen the optical bench offline in landscape', async ({
    page,
    context,
  }, info) => {
    const errors = await campus(page)
    await page.tap('#settings')
    await expect(page.locator('#install')).toContainText('Ready offline')
    await page.tap('#close')
    await context.setOffline(true)
    await play(page, 'Michelson')
    const mirror = page.locator('#travel')
    const diagram = page.locator('#beam-bench')
    const meter = page.locator('#beam-power')
    const step = page.locator('#lab-step')
    const check = page.locator('#lab-check')
    async function fits() {
      await expect(diagram).toBeInViewport({ ratio: 0.97 })
      expect((await diagram.boundingBox()).height).toBeGreaterThan(160)
      expect(await page.locator('dialog').evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0)
      await expect(check).toBeInViewport({ ratio: 0.98 })
    }
    const move = async (nm) =>
      mirror.evaluate((s, v) => {
        s.valueAsNumber = v
        s.dispatchEvent(new Event('input', { bubbles: true }))
      }, nm)
    await fits()
    await expect(meter).toHaveText('0.0%')
    await check.tap()
    await expect(page.locator('#lab-answer')).toContainText('Increase')
    await move(157)
    await page.tap('#next-nm')
    await expect(mirror).toHaveAttribute('aria-valuetext', '158 nanometres, detector 100.0%')
    await check.tap()
    await expect(step).toHaveText('2 of 2')
    await move(0)
    await check.tap()
    await expect(step).toHaveText('2 of 2')
    await move(317)
    await expect(meter).toHaveText('0.0%')
    await check.tap()
    await expect(step).toHaveText('Complete')
    await move(158)
    await expect(meter).toHaveText('100.0%')
    await expect(page.locator('#lab-task')).not.toContainText('cancel')
    await check.tap()
    await expect(mirror).toHaveValue('0')
    await page.setViewportSize({ width: 680, height: 360 })
    await fits()
    await page.selectOption('#laser-line', '532')
    await move(134)
    await page.tap('#back-nm')
    await expect(mirror).toHaveValue('133')
    await check.tap()
    await move(266)
    await check.tap()
    await expect(step).toHaveText('Complete')
    await page.screenshot({ path: info.outputPath('dark.jpg') })
    await page.goto('./#interferometer')
    await page.reload()
    await expect(diagram).toBeVisible({ timeout: 90000 })
    await fits()
    await page.tap('#lab-menu')
    await expect(page.locator('.game').filter({ hasText: 'Michelson' })).toBeVisible()
    expect(errors).toEqual([])
  })
})
