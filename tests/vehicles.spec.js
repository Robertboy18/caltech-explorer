import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function watchCartSound(page) {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    // Watch the real looping engine voice. The soundtrack's bus is not the cart.
    window.rates = []
    window.cartMeters = []
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (target, ...args) {
      // The soundtrack's bus is the only output with this level.
      const music = this instanceof GainNode && this.gain.value.toFixed(2) === '0.54'
      if (this instanceof GainNode && !music && target === this.context.destination) {
        const meter = this.context.createAnalyser()
        connect.call(this, meter)
        window.cartMeters.push(meter)
      }
      return connect.call(this, target, ...args)
    }
    // Keep the WebKit wrappers alive during this observation.
    const engines = new Set()
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) engines.add(this.playbackRate)
      return start.apply(this, args)
    }
    const set = AudioParam.prototype.setTargetAtTime
    AudioParam.prototype.setTargetAtTime = function (value, ...args) {
      if (engines.has(this)) window.rates.push(value)
      return set.call(this, value, ...args)
    }
  })
}

async function expectCartSound(page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        return window.cartMeters.some((meter) => {
          if (meter.context.state !== 'running' || meter.context.sinkId?.type === 'none')
            return false
          const data = new Float32Array(meter.fftSize)
          meter.getFloatTimeDomainData(data)
          return Math.max(...data) > 0.0001
        })
      }),
    )
    .toBe(true)
}

async function reportHash(page) {
  await page.click('#report')
  const next = page.waitForEvent('download', { timeout: 6000 })
  await page.click('#reportText')
  const report = await readFile(await (await next).path(), 'utf8')
  await page.click('#close')
  return report.match(/#at=\S+/)?.[0]
}

test('ground view follows the player but a report preserves a cyclist’s own look direction', async ({
  page,
}) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/#bike')
  await expect(page.locator('.mode.selected')).toHaveText(/Bike/, { timeout: 90000 })
  const stored = () => page.evaluate(() => localStorage.getItem('caltech.groundView'))
  await page.keyboard.press('Control+v')
  expect(await stored()).toBeNull()
  await page.mouse.move(704, 387)
  await page.mouse.down()
  await page.mouse.move(837, 387, { steps: 6 })
  await page.mouse.up()
  await page.keyboard.press('v')
  await expect.poll(stored).toBe('first')
  await page.keyboard.press('p')
  await page.keyboard.press('v')
  await page.keyboard.press('p')
  expect(await stored()).toBe('first')
  await page.click('#settings')
  await expect(page.locator('#groundView')).toHaveValue('first')
  const hash = await reportHash(page)
  expect(hash).toMatch(/,2,first,0\.79\d$/)
  await page.click('#settings')
  await page.selectOption('#groundView', 'follow')
  expect(await reportHash(page)).toBe(hash.replace(',first,', ',follow,'))
  await page.keyboard.press('p')
  await expect(page.locator('body')).toHaveClass(/photo/)
  await page.goto('/' + hash)
  await expect(page.locator('body')).not.toHaveClass(/photo/)
  await page.click('#settings')
  await expect(page.locator('#groundView')).toHaveValue('first')
  expect(await stored()).toBe('follow')
  expect(await reportHash(page)).toBe(hash)
  await page.keyboard.press('1')
  await page.click('#settings')
  await expect(page.locator('#groundView')).toHaveValue('follow')
  expect(errors).toEqual([])
})

