import { test, expect } from '@playwright/test'
import { joystick } from './touchInput'

// Software WebGL can spend several seconds on a single scene change.
// Let movement depend on rendered frames, keeping the café's real order clock.
async function fixedFrames(page, ms = 50) {
  await page.addInitScript(step => {
    const raf = window.requestAnimationFrame.bind(window)
    window.simulatedMs = step
    let time, previous
    window.requestAnimationFrame = fn => raf(now => {
      if (now !== previous) {
        time = time === undefined ? now : time + window.simulatedMs
        previous = now
      }
      fn(time)
    })
  }, ms)
  return (code, frames, until) => page.evaluate(async ([code, frames, until]) => {
    await new Promise(requestAnimationFrame)
    window.dispatchEvent(new KeyboardEvent('keydown', { code }))
    try {
      // Stop on the same frame as the prompt, before a slow test runner
      // can walk past it. Callers still assert the final visible state.
      while (frames--) {
        await new Promise(requestAnimationFrame)
        if (until) {
          const el = document.querySelector(until.selector)
          if (el && el.getClientRects().length && (until.quality ? el.dataset.quality === until.quality : el.textContent.startsWith(until.prompt))) break
        }
      }
    } finally {
      window.dispatchEvent(new KeyboardEvent('keyup', { code }))
    }
  }, [code, frames, until])
}

// Use the saved Low preset from the first draw on navigation tests.
async function useLowGraphics(page) {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
}

const expectScene = expect.configure({ timeout: 90000 })

function monitor(page) {
  const errors = []
  const local = new URL(test.info().project.use.baseURL).origin + '/'
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', (r) => {
    if (
      !r.url().startsWith(local) &&
      !r.url().startsWith('data:')
    )
      errors.push('External request ' + r.url())
  })
  return errors
}

test('replay, stop and adjust a CI.PAS recording', async ({ page }, info) => {
  const errors = monitor(page)
  // The 40-second recording should not expire during Playwright's click checks.
  await fixedFrames(page)
  await useLowGraphics(page)
  await page.goto('/#bridge')
  const activity = page.locator('#activity')
  async function play() {
    await page.locator('#quakes').click()
    await page.locator('.event').first().click()
    await expect(activity).toContainText('CI.PAS')
  }

  // Stop the first recording, then adjust a fresh replay.
  await play()
  await page.getByRole('button', { name: 'Stop replay' }).click({ timeout: 90000 })
  await expect(activity).toBeEmpty()
  await play()
  const gain = activity.locator('output')
  const original = await gain.innerText()
  await page.locator('#amp').press('ArrowRight')
  await expect(gain).not.toHaveText(original)
  await page.screenshot({ path: info.outputPath('quake.png') })
  expect(errors).toEqual([])
})

function simulator(page, info) {
  const errors = monitor(page)
  const at = (s) => page.locator(s),
    click = (s) => at(s).click(),
    key = (k) => page.keyboard.press(k)
  async function shot(name) {
    await page.waitForTimeout(350)
    await page.screenshot({ path: info.outputPath(name + '.png') })
    console.log(name, errors)
  }
  async function start() {
    await page.goto('/')
    // Include the cold WebGL scene build on CPU-only runners.
    await expect(at('#modes .selected')).toContainText('Fly', { timeout: 90000 })
  }
  async function lowQuality() {
    await click('#settings')
    await at('#quality').selectOption('low')
    await expect(at('#quality')).toHaveValue('low')
    await key('Escape')
  }
  return { errors, at, click, key, shot, start, lowQuality }
}

test('explore campus and enter Braun Gym', async ({ page }, info) => {
  const { errors, at, click, key, shot, start } = simulator(page, info)
  await useLowGraphics(page)
  await start()
  await shot('campus')
  await key('1')
  await expectScene(at('#card')).toContainText('Turtle Pond')
  await shot('pond')
  await key('3')
  await expect(at('#modes .selected')).toContainText('Bike')
  await page.keyboard.down('w')
  await page.waitForTimeout(550)
  await page.keyboard.up('w')
  await shot('bike')
  await key('2')
  await key('h')
  await expect(at('dialog')).toContainText('Controls')
  await key('Escape')
  await key('m')
  await shot('map')
  await at('#stops button').nth(3).click()
  await expect(at('#card')).toContainText('Ginsburg')
  await shot('ginsburg')
  await key('m')
  await at('#stops button').nth(5).click()
  await expect(at('#card')).toContainText('AWS Center')
  await shot('aws')
  for (const [query, label, name] of [
    ['cms', 'Annenberg Center', 'annenberg'],
    ['chen neuroscience', 'Chen Neuroscience', 'chen'],
    ['resnick sustainability', 'Resnick Sustainability', 'resnick'],
    ['cahill', 'Cahill Center', 'cahill'],
    ['pool bridge', 'Reflecting Pool Bridge', 'bridge'],
    ['css', 'Center for Student Services', 'css'],
    ['athenaeum tennis', 'Athenaeum Tennis Courts', 'tennis'],
    ['athletics tennis', 'Athletics Tennis Courts', 'athletics-tennis'],
    ['student activities center', 'Student Activities Center', 'sac'],
    ['red door', 'Red Door', 'red-door'],
    ['broad cafe', 'Café at Broad', 'broad'],
    ['brown cafe', 'Browne Dining', 'browne'],
    ['beckman auditorium', 'Beckman Auditorium', 'beckman'],
  ]) {
    await key('m')
    await at('#search').fill(query)
    await at('#stops button').first().click()
    await expect(at('#card')).toContainText(label)
    await shot(name)
  }
  await page.goto('/#athenaeum')
  await expect(at('#card')).toContainText('The Athenaeum')
  await shot('athenaeum')
  await click('#card a[href="#east-campus"]')
  await expect(at('#modes .selected')).toContainText('Fly')
  await expect(
    page.getByRole('button', { name: /Athenaeum Tennis Courts/ }),
  ).toBeVisible()
  await shot('east-campus')
  await key('m')
  await at('#search').fill('quantum hoops')
  await at('#stops button').first().click()
  await expect(at('#interact')).toHaveText('Enter Braun Gym')
  await shot('braun')
  await page.keyboard.down('w')
  await expect(at('#exitGym')).toBeVisible({ timeout: 60000 })
  await expect(at('#interact')).toHaveText('Play Quantum Hoops', {
    timeout: 30000,
  })
  await page.keyboard.up('w')
  await shot('court')
  await key('e')
  await expect(at('dialog')).toContainText('Quantum Hoops')
  await click('#start')
  await key('Space')
  await click('#end')
  await expect(at('#exitGym')).toBeVisible()
  await click('#exitGym')
  await expect(at('#interact')).toHaveText('Enter Braun Gym')
  await click('#settings')
  await click('#home')
  await click('#music')
  await expect(at('#music')).toHaveAttribute('aria-pressed', 'true')
  await click('#music')
  await click('#time')
  await page.getByText('Night', { exact: true }).click()
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(420)
  await page.keyboard.up('ArrowUp')
  await shot('night')
  await click('#time')
  await page.getByText('Afternoon', { exact: true }).click()
  await click('#settings')
  await click('#home')
  expect(errors).toEqual([])
})

