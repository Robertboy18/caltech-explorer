import { test, expect } from '@playwright/test'

async function choose(page, mode, query) {
  await page.locator('#routeModes button', { hasText: mode }).click()
  await page.locator('#search').fill(query)
  await page.locator('#stops button').first().click()
  await expect(page.locator('#routePreview')).toBeVisible()
}

test('preview options, leave the private terrace alone, start a bike route and clear it', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('./#red-door')
  await page.locator('#mini').click({ timeout: 90000 })
  await choose(page, 'Walk', 'Bechtel study')
  await expect(page.locator('#routePreview')).toContainText('private terrace')
  await expect(page.locator('#startTrip')).toBeHidden()
  await page.getByRole('button', { name: 'Route to Bechtel entrance' }).click()
  await expect(page.locator('#routePreview h3')).toHaveText('Bechtel')
  await expect(page.locator('#routePreview p')).toContainText(/(South|West) entrance/)
  await expect(page.locator('#startTrip')).toHaveText('Start walk')
  await expect(page.locator('#routeReadout')).toBeHidden()
  await expect(page.locator('#jumpTerrace')).toBeHidden()
  await expect(page).toHaveURL(/#red-door$/)
  await page.click('#changeGoal')
  await choose(page, 'Walk', 'Braun Gym')
  await expect(page.locator('#startTrip')).toHaveText('Start walk')
  await expect(page.locator('#finder > small')).toContainText('Simulator routes only')
  await page.locator('#routeModes button', { hasText: 'Bike' }).click()
  await expect(page.locator('#startTrip')).toHaveText('Start ride')
  await page.locator('#routePreview input').uncheck()
  await page.click('#startTrip')
  const hud = page.locator('#routeReadout')
  await expect(hud).toContainText('Braun Gym')
  await expect(hud).toContainText(/\d+ m · /)
  await expect(page.locator('.mode.selected')).toHaveText(/Bike/)
  await expect(page).toHaveURL(/#red-door$/)
  await hud.click()
  await expect(page.locator('#routePreview input')).not.toBeChecked()
  await expect(page.locator('#startTrip')).toHaveText('Continue')
  await page.locator('#routePreview input').check()
  await page.click('#startTrip')
  await page.keyboard.press('1')
  await expect(hud).toContainText(/\d+ m · /)
  await hud.click()
  await expect(page.locator('#stopTrip')).toBeVisible()
  await expect(page.locator('#routePreview input')).toBeChecked()
  await page.click('#stopTrip')
  await page.keyboard.press('Escape')
  await expect(hud).toBeHidden()
  expect(errors).toEqual([])
})

test('on a phone, plan indoors and ride to the other side of campus offline', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await page.goto('./#red-door')
    await page.click('#settings', { timeout: 90000 })
    await expect(page.locator('#install')).toContainText('Ready offline')
    await context.setOffline(true)
    const response = await page.goto('./#inside-051')
    if (!response) await page.reload()
    await expect(page.locator('#roomType')).toContainText('Red Door', { timeout: 90000 })
    await page.tap('#roomMap')
    await choose(page, 'Walk', 'red door')
    await expect(page.locator('#routePreview')).toContainText('Order counter')
    await page.tap('#startTrip')
    await expect(page.locator('#routeReadout')).toContainText('Order counter')
    await page.setViewportSize({ width: 844, height: 390 })
    await page.tap('#exitGym')
    await expect(page.locator('#directions')).toBeHidden()
    await page.tap('#mini')
    await choose(page, 'Bike', 'Bechtel study')
    await page.tap('#routeEntrance')
    await expect(page.locator('#routePreview p')).toContainText(/(South|West) entrance/)
    await expect(page.locator('#startTrip')).toHaveText('Start ride')
    await page.tap('#changeGoal')
    await choose(page, 'Bike', 'Beckman Institute')
    await expect(page.locator('#startTrip')).toHaveText('Start ride')
    await page.tap('#startTrip')
    await expect(page.locator('#routeReadout')).toContainText('Beckman Institute')
    await page.setViewportSize({ width: 320, height: 568 })
    const eta = page.locator('#routeReadout em')
    await expect(eta).toContainText(/\d+ m · /)
    await expect.poll(() => eta.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    const map = await page.locator('#mini').boundingBox()
    const bar = await page.locator('#directions').boundingBox()
    expect(bar.x + bar.width).toBeLessThan(map.x)
    await page.tap('#routeReadout')
    await page.setViewportSize({ width: 844, height: 390 })
    await page.tap('#changeGoal')
    await choose(page, 'Walk', 'Bechtel study')
    await expect(page.locator('#stopTrip')).toBeVisible()
    await page.tap('#jumpTerrace')
    await expect(page.locator('#routePreview')).toBeHidden()
    await expect(page.locator('#card')).toContainText('Return to south entrance')
    await expect(page.locator('#directions')).toBeHidden()
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})

test('keep the destination and End route available while a bike-to-walk path is recalculated', async ({
  page,
}) => {
  await page.addInitScript(() => {
    // Delay just the route search, without delaying the terrain worker.
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (data, ...args) {
      if (window.holdRoute && data?.id && Array.isArray(data.args)) {
        window.holdRoute = false
        window.sendRoute = () =>
          new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('No reply to delayed route')), 5000)
            const done = (event) => {
              if (event.data?.id !== data.id) return
              clearTimeout(timeout)
              this.removeEventListener('message', done)
              requestAnimationFrame(() => resolve())
            }
            this.addEventListener('message', done)
            post.call(this, data, ...args)
          })
        return
      }
      return post.call(this, data, ...args)
    }
  })
  await page.goto('./#red-door')
  await page.locator('#mini').click({ timeout: 90000 })
  await choose(page, 'Bike', 'Braun Gym')
  await page.locator('#startTrip').click()
  const readout = page.locator('#routeReadout')
  for (const [key, action] of [
    ['1', 'press'],
    ['3', 'edge'],
    ['1', 'continue'],
    ['3', 'takeoff'],
    ['3', 'change'],
    ['1', 'cancel'],
  ]) {
    await page.evaluate(() => {
      window.holdRoute = true
      window.sendRoute = null
    })
    await page.keyboard.press(key)
    await expect(readout).toContainText('Finding a new path')
    await page.waitForFunction(() => !!window.sendRoute, null, { timeout: 3500 })
    if (action === 'takeoff') {
      await page.keyboard.press('2')
      await expect(readout).toContainText(/m direct/)
      await page.evaluate(() => window.sendRoute())
      await expect(readout).toContainText(/Braun Gym.*m direct/)
      continue
    }
    const pressing = action === 'press' || action === 'edge'
    if (pressing) {
      // Finish the route between press and release. WebKit can drop the
      // click if the title changes or a shorter ETA shifts the button.
      const box = await readout.boundingBox()
      const x = action === 'edge' ? 3 : box.width / 2
      await page.mouse.move(box.x + x, box.y + box.height / 2)
      await page.mouse.down()
      try {
        await page.evaluate(() => window.sendRoute())
        await expect(readout).toContainText(/\d+ m · /)
      } finally {
        await page.mouse.up()
      }
    } else await readout.click()
    await expect(page.locator('#stopTrip')).toBeVisible({ timeout: 2000 })
    await expect(page.locator('#routePreview')).toContainText('Braun Gym')
    if (action === 'continue' || pressing) {
      if (action === 'continue') await page.evaluate(() => window.sendRoute())
      await expect(page.locator('#startTrip')).toHaveText('Continue')
      await page.locator('#startTrip').click()
      await expect(readout).toContainText('Braun Gym')
    } else if (action === 'change') {
      await page.locator('#changeGoal').click()
      await choose(page, 'Walk', 'Beckman Institute')
      await expect(page.locator('#startTrip')).toHaveText('Start walk')
      await page.evaluate(() => window.sendRoute())
      await expect(page.locator('#routePreview')).toContainText('Beckman Institute')
      await page.keyboard.press('Escape')
      await expect(readout).toContainText('Braun Gym')
    } else {
      await page.locator('#stopTrip').click()
      await page.evaluate(() => window.sendRoute())
      await page.keyboard.press('Escape')
      await expect(readout).toBeHidden()
    }
  }
})