test('seat reports return to the same bench or chair with a safe place to stand', async ({
  page,
}) => {
  const action = page.locator('#interact')
  for (const [name, prompt] of [
    ['cloister-bench', 'Sit on bench'],
    ['olive-bench', 'Sit on bench'],
    ['catalina-patio', 'Sit at table'],
    ['at=217.587,109.71,2.94,-0.16,0,0', 'Sit at table'],
    ['at=219.247,109.71,3.14,-0.16,0,0', 'Sit at table'],
    ['at=-127.94,82.22,0,-0.16,0,0', 'Sit on bench'],
    ['at=15.52,16.45,3.14,-0.16,0,0', 'Sit on bench'],
    ['at=6.68,12.54,3.14,-0.16,0,0', 'Sit at table'],
  ]) {
    await page.goto('/#' + name)
    await expect(action).toHaveText(prompt, { timeout: 90000 })
    await action.click()
    if (name === 'olive-bench') await page.keyboard.press('v')
    await expect(action).toHaveText('Stand up')
    await page.click('#settings')
    const hash = await reportHash(page)
    expect(hash).toContain(',seat,')
    await page.goto('/#bike')
    await expect(page.locator('.mode.selected')).toHaveText(/Bike/)
    await page.goto('/' + hash)
    await expect(action).toHaveText('Stand up')
    await page.click('#settings')
    expect(await reportHash(page)).toBe(hash)
    await action.click()
    await expect(action).toHaveText(prompt)
    // The coordinates of a former seat must not invent a seat at that point.
    const stand = hash.slice(4).split(',').slice(0, 2).join(',')
    await page.goto('/#bike')
    await expect(page.locator('.mode.selected')).toHaveText(/Bike/)
    await page.goto('/' + hash.split(',seat,')[0] + ',seat,' + stand)
    await expect(page.locator('.mode.selected')).toHaveText(/Walk/)
    await expect(action).toHaveText(prompt)
  }
})

test('a saved Merkin seat still opens when there is another bench closer', async ({ page }) => {
  const action = page.locator('#interact')
  const view = '#at=-146,83.6,0,-0.25,0,0,follow,seat,-147.31,82.88'
  await page.goto('/' + view)
  await expect(page.locator('.mode.selected')).toHaveText(/Walk/, { timeout: 90000 })
  await expect(action).toHaveText('Stand up')
  await page.click('#settings')
  expect((await reportHash(page)).split(',seat,')[1].split(',').map(Number)).toEqual([-147.31, 82.88])
  await action.click()
  await expect(action).toHaveText('Sit on bench')
  await action.click()
  await expect(action).toHaveText('Stand up')
  await page.click('#settings')
  expect((await reportHash(page)).split(',seat,')[1].split(',').map(Number)).toEqual([-144.97, 82.88])
})

test('a cart report stays silent until driven with music and respects a moved vehicle', async ({
  page,
}) => {
  await watchCartSound(page)
  const action = page.locator('#interact')
  await page.goto('/#carts')
  await expect(action).toHaveText('Drive cart', { timeout: 90000 })
  await action.click()
  await expect(action).toHaveText('Park cart')
  await page.keyboard.press('v')
  await page.click('#settings')
  const hash = await reportHash(page)
  expect(hash).toContain(',first,cart,')
  await page.goto('/' + hash)
  await page.reload()
  await expect(action).toHaveText('Park cart', { timeout: 90000 })
  await page.click('#settings')
  expect(await reportHash(page)).toBe(hash)
  expect(await page.evaluate(() => [window.rates.length, window.cartMeters.length])).toEqual([0, 0])
  await page.click('#music')
  // This bay is boxed in, so the cart barely moves. The phone test below
  // listens to a moving cart. Here it is enough that the engine loop starts.
  await page.keyboard.down('s')
  try {
    await expect.poll(() => page.evaluate(() => window.rates.length)).toBeGreaterThan(0)
  } finally {
    await page.keyboard.up('s')
  }
  await page.goto('/#bike')
  await expect(page.locator('.mode.selected')).toHaveText(/Bike/)
  await page.goto('/' + hash)
  await expect(page.locator('.mode.selected')).toHaveText(/Walk/)
  await expect(action).not.toHaveClass(/in-cart/)
})