// Give the animated challenges their own budget, independent of the map tour.
test('play every challenge', async ({ page }, info) => {
  const { errors, at, click, key, shot, start, lowQuality } = simulator(page, info)
  await start()
  await lowQuality()
  const game = async (i) => {
    await click('#games')
    await at('.game').nth(i).click()
  }
  await game(0)
  await click('#start')
  await page.keyboard.down('w')
  await page.waitForTimeout(800)
  await page.keyboard.up('w')
  await shot('fleming')
  await click('#end')
  await game(1)
  for (const [i, list] of [
    [0, [32, 4, 2]],
    [1, [32, 8, 4, 2, 1]],
  ])
    for (const n of list)
      await click('[data-row="' + i + '"][data-n="' + n + '"]')
  await expect(at('#win')).toBeVisible()
  await shot('rosebowl')
  await key('Escape')
  await game(2)
  await shot('stack')
  for (const s of ['11100', '10011', '33023']) {
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < Number(s[i]); j++)
        await at('.bank button').nth(i).click()
    await expect(at('#next')).toContainText(/unlocked/i)
    await click('#next')
  }
  await key('Escape')
  await game(3)
  await at('dialog select').nth(1).selectOption({ index: 1 })
  await click('#start')
  await expect(at('#telemetry')).toContainText('Altitude')
  await shot('rocket')
  await expect(at('dialog')).toContainText('Target reached', {
    timeout: 120000,
  })
  await key('Escape')
  await game(4)
  await click('#start')
  await shot('gym')
  for (let i = 0; i < 5; i++) {
    await click('#throw')
    if (i < 4) await expect(at('#throw')).toBeEnabled()
  }
  await expect(at('dialog')).toContainText('of 5 baskets')
  await key('Escape')
  expect(errors).toEqual([])
})

test('search housing, traditions and building links', async ({ page }, info) => {
  const { errors, at, click, key, shot, start, lowQuality } = simulator(page, info)
  await start()
  await lowQuality()
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('phone')
  await key('m')
  await shot('mobile-map')
  await at('#search').fill('Red Door')
  await at('#stops button').first().click()
  await expect(at('#card')).toContainText('Red Door')
  await page.goto('/#housing')
  await expect(at('#pins .house-pin')).toHaveCount(14)
  await at('#search').fill('undergraduate house')
  await expect(at('#stops button')).toHaveCount(8)
  await at('#search').fill('catalina')
  await expect(at('#stops button')).toHaveCount(21)
  for (const [address, number] of [['434','100'],['1024','119']]){
    await at('#search').fill(address)
    await expect(at('#stops button')).toHaveCount(1)
    await expect(at('#stops')).toContainText('Catalina '+number)
  }
  await at('#search').fill('120')
  await expect(at('#stops')).toContainText('Catalina 120')
  await page.setViewportSize({ width: 1280, height: 760 })
  await at('#search').fill('')
  await shot('housing')
  await page.getByRole('button', { name: 'Traditions', exact: true }).click()
  await at('#stops button').first().click()
  await expect(at('#card')).toContainText('Lloyd Light Tree')
  await shot('light-tree')
  await click('#card a[href="#pumpkin-drop"]')
  await click('#drop-again')
  await expect(at('#card')).toContainText('Dabney Pumpkin Drop')
  await page.goto('/#bike')
  await expect(at('#modes .selected')).toContainText('Bike')
  await shot('beaver-bike')
  await page.goto('/#bechtel')
  await click('#card a[href="#bechtel-study"]')
  await expect(at('#card')).toContainText('Bechtel study terrace')
  await shot('bechtel-study')
  await key('p')
  await expect(at('#hud')).toBeHidden()
  await page.mouse.wheel(0, -175)
  await shot('study-photo')
  await key('Escape')
  await expect(at('#hud')).toBeVisible()
  await page.goto('/#jorgensen')
  await expect(at('#card')).toContainText('Building 80')
  await click('#card a[href="#resnick"]')
  await expect(at('#card')).toContainText('Building 19')
  await page.goto('/#building-43')
  await expect(at('#card')).toContainText('Sherman Fairchild')
  await key('m')
  await at('#search').fill('77')
  await expect(at('#stops button')).toHaveCount(2)
  await at('#search').fill('19')
  await expect(at('#stops button')).toHaveCount(1)
  await expect(at('#stops')).toContainText('Resnick Sustainability Center')
  expect(errors).toEqual([])
})