test('flight keeps the destination, compass and ground line preference through mode changes', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('./#red-door')
  await page.locator('#mini').click({ timeout: 90000 })
  await choose(page, 'Walk', 'Braun Gym')
  await page.locator('#routePreview input').uncheck()
  await page.click('#startTrip')
  const readout = page.locator('#routeReadout')
  const bearing = page.locator('#flightBearing')
  await expect(readout).toContainText('Braun Gym')
  await page.keyboard.press('2')
  await expect(readout).toContainText(/Braun Gym.*m direct/)
  await expect(bearing).toBeVisible()
  const direction = await readout.locator('i').evaluate((node) => node.style.transform)
  await page.keyboard.down('ArrowRight')
  try {
    await expect
      .poll(() => readout.locator('i').evaluate((node) => node.style.transform))
      .not.toBe(direction)
  } finally {
    await page.keyboard.up('ArrowRight')
  }
  const before = await readout.locator('em').innerText()
  await page.keyboard.down('w')
  try {
    await expect(readout.locator('em')).not.toHaveText(before, { timeout: 3000 })
  } finally {
    await page.keyboard.up('w')
  }
  await readout.click()
  await expect(page.locator('#routeModes button', { hasText: 'Fly' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.locator('#startTrip')).toHaveText('Continue')
  await page.click('#changeGoal')
  await choose(page, 'Fly', 'Beckman Institute')
  await expect(page.locator('#startTrip')).toHaveText('Start flight')
  await page.click('#startTrip')
  await expect(readout).toContainText(/Beckman Institute.*m direct/)
  await page.keyboard.press('1')
  await expect(readout).toContainText(/Beckman Institute.*m · /)
  await expect(bearing).toBeHidden()
  await readout.click()
  await expect(page.locator('#routePreview input')).not.toBeChecked()
  await page.click('#stopTrip')
  await page.keyboard.press('Escape')
  await expect(readout).toBeHidden()
  expect(errors).toEqual([])
})

test('flight labels leave the map and compass clear on a short phone', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 568, height: 320 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    await page.goto('./#red-door')
    await expect(page.locator('#card article')).toBeVisible({ timeout: 90000 })
    await page.locator('#mini').click()
    await choose(page, 'Fly', 'Beckman Institute')
    await page.click('#startTrip')
    await expect(page.locator('#flightBearing')).toBeVisible()
    await expect(page.locator('#card article')).toHaveCount(0)
    // At 320 px all nearby labels may be inside reserved areas. Give
    // them some more sky and check that usable space still gets labels.
    for (const height of [320, 350]) {
      if (height > 320) {
        await page.setViewportSize({ width: 568, height })
        await expect(page.locator('#labels button:visible').first()).toBeVisible()
      }
      const clashes = await page.evaluate(() => {
        const bounds = ['#mini', '#compass'].map((id) =>
          document.querySelector(id).getBoundingClientRect(),
        )
        return [...document.querySelectorAll('#labels button:not([hidden])')]
          .filter((label) => {
            const a = label.getBoundingClientRect()
            return bounds.some(
              (b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom,
            )
          })
          .map((label) => label.textContent)
      })
      expect(clashes).toEqual([])
    }
  } finally {
    await page.close()
  }
})