test('releasing a held brake keeps the driver in the cart after a mouse click', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#carts')
  const action = page.locator('#interact')
  await expect(action).toHaveText('Drive cart', { timeout: 90000 })
  await action.click()
  await expect(action).toHaveText('Park cart')
  // Chrome focuses a clicked button. Safari does not, so set it for both.
  await action.focus()
  // The second and later presses arrive as repeats while the key is held.
  for (let i = 0; i < 4; i++) await page.keyboard.down('Space')
  await page.keyboard.up('Space')
  await page.waitForTimeout(300)
  await expect(action).toHaveText('Park cart')
})

test.describe('ground vehicles on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('a touch camera choice survives a visit indoors, a cart ride and an offline restart', async ({
    page,
    context,
  }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/#olive-bench')
    await page.tap('#settings', { timeout: 90000 })
    await expect(page.locator('#install')).toContainText('Ready offline')
    await page.selectOption('#groundView', 'first')
    await page.tap('#close')
    await page.tap('#interact')
    await expect(page.locator('#interact')).toHaveText('Stand up')
    await page.tap('#interact')
    await page.goto('/#inside-051')
    await expect(page.locator('#roomType')).toContainText('Red Door')
    await page.keyboard.press('v')
    await context.setOffline(true)
    await page.goto('/#carts')
    await page.reload()
    await expect(page.locator('#interact')).toHaveText('Drive cart', { timeout: 90000 })
    await page.tap('#interact')
    await expect(page.locator('#interact')).toHaveText('Park cart')
    await page.setViewportSize({ width: 844, height: 390 })
    await page.tap('#settings')
    await expect(page.locator('#groundView')).toHaveValue('first')
    await page.tap('#close')
    await page.tap('#interact')
    await expect(page.locator('#interact')).toHaveText('Drive cart')
    expect(errors).toEqual([])
  })

  test('a cart follows the stick from sprint to braking, reverse and idle', async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await watchCartSound(page)
    await page.goto('/#carts')
    const action = page.locator('#interact')
    await expect(action).toHaveText('Drive cart', { timeout: 90000 })
    await page.tap('#music')
    await action.tap()
    await expect(action).toHaveText('Park cart')
    const rates = () => page.evaluate(() => window.rates)
    await expect.poll(rates).toHaveLength(1)
    const [idle] = await rates()
    const rect = await page.locator('#stick').boundingBox()
    const drag = (dy) => page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2 + dy)
    await drag(0)
    await page.mouse.down()
    try {
      await drag(-64)
      await expect(page.locator('#stick')).toHaveClass(/sprinting/)
      expect(await page.evaluate(() => getSelection().isCollapsed)).toBe(true)
      await expectCartSound(page)
      await expect.poll(async () => Math.max(...(await rates()))).toBeGreaterThan(idle)
      await drag(34)
      await expect.poll(async () => Math.min(...(await rates()))).toBeLessThan(idle)
    } finally {
      await page.mouse.up()
    }
    await expect.poll(async () => (await rates()).at(-1)).toBe(idle)
    await action.tap()
    await expect(action).toHaveText('Drive cart')
    expect(errors).toEqual([])
  })
})

test('the Page courtyard door returns to the same staircase, clear of both rails', async ({ page }) => {
  const action = page.locator('#interact')
  await page.goto('/#at=176.66,60.1,0,0,0,0,first')
  await expect(action).toHaveText('Enter Page House', { timeout: 90000 })
  await page.keyboard.press('e')
  await expect(page.locator('#exitGym')).toContainText('Page House')
  await page.click('#exitGym')
  await expect(action).toHaveText('Enter Page House')
  await page.click('#settings')
  const saved = await reportHash(page)
  // Walking reports serialize to one decimal place. Round-trip the report
  // onto the same landing before checking the former position.
  expect(saved).toMatch(/^#at=176\.7,60\.1,/)
  await page.goto('/#bike')
  await expect(page.locator('.mode.selected')).toHaveText(/Bike/)
  await page.goto('/' + saved)
  await expect(action).toHaveText('Enter Page House')
  await page.goto('/#at=173.1,62,0,0,0,0,first')
  await expect(action).toBeHidden()
})