test.describe('campus interaction regressions', () => {
  test('find service routes, distinguish shared building numbers and explore the sky', async ({page},info) => {
    const { errors, at, click, key, start } = simulator(page,info)
    await start()
    await key('m')
    for (const [query,match] of [['substation','Substn'],['Steel Lab','Steele']]) {
      await at('#search').fill(query)
      await expect(at('#stops')).toContainText(match)
    }
    await at('#search').fill('San Pasqual')
    await click('#stops button')
    await expect(page).toHaveURL(/#holliston-signs$/)
    await key('m')
    await at('#search').fill('service alley')
    await click('#stops button')
    await expect(page).toHaveURL(/#steele-alley$/)
    await expect(at('#modes .selected')).toContainText('Walk')
    await key('i')
    await at('#withPhotos').uncheck()
    for (const [query,count] of [['139',1],['120',1],['135',1],['077',2],['127',2],
      ['Earl M. Jorgensen Laboratory',1],['substation #2',1]]) {
      await at('#roomSearch').fill(query)
      await expect(at('#roomResults button')).toHaveCount(count)
    }
    await key('Escape')
    await page.goto('/#light-tree')
    await expect(at('#card')).toContainText('Lloyd Light Tree')
    await page.goto('/#stargazing')
    await expect(at('#modes .selected')).toContainText('Fly')
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await expect(at('#time')).toContainText('9:30')
    await click('#time')
    await expect(at('#skyOptions input[name="lines"]')).toBeChecked()
    await at('#skyInstant').fill('2026-01-12T22:20')
    await click('#skyDate button')
    await expect(at('#time')).toContainText('10:20')
    await click('#time')
    await click('#sync-time')
    await click('#time')
    await expect(at('#sync-time')).toHaveAttribute('aria-pressed','true')
    expect(errors).toEqual([])
  })

  test('switch modes while sprinting and revisit the same terrace flyover', async ({ page }, info) => {
    const { errors, at, click, key } = simulator(page, info)
    await useLowGraphics(page)
    await page.goto('/#browne-plaza')
    await expectScene(at('#modes .selected')).toContainText('Fly')
    await key('1')
    await expect(at('#modes .selected')).toContainText('Walk')
    await key('Shift+Digit2')
    await expect(at('#modes .selected')).toContainText('Fly')

    await key('m')
    await at('#search').fill('Red Door')
    await at('#stops button').first().click()
    await expectScene(at('#card h3')).toContainText('Red Door')
    await expect(at('#modes .selected')).toContainText('Walk')
    await expect(page).toHaveURL(/#browne-plaza$/)
    await click('#card a[href="#browne-plaza"]')
    await expect(at('#modes .selected')).toContainText('Fly')
    await expect(at('#card article')).toBeHidden()
    expect(errors).toEqual([])
  })

  test('sit, stand, search for Red Door and exit onto its terrace', async ({ page }, info) => {
    const { errors, at, click, key, lowQuality } = simulator(page, info)
    await page.goto('/#olive-bench')
    await expect(at('#interact')).toHaveText('Sit on bench', { timeout: 90000 })
    await lowQuality()
    await key('e')
    await expect(at('#interact')).toHaveText('Stand up')
    await key('e')
    await expect(at('#interact')).toHaveText('Sit on bench')
    await page.goto('/#page-bench')
    await expect(at('#interact')).toHaveText('Sit on bench')
    await expect(at('#card article')).toBeVisible()
    await key('e')
    await expect(at('#interact')).toHaveText('Stand up')
    await expect(at('#card article')).toBeHidden()
    await key('e')
    await click('#card button[aria-label="Dismiss"]')
    await key('e')
    await expect(at('#interact')).toHaveText('Stand up')
    await key('e')
    await expect(at('#interact')).toHaveText('Sit on bench')
    await expect(at('#card article')).toHaveCount(0)
    await page.goto('/#institute-pool')
    await expect(at('#interact')).toBeHidden()
    await page.goto('/#gene-pool-bench')
    await expect(at('#interact')).toBeVisible()
    await expect(at('#interact')).toHaveText('Sit on bench')
    await key('e')
    await expect(at('#interact')).toHaveText('Stand up')
    await key('e')
    await expect(at('#interact')).toHaveText('Sit on bench')

    await key('i')
    for (const query of ['red door', 'cafe', 'café', '051']) {
      await at('#roomSearch').fill(query)
      await expect(at('#roomResults')).toContainText('Red Door')
    }
    await key('Escape')
    await page.goto('/#inside-051')
    await expect(at('#roomType')).toContainText('Red Door')
    await click('#exitGym')
    await expect(at('#interact')).toContainText('Enter Red Door')
    await page.keyboard.down('s')
    await page.waitForTimeout(1100)
    await page.keyboard.up('s')
    await expect(at('#interact')).toContainText('Enter Red Door')
    await key('e')
    await expect(at('#exitGym')).toBeVisible()
    await key('Escape')
    await expect(at('#interact')).toContainText('Enter Red Door')
    expect(errors).toEqual([])
  })

  test.describe('small touchscreens', () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 568 } })
    test('sit at Page without covering the view or touch controls', async ({ page }) => {
      await page.goto('/#page-bench')
      const button = page.locator('#interact')
      await expect(button).toHaveText('Sit on bench', { timeout: 90000 })
      for (const [width, height] of [
        [320, 568],
        [390, 844],
        [568, 320],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height })
        await button.tap()
        await expect(button).toHaveText('Stand up')
        await expect(page.locator('#card article')).toBeHidden()
        const rect = await button.boundingBox()
        if (width > height) expect(rect.x).toBeGreaterThan(width * 0.64)
        expect(rect.y).toBeGreaterThan(height * 0.6)
        expect(rect.height).toBeGreaterThanOrEqual(44)
        for (const selector of ['#stick', '#modes', '#actions', '#talk', '#mini']) {
          const b = await page.locator(selector).boundingBox()
          if (b)
            expect(
              rect.y + rect.height <= b.y ||
                rect.y >= b.y + b.height ||
                rect.x + rect.width <= b.x ||
                rect.x >= b.x + b.width,
              selector,
            ).toBe(true)
        }
        await button.tap()
        await expect(button).toHaveText('Sit on bench')
      }
    })

    test('long place names and simultaneous prompts clear other touch targets', async ({page}) => {
      for (const [width,height,hash] of [
        [320,568,'building-043'], [320,568,'building-072'],
        [568,320,'olive-bench'], [668,375,'olive-bench'],
      ]) {
        await page.setViewportSize({width,height})
        await page.goto('/#'+hash)
        await expect(page.locator('#interact')).toBeVisible({timeout:90000})
        if (hash === 'building-043') await expect(page.locator('#interact')).toContainText('Fairchild')
        if (hash === 'building-072') await expect(page.locator('#interact')).toContainText('Noyes')
        const prompt = await page.locator('#interact').boundingBox()
        for (const selector of ['#stick','#actions','#talk']) {
          const b = await page.locator(selector).boundingBox()
          if (b) expect(prompt.y+prompt.height<=b.y || prompt.y>=b.y+b.height ||
            prompt.x+prompt.width<=b.x || prompt.x>=b.x+b.width).toBe(true)
        }
      }
    })
    test('joystick clears action prompts and photo view hides both lift buttons', async ({ page }, info) => {
      const { errors, at, lowQuality } = simulator(page, info)
      await page.goto('/#braun')
      await expect(at('#interact')).toHaveText('Enter Braun Gym', { timeout: 90000 })
      await lowQuality()
      for (const selector of ['#interact', '#talk']) {
        if (selector === '#talk') await page.goto('/#mall')
        await expect(at(selector)).toBeVisible()
        const stick = await at('#stick').boundingBox()
        const prompt = await at(selector).boundingBox()
        expect(prompt.y + prompt.height).toBeLessThanOrEqual(stick.y)
        // A tap in the upper-right quadrant used to trigger the prompt.
        await page.touchscreen.tap(stick.x + 76, stick.y + 22)
        await expect(at('dialog')).toBeHidden()
        await expect(at('#exitGym')).toBeHidden()
      }
      await page.tap('[data-mode="1"]')
      await expect(at('#lift button:visible')).toHaveCount(2)
      await page.tap('#settings')
      await page.tap('#photo')
      await expect(at('#lift button:visible')).toHaveCount(0)
      await page.touchscreen.tap(160, 280)
      await expect(at('#lift button:visible')).toHaveCount(2)
      expect(errors).toEqual([])
    })
  })
})