test('walking up to a door ends the route without a click', async ({ page }) => {
  // Along the front of the gym, clear of its planter, facing the doors' landing.
  await page.goto('./#at=-185.05,400.14,2.581,0,0,0,first')
  await page.locator('#mini').click({ timeout: 90000 })
  await choose(page, 'Walk', 'Braun Gym')
  await page.click('#startTrip')
  const readout = page.locator('#routeReadout')
  const status = page.locator('#routeReadout em')
  await expect(status).toContainText(/\d+ m · /)
  await page.keyboard.down('w')
  // The distance gives way to the door's name, a few steps short of it.
  await expect(status).not.toContainText(/\d+ m · /, { timeout: 20000 })
  await page.keyboard.up('w')
  await expect(readout).toBeHidden({ timeout: 10000 })
  // Ended by arriving, still outside.
  await expect(page.locator('#exitGym')).toBeHidden()
})

test('walking to a named viewpoint keeps its own card at the end of the route', async ({ page }) => {
  await page.goto('./#at=-147,-251.35,3.14,0,0,0,first')
  await page.locator('#mini').click({ timeout: 90000 })
  await choose(page, 'Walk', 'Chen Neuroscience')
  await expect(page.locator('#startTrip')).toHaveText('Start walk')
  await page.click('#startTrip')
  await expect(page.locator('#routeReadout')).toContainText('Building approach')
  await expect(page.locator('#card h3')).toHaveText('Chen Neuroscience')
  await expect(page.locator('#interact')).toHaveText(/Enter .*Chen Neuroscience/)
  await page.locator('#card .enterRoom').click()
  await expect(page.locator('#exitGym')).toBeVisible()
  await page.locator('#exitGym').click()
  await expect(page.locator('#card h3')).toHaveText('Chen Neuroscience')
})