test.describe('touchscreen riding', () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  test('sprint tolerates steering and clears when a two-finger gesture is cancelled', async ({ page }) => {
    await page.goto('/')
    await page.tap('[data-mode="0"]', { timeout: 90000 })
    const stick = page.locator('#stick')
    const input = await joystick(page)
    await input.start()
    await input.move(0, -35)
    await expect(stick).not.toHaveClass(/sprinting/)
    await input.move(0, -64)
    await expect(stick).toHaveClass(/sprinting/)
    await input.lookWhileSteering(24, -48)
    await expect.poll(() => stick.evaluate(node =>
      new DOMMatrixReadOnly(getComputedStyle(node.firstElementChild).transform).m41
    )).toBeGreaterThan(6)
    await expect(stick).toHaveClass(/sprinting/)
    await input.cancel()
    await expect(stick).not.toHaveClass(/sprinting/)
    expect(await page.evaluate(() => visualViewport.scale)).toBe(1)
    await input.start()
    await input.move(0, -64)
    await expect(stick).toHaveClass(/sprinting/)
    await page.setViewportSize({ width: 390, height: 672 })
    await expect(stick).not.toHaveClass(/sprinting/)
    await input.cancel()
    await input.close()
  })
  test('the map, tour and joystick stay usable on rotation', async ({
    page,
  }, info) => {
    await page.goto('/#bike')
    await expect(page.locator('#card h3')).toContainText(
      'Reflecting Pool Bridge',
      { timeout: 90000 },
    )
    for (const [width, height] of [
      [390, 844],
      [844, 390],
      [568, 320],
    ]) {
      await page.setViewportSize({ width, height })
      const boxes = await page
        .locator('#mini, #stick, #actions, #modes, #card article')
        .evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect().toJSON()),
        )
      expect(boxes).toHaveLength(5)
      for (const [index, a] of boxes.entries()) {
        expect(a.width).toBeGreaterThan(0)
        for (const b of boxes.slice(index + 1)) {
          expect(
            a.bottom <= b.top ||
              b.bottom <= a.top ||
              a.right <= b.left ||
              b.right <= a.left,
          ).toBe(true)
        }
      }
      await page.screenshot({ path: info.outputPath('bike-' + width + '.png') })
    }
    await page.tap('#mini')
    await expect(page.locator('#directory')).toBeVisible()
  })
})

test('climb from Catalina South, visit the central patio and return to the Del Mar courtyard', async ({
  page,
}, info) => {
  const { at, click, key, errors, shot, lowQuality } = simulator(page, info)
  await page.goto('/#catalina-south')
  await expect(at('#card a[href="#catalina-steps"]')).toBeVisible({ timeout: 90000 })
  await lowQuality()
  await click('#card a[href="#catalina-steps"]')
  await expect(page).toHaveURL(/#catalina-steps$/)
  await page.keyboard.down('w')
  await page.evaluate(async () => {
    const until = performance.now() + 1150
    let frames = 0
    while (frames < 9 || performance.now() < until) {
      await new Promise(requestAnimationFrame)
      frames++
    }
  })
  await page.keyboard.up('w')
  await key('3')
  await expect(at('dialog[open]')).toContainText('Walk back down')
  await expect(at('#modes .selected')).toContainText('Walk')
  await key('Escape')
  await shot('catalina-landing')
  await page.goto('/#bike')
  await expect(at('#modes .selected')).toContainText('Bike')
  await page.goto('/#catalina')
  await click('#card a[href="#catalina-patio"]')
  await expect(at('#interact')).toHaveText('Sit at table')
  await key('e')
  await expect(at('#interact')).toHaveText('Stand up')
  await shot('catalina-table')
  await click('#interact')
  await expect(at('#interact')).toHaveText('Sit at table')
  await page.goto('/#catalina-north')
  await click('#card a[href="#del-mar-court"]')
  await expect(page).toHaveURL(/#del-mar-court$/)
  await key('3')
  await expect(at('#modes .selected')).toContainText('Bike')
  await shot('del-mar-court')
  expect(errors).toEqual([])
})

test('the fixed glass next to the Red Door entrance does not act as a door', async ({page}, info)=>{
  const errors=monitor(page)
  const walk = await fixedFrames(page)
  await useLowGraphics(page)
  await page.goto('/#inside-051')
  const title=page.locator('#roomType')
  await expect(title).toContainText('Red Door',{timeout:90000})
  await walk('KeyD',7)
  await walk('KeyS',5)
  await expect(page.locator('body')).toHaveClass(/room-view/)
  await page.screenshot({path:info.outputPath('sidelight.png')})
  await walk('KeyA',3)
  await expect(page.locator('#interact')).toContainText('Enter Red Door')
  await expect(page.locator('body')).not.toHaveClass(/room-view/)
  await page.keyboard.press('e')
  await expect(page.locator('body')).toHaveClass(/room-view/)
  await expect(title).toContainText('Red Door')
  expect(errors).toEqual([])
})

test('walk the Red Door queue, collect an espresso and walk back out', async ({page}, info)=>{
  const errors=monitor(page)
  const walk = await fixedFrames(page)
  await useLowGraphics(page)
  await page.goto('/#inside-051')
  const button=page.locator('#interact')
  await expect(page.locator('#roomType')).toContainText('Red Door',{timeout:90000})
  await walk('KeyW',58)
  await walk('KeyD',23)
  await expect(button).toHaveText('Order at the register')
  await page.keyboard.press('e')
  await expect(page.locator('#espresso')).toBeVisible()
  await page.screenshot({path:info.outputPath('register.png')})
  await page.locator('#withPastry').click()
  await expect(page.locator('#roomType')).toContainText('Order 1')
  await page.keyboard.press('Escape')
  await expect(button).toContainText('Enter Red Door')
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toContainText('Order 1')
  await page.goto('/#inside-051')
  await page.reload()
  await expect(page.locator('#roomType')).toContainText('Order 1', {timeout:90000})
  await walk('KeyW',22)
  await expect(page.locator('#roomType')).toContainText('Pick up')
  await expect(button).toContainText('Pick up espresso and croissant')
  await button.click()
  await expect(page.locator('#roomType')).toHaveText('Red Door · Café')
  await page.screenshot({path:info.outputPath('coffee-aisle.png')})
  // Retrace the 22 steps to the pickup, then cross the north threshold.
  await walk('KeyS', 25)
  await expectScene(button).toContainText('Enter Red Door')
  await expect(page.locator('#exitGym')).toBeHidden()
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toHaveText('Red Door · Café')
  await walk('KeyW',20)
  await expect(button).not.toHaveText('Order at the register')
  await walk('KeyA', 3)
  await expect(button).toHaveText('Sit down')
  await button.click()
  await expect(button).toHaveText('Stand up')
  await page.screenshot({path:info.outputPath('window-seat.png')})
  await page.keyboard.press('e')
  await expect(button).toHaveText('Sit down')
  await page.keyboard.press('Escape')
  await expect(button).toContainText('Enter Red Door')
  expect(errors).toEqual([])
})

test('enter Red Door through the silver patio doors and step back onto the terrace',async({page},info)=>{
  const errors=monitor(page)
  const walk = await fixedFrames(page)
  await useLowGraphics(page)
  await page.goto('/#red-door-patio')
  const button=page.locator('#interact')
  await expect(button).toBeVisible({timeout:90000})
  await expect(button).toHaveText('Enter Red Door · Patio')
  for (let i=0;i<3;i++){
    if (i === 1) await page.locator('#card .enterRoom').click()
    else await page.keyboard.press('e')
    await expect(page.locator('body')).toHaveClass(/room-view/)
    await expect(page.locator('#roomType')).toHaveText('Red Door · Café')
    if(!i) await page.screenshot({path:info.outputPath('patio-entry.png')})
    // Four 50 ms strides cover 0.61 m, just across the patio threshold.
    await walk('KeyS', 4)
    await expect(page.locator('body')).not.toHaveClass(/room-view/)
    await expectScene(button).toBeVisible()
    await expect(button).toHaveText('Enter Red Door · Patio')
  }
  await page.screenshot({path:info.outputPath('patio-return.png')})
  expect(errors).toEqual([])
})

test('Auto ignores idle frames, adapts to sustained load and preserves a manual lock',async({page},info)=>{
  const errors=monitor(page)
  // Baxter has no live campus view through the windows. Recovery needs
  // hundreds of rendered frames, even with a simulated clock.
  const hold = await fixedFrames(page, 80)
  await page.setViewportSize({ width: 640, height: 380 })
  const canvas=page.locator('#world')
  await page.goto('/#inside-077')
  await expectScene(page.locator('#exitGym')).toContainText('Baxter')
  await expect(canvas).toHaveAttribute('data-quality','high',{timeout:90000})
  await expect(canvas).toHaveAttribute('data-preference','auto')
  await page.evaluate(async()=>{for(let i=0;i<60;i++)await new Promise(requestAnimationFrame)})
  await expect(canvas).toHaveAttribute('data-quality','high')
  // Wait for the first actual downgrade, allowing warmup frames.
  await hold('ArrowRight', 60, { selector: '#world', quality: 'balanced' })
  await expect(canvas).toHaveAttribute('data-quality', 'balanced')
  // Ten simulated seconds cover the cooldown and five fast windows.
  await page.evaluate(() => window.simulatedMs = 16.67)
  await hold('ArrowRight', 720, { selector: '#world', quality: 'high' })
  await expect(canvas).toHaveAttribute('data-quality', 'high')
  await page.locator('#settings').click()
  const menu=page.locator('#quality')
  await expect(menu).toHaveValue('auto')
  await page.screenshot({path:info.outputPath('graphics.png')})
  for(const level of ['low','performance','balanced','high','maximum']){
    await menu.selectOption(level)
    await expect(canvas).toHaveAttribute('data-quality',level)
  }
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(canvas).toHaveAttribute('data-quality','maximum',{timeout:90000})
  await page.evaluate(()=>window.simulatedMs=96)
  await hold('ArrowRight', 80)
  await expect(canvas).toHaveAttribute('data-quality','maximum')
  expect(errors).toEqual([])
})

test('take a numbered Ramo seat and keep Baxter available at the same campus number', async ({
  page,
}, info) => {
  const { errors, at, key, shot } = simulator(page, info)
  const room = at('#roomType'),
    button = at('#interact')
  const walk = await fixedFrames(page)
  await useLowGraphics(page)
  await page.goto('/#inside-ramo')
  await expectScene(room).toHaveText('Ramo Auditorium', { timeout: 90000 })
  await shot('ramo-aisle')
  await walk('KeyW', 180, { selector: '#interact', prompt: 'Sit · ' })
  await expectScene(button).toBeVisible()
  await expect(button).toHaveText(/^Sit · [A-Z]\d+$/)
  await key('e')
  await expect(button).toHaveText('Stand up')
  await shot('ramo-seated')
  await button.click()
  await expect(button).toHaveText(/^Sit · [A-Z]\d+$/)
  await key('Escape')
  await expect(at('body')).not.toHaveClass(/room-view/)
  await expectScene(button).toBeVisible()
  await expectScene(button).toHaveText('Enter Ramo Auditorium')
  await expect(at('#card h3')).toHaveText('Ramo Auditorium')
  await at('#card .enterRoom').click()
  await expectScene(room).toHaveText('Ramo Auditorium')
  await walk('KeyW', 180, { selector: '#interact', prompt: 'Show tonight’s sky' })
  await expectScene(button).toBeVisible()
  await expect(button).toHaveText('Show tonight’s sky')
  await key('e')
  await expect(button).toHaveText('End projection')
  await shot('ramo-sky')
  await button.click()
  await expect(button).toHaveText('Show tonight’s sky')
  await key('Escape')
  await expectScene(button).toBeVisible()
  await expectScene(button).toHaveText('Enter Ramo Auditorium')
  await button.click()
  await expectScene(room).toHaveText('Ramo Auditorium')
  await walk('KeyS', 12)
  await expectScene(at('body')).not.toHaveClass(/room-view/)
  await page.goto('/#inside-077')
  await expect(at('#exitGym')).toContainText('Baxter')
  await expect(room).not.toHaveText('Ramo Auditorium')
  expect(errors).toEqual([])
})

test('walk to a ninth-floor window, sit, and leave by the Caltech Hall elevator', async ({
  page,
}, info) => {
  const { errors, at, key, shot } = simulator(page, info)
  const room = at('#roomType'),
    button = at('#interact')
  const walk = await fixedFrames(page)
  await useLowGraphics(page)
  await page.goto('/#inside-032')
  await expectScene(room).toHaveText('Caltech Hall · 9th floor', { timeout: 90000 })
  await shot('hall-study')
  await walk('KeyW', 180, { selector: '#interact', prompt: 'Sit down' })
  await expectScene(button).toBeVisible()
  await expect(button).toHaveText('Sit down')
  await key('e')
  await expect(button).toHaveText('Stand up')
  await shot('hall-seated')
  await key('e')
  await expect(button).toHaveText('Sit down')
  await key('Escape')
  await expect(at('body')).not.toHaveClass(/room-view/)
  await page.goto('/#red-door-patio')
  await expect(at('#interact')).toBeVisible()
  await page.goto('/#inside-032')
  await expect(at('body')).toHaveClass(/room-view/)
  await walk('KeyD', 4)
  await expect(at('body')).not.toHaveClass(/room-view/)
  await shot('hall-back')
  expect(errors).toEqual([])
})

test('return to the North Houses porch from both the card and keyboard', async ({ page }, info) => {
  const { errors, at, key, shot } = simulator(page, info)
  const door = at('#interact')
  await useLowGraphics(page)
  await page.goto('/#page-landing')
  await expect(at('#card h3')).toHaveText('Page House', { timeout: 90000 })
  // At the foot of the steps: the card can take you in, but E has no door here.
  await expect(door).toBeHidden()
  await key('e')
  await expect(at('body')).not.toHaveClass(/indoors/)
  await at('#card .enterRoom').click()
  await expect(at('#exitGym')).toContainText('Page House')
  await at('#exitGym').click()
  await expect(door).toHaveText('Enter Page House')
  await page.goto('/#lloyd-entry')
  {
    const house = 'Lloyd House'
    const label = 'Enter ' + house
    await expect(door).toHaveText(label)
    await expect(at('#card h3')).toHaveText(house)
    await at('#card .enterRoom').click()
    await expect(at('#exitGym')).toContainText(house)
    await key('Escape')
    await expect(door).toHaveText(label)
    await expect(door).toBeVisible()
    await key('e')
    await expect(at('#exitGym')).toContainText(house)
    await at('#exitGym').click()
    await expect(door).toHaveText(label)
    await shot(house.split(' ')[0].toLowerCase() + '-landing')
  }
  await page.goto('/#page-bench')
  await expect(door).toHaveText('Sit on bench')
  await expect(at('#card h3')).toHaveText('Page House')
  expect(errors).toEqual([])
})

test('the polished floors render on High in Braun Gym and Browne', async ({ page }, info) => {
  const { errors, at, shot } = simulator(page, info)
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'high'))
  await page.goto('/#inside-003')
  await expectScene(at('#exitGym')).toBeVisible()
  await expect(at('#world')).toHaveAttribute('data-quality', 'high')
  await shot('hardwood')
  await page.goto('/#inside-052')
  await expectScene(at('#roomType')).toHaveText('Browne · Dining hall')
  await expect(at('#world')).toHaveAttribute('data-quality', 'high')
  await shot('servery')
  expect(errors).toEqual([])
})