test('Kellogg walking directions select the laboratory card across the corner from Linde', async ({
  page,
}) => {
  await page.goto('./#at=29.75,138.75,-1.5708,0,0,0,first')
  const card = page.locator('#card article')
  const enter = card.getByRole('button', { name: 'Enter building', exact: true })
  await expect(card.locator('h3')).toHaveText('Linde Hall', { timeout: 90000 })
  await expect(enter).toBeVisible()
  await page.locator('#mini').click({ timeout: 90000 })
  await choose(page, 'Walk', 'Kellogg Radiation')
  await expect(page.locator('#startTrip')).toHaveText('Start walk')
  await page.click('#startTrip')
  await expect(page.locator('#routeReadout')).toContainText('East entrance')
  await expect(card.locator('h3')).toContainText('Kellogg')
  await expect(enter).toBeHidden()
  await expect(page.locator('#interact')).toBeHidden()
  // Already at the door, so the route ends by itself and the card stays with it.
  await expect(page.locator('#routeReadout')).toBeHidden()
  await expect(card.locator('h3')).toContainText('Kellogg')
  await expect(enter).toBeHidden()
  await expect(page.locator('#interact')).toBeHidden()
})

test('walking to the Hall traditions shows each story without starting a show', async ({ page }) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('./#at=-9,102,0,0,0,0,first')
  const title = page.locator('#card h3')
  await expect(title).toHaveText(/Turtle Pond/, { timeout: 90000 })
  for (const [query, slug] of [
    ['Lloyd Light Tree', 'light-tree'],
    ['Dabney Pumpkin Drop', 'pumpkin-drop'],
  ]) {
    await page.locator('#mini').click()
    await choose(page, 'Walk', query)
    await expect(page.locator('#startTrip')).toHaveText('Start walk')
    await page.click('#startTrip')
    await expect(page.locator('#routeReadout')).toBeVisible()
    await expect(title).toContainText(query)
    await expect(page.locator('#card .tradition, #drop-again, #switch-lights')).toHaveCount(0)
    await expect(page.locator(`#card a.visit[href="#${slug}"]`)).toBeVisible()
    await expect(page.locator('#routeReadout')).toBeHidden({ timeout: 15000 })
    await expect(title).toContainText(query)
    await expect(page).toHaveURL(/#at=-9,102,/)
  }
  await page.locator('#card a.visit[href="#pumpkin-drop"]').click()
  await expect(page.locator('#drop-again')).toBeVisible()
  await expect(page).toHaveURL(/#pumpkin-drop$/)
  expect(errors).toEqual([])
})

test('Broad Receiving and its action agree on the first arrival frame', async ({ page }) => {
  await page.goto('./#at=-148.42,-229.51,0,0,0,0,first')
  await expect(page.locator('#interact')).toHaveText('Enter Broad Café', { timeout: 90000 })
  await page.locator('#mini').click()
  await choose(page, 'Walk', 'Broad Receiving')
  await expect(page.locator('#startTrip')).toHaveText('Start walk')
  await page.evaluate(() => {
    const status = document.querySelector('#routeReadout em')
    const observer = new MutationObserver(() => {
      if (status.textContent !== 'Building approach') return
      const action = document.querySelector('#interact')
      window.firstArrival = {
        title: document.querySelector('#card h3')?.textContent,
        prompt: action.hidden ? '' : action.textContent,
      }
      observer.disconnect()
    })
    observer.observe(status, { childList: true, characterData: true, subtree: true })
  })
  await page.click('#startTrip')
  await expect(page.locator('#routeReadout')).toContainText('Building approach')
  expect(await page.evaluate(() => window.firstArrival)).toEqual({
    title: 'Broad Receiving', prompt: '',
  })
  await expect(page.locator('#card .enterRoom')).toBeHidden()
})

test('a self-guided arrival ends the active light tree and restores local time', async ({ page }) => {
  await page.addInitScript(() => {
    // Override the suite's fixed 2:30 PM start with simulated live time.
    localStorage.removeItem('caltech.start')
    Date.now = () => Date.parse('2026-12-18T13:30:00-08:00')
  })
  await page.goto('./#light-tree')
  await expect(page.locator('#switch-lights')).toBeVisible({ timeout: 90000 })
  await expect(page.locator('#time')).toHaveText(/9:30 PM/)
  await page.locator('#mini').click()
  await choose(page, 'Walk', 'Dabney Pumpkin Drop')
  await expect(page.locator('#startTrip')).toHaveText('Start walk')
  await page.click('#startTrip')
  await expect(page.locator('#card h3')).toContainText('Dabney Pumpkin Drop')
  await expect(page.locator('#drop-again, #switch-lights')).toHaveCount(0)
  await expect(page.locator('#time')).toHaveText(/1:30 PM/)
})

test('a cyclist below the Linde guard is still routed around to the landing', async ({ page }) => {
  await page.goto('./#at=-155.75,124.1,1.5708,-0.05,0,0,first')
  await page.locator('#mini').click({ timeout: 90000 })
  await choose(page, 'Bike', 'Linde Laboratory')
  await expect(page.locator('#routePreview')).toContainText('North entrance')
  await page.click('#startTrip')
  await expect(page.locator('.mode.selected')).toHaveText(/Bike/)
  const summary = page.locator('#routeReadout em')
  await expect(summary).toHaveText(/\d+ m · /)
  expect(parseInt(await summary.textContent(), 10)).toBeGreaterThan(6)
  await expect(page.locator('#walkLast')).toBeHidden()
})

test('Gates–Thomas from Turtle Pond uses the southwest stairs and opens the lounge on the landing', async ({ page }) => {
  // The camera shared in #58 faces the stair across the pond-side walk.
  await page.goto('./#at=26.7,79.2,0.91,-0.22,1.8,0')
  await page.locator('#mini').click({ timeout: 90000 })
  await choose(page, 'Walk', 'Gates Thomas')
  await expect(page.locator('#routePreview p')).toContainText('Southwest entrance')
  await page.click('#startTrip')
  await expect(page.locator('#routeReadout')).toContainText('Gates')

  const enter = page.locator('#interact')
  await page.goto('./#at=34.5,69.7,1.57,0,0,0,first')
  await expect(enter).toBeHidden()
  await page.goto('./#at=35.52,69.7,1.57,0,0,0,first')
  await expect(enter).toContainText('Enter Gates')
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toContainText('Gates–Thomas lounge')
  await page.keyboard.press('Escape')
  await expect(enter).toContainText('Enter Gates')
})