test('enter Browne from each side and return through the same pair of doors', async ({
  page,
}, info) => {
  const { errors, at, key, shot } = simulator(page, info)
  const door = at('#interact'),
    body = at('body')
  const walk = await fixedFrames(page)
  await useLowGraphics(page)
  for (const [hash, name] of [
    ['browne-door', 'Terrace'],
    ['browne-porch', 'North porch'],
  ]) {
    await page.goto('/#' + hash)
    await expect(door).toHaveText('Enter Browne · ' + name, { timeout: 90000 })
    await expect(door).toBeVisible()
    await key('e')
    await expect(at('#roomType')).toHaveText('Browne · Dining hall')
    await expect(body).toHaveClass(/room-view/)
    await shot(hash + '-entry')
    await walk('KeyS', 7)
    await expect(body).not.toHaveClass(/room-view/)
    await expectScene(door).toBeVisible()
    await expect(door).toHaveText('Enter Browne · ' + name)
    await expect(at('#card h3')).toContainText('Browne')
    await at('#card .enterRoom').click()
    await expect(body).toHaveClass(/room-view/)
    await key('Escape')
    await expect(body).not.toHaveClass(/room-view/)
    await expect(door).toHaveText('Enter Browne · ' + name)
    await shot(hash + '-return')
  }
  await page.goto('/#inside-052')
  await expect(body).toHaveClass(/room-view/)
  await key('Escape')
  await expect(door).toHaveText('Enter Browne · Terrace')
  expect(errors).toEqual([])
})

test.describe('Cahill lobby on touchscreens', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })
  test('return to the glazed entrance after rotating on a lobby bench', async ({ page }, info) => {
    const { errors, at, shot } = simulator(page, info)
    await useLowGraphics(page)
    await page.goto('/#cahill-entry')
    const action = at('#interact')
    await expect(action).toHaveText(/^Enter Cahill/, { timeout: 90000 })
    await action.tap()
    await expect(at('#roomType')).toHaveText('Cahill · Astronomy lobby')
    // Cross to the long bench on the left. The short bench on the right
    // follows the angled window away from the visitor.
    const finger = await joystick(page)
    await finger.start()
    try {
      await finger.move(-28, 0)
      await expectScene(action).toHaveText('Sit down')
    } finally {
      await finger.end()
      await finger.close()
    }
    await action.tap()
    await expect(action).toHaveText('Stand up')
    await page.setViewportSize({ width: 844, height: 390 })
    await shot('cahill-window-seat')
    await action.tap()
    await expect(action).toHaveText('Sit down')
    await at('#exitGym').tap()
    await expectScene(action).toHaveText(/^Enter Cahill/)
    await action.tap()
    await expect(at('#roomType')).toHaveText('Cahill · Astronomy lobby')
    await expect(action).toBeHidden()
    await at('#exitGym').tap()
    await expectScene(action).toHaveText(/^Enter Cahill/)
    expect(errors).toEqual([])
  })
})

test('select Red Door items, revise sides and keep a single pickup ticket', async ({page},info)=>{
  const walk = await fixedFrames(page)
  await useLowGraphics(page)
  await page.goto('/#inside-051')
  await expect(page.locator('#roomType')).toContainText('Red Door',{timeout:90000})
  await walk('KeyW',58)
  await walk('KeyD',23)
  await page.keyboard.press('e')
  const menu = page.locator('#marketMenu')
  await expect(menu).toBeVisible()
  await expect(menu.locator('#espresso')).toBeVisible()
  await expect(menu).not.toContainText(/\$|payment|total/i)
  await page.screenshot({path:info.outputPath('market.png')})
  await menu.getByText('Sandwiches',{exact:true}).click()
  await menu.getByText('Half sandwich & side salad',{exact:true}).click()
  await menu.getByLabel('Half sandwich',{exact:true}).selectOption({label:'Grilled chicken'})
  await menu.getByText('Add to order',{exact:true}).click()
  await menu.getByText('Cold drinks',{exact:true}).click()
  await menu.getByText('Iced tea',{exact:true}).click()
  await menu.getByLabel('Tea',{exact:true}).selectOption({label:'Green'})
  await menu.getByText('Add to order',{exact:true}).click()
  await menu.getByRole('button',{name:'Review order · 2'}).click()
  await expect(menu).toContainText('Grilled chicken')
  await expect(menu).toContainText('Green')
  await menu.getByRole('button',{name:'Edit Half sandwich & side salad'}).click()
  await menu.getByLabel('Side salad',{exact:true}).selectOption({label:'Watermelon & feta'})
  await menu.getByText('Save changes',{exact:true}).click()
  await expect(menu).toContainText('Watermelon & feta')
  await expect(menu.getByText('Place order',{exact:true})).not.toBeFocused()
  await page.screenshot({path:info.outputPath('basket.png')})
  await menu.getByText('Place order',{exact:true}).click()
  await expect(page.locator('#roomType')).toContainText('Order 1')
  await page.reload()
  await expect(page.locator('#roomType')).toContainText('Order 1',{timeout:90000})
  await walk('KeyW',22)
  await expect(page.locator('#interact')).toContainText('Pick up 2 items')
  await page.locator('#interact').click()
  await expect(page.locator('#roomType')).toHaveText('Red Door · Café')
  await walk('KeyA',3)
  await page.locator('#interact').click()
  await expect(page.locator('#interact')).toHaveText('Stand up')
  await expect(page.locator('#cafeTalk')).toBeVisible()
  await page.keyboard.press('t')
  await expect(page.locator('dialog')).toContainText('Student')
  await page.keyboard.press('Escape')
  await expect(page.locator('#interact')).toHaveText('Stand up')
})

test.describe('Red Door on touchscreens', () => {
  test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844}})
  test('talk and ordering stay separate through rotation', async ({page}, info) => {
    await useLowGraphics(page)
    await page.goto('/#room=051,main,3.5,-4.18,3.14,-0.15')
    const talk = page.locator('#cafeTalk'), order = page.locator('#interact')
    await expect(order).toHaveText('Order at the register',{timeout:90000})
    await expect(talk).toHaveText('Ask barista')
    for (const [width,height] of [[390,844],[640,540],[844,390],[568,320]]) {
      await page.setViewportSize({width,height})
      await expect(talk).toBeInViewport({ratio:1})
      await expect(order).toBeInViewport({ratio:1})
      const a = await talk.boundingBox(), b = await order.boundingBox()
      expect(a.y+a.height+4, width+' × '+height).toBeLessThanOrEqual(b.y)
    }
    await talk.tap()
    await page.getByText('Where do I pick up my order?',{exact:true}).tap()
    await expect(page.locator('dialog')).toContainText('Around the corner')
    await page.keyboard.press('Escape')
    await order.tap()
    const menu = page.locator('#marketMenu')
    await menu.getByText('Cold drinks',{exact:true}).tap()
    await menu.getByText('Iced tea',{exact:true}).tap()
    await menu.getByLabel('Tea',{exact:true}).selectOption({label:'Green'})
    await page.setViewportSize({width:390,height:844})
    await menu.getByText('Add to order',{exact:true}).tap()
    await menu.getByRole('button',{name:'Review order · 1'}).tap()
    await expect(menu).toContainText('Green')
    await page.screenshot({path:info.outputPath('touch-basket.png')})
    await menu.getByRole('button',{name:'Remove Iced tea'}).tap()
    await expect(menu.locator('#espresso')).toBeVisible()
  })
})
