import { test, expect } from '@playwright/test'

// Hold the app's code back: anything the document asked for early is already
// on its way, and must then be reused rather than fetched again.
test.use({ serviceWorkers: 'block' })

for (const [name, streams, files] of [
  ['a modern browser', true, ['campus.json', 'events.json', 'heights.packed', 'landmarks.json', 'stars.json', 'terrain.packed']],
  ['a browser without DecompressionStream', false, ['campus.json', 'events.json', 'landmarks.json', 'stars.json', 'terrain.json']],
]) {
  test(name + ' downloads the startup data before the code runs, each file once', async ({ page }) => {
    if (!streams)
      await page.addInitScript(() =>
        Object.defineProperty(window, 'DecompressionStream', { value: undefined }),
      )
    const asked = [],
      warnings = []
    page.on('request', (request) => {
      const match = new URL(request.url()).pathname.match(/\/data\/(.+)$/)
      if (match) asked.push(match[1])
    })
    page.on('console', (message) => {
      if (/preload/i.test(message.text())) warnings.push(message.text())
    })
    let release
    const held = new Promise((resolve) => (release = resolve))
    await page.route(/\/assets\/index-.*\.js$/, async (route) => {
      await held
      await route.continue()
    })
    await page.goto('./', { waitUntil: 'commit' })
    await expect.poll(() => [...asked].sort()).toEqual(files)
    release()
    await expect(page.locator('#loading')).toHaveCount(0, { timeout: 240000 })
    // Chrome reports an unused preload a few seconds after the load event.
    await page.waitForTimeout(4000)
    const expected = streams ? files : [...files, 'relief.bin'].sort()
    expect(asked.filter((file) => file !== 'directory.json').sort()).toEqual(expected)
    expect(warnings).toEqual([])
  })
}

// Hold only the far-city map. A walk on campus never needs it. Once in the
// air the first draw must not depend on a successful image decode.
test('a campus walk waits for takeoff to request the distant city, then reuses it', async ({ page }) => {
  const city = /\/pasadena(?:-[\w-]+)?\.png(?:\?|$)/
  let requests = 0, release
  const held = new Promise(resolve => { release = resolve })
  await page.route(city, async route => {
    requests++
    await held
    await route.continue()
  })
  try {
    await page.goto('/#red-door', {waitUntil:'domcontentloaded'})
    const mode = page.locator('#modes .selected')
    await expect(page.locator('#loading')).toHaveCount(0,{timeout:240000})
    await expect(mode).toContainText('Walk')
    expect(requests).toBe(0)
    await page.keyboard.press('3')
    await expect(mode).toContainText('Bike')
    expect(requests).toBe(0)
    await page.keyboard.press('2')
    await expect(mode).toContainText('Fly')
    await expect.poll(() => requests).toBe(1)
    const loaded = page.waitForResponse(city)
    release()
    expect((await loaded).ok()).toBe(true)
    await page.keyboard.press('1')
    await expect(mode).toContainText('Walk')
    await page.keyboard.press('2')
    await expect(mode).toContainText('Fly')
    expect(requests).toBe(1)
  } finally {
    release()
  }
})

test('a direct Caltech Hall visit loads the distant city for the ninth-floor windows', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'high')
    // Follow the actual ground shader, including the first draw before
    // the image arrives. A successful HTTP response alone can hide stale glass.
    const gl = WebGL2RenderingContext.prototype
    const { getUniformLocation, uniform1f } = gl
    const active = new WeakSet()
    window.cityLayers = []
    gl.getUniformLocation = function(program, name) {
      const loc = getUniformLocation.call(this, program, name)
      if (loc && name === 'townActive') active.add(loc)
      return loc
    }
    gl.uniform1f = function(loc, value) {
      if (active.has(loc)) window.cityLayers.push(value)
      return uniform1f.call(this, loc, value)
    }
  })
  const city = /\/pasadena(?:-[\w-]+)?\.png(?:\?|$)/
  let held
  await page.route(city, route => { held = route })
  const views = []
  page.on('response', response => {
    if (city.test(response.url())) views.push(response.status())
  })
  await page.goto('/#inside-032', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('#spacePicker')).toHaveText('Caltech Hall · 9th floor', {timeout: 240000})
  const started = () => page.evaluate(() => window.cityLayers.includes(0))
  await expect.poll(started, {timeout: 15000}).toBe(true)
  await expect.poll(() => !!held).toBe(true)
  expect(views).toEqual([])
  // Suppress periodic animation just as in an idle tab. One fresh
  // draw is still needed when the map is first available.
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { value: true }).hidden)
  await held.continue()
  await expect.poll(() => views).toEqual([200])
  await expect.poll(() => page.evaluate(() => window.cityLayers.at(-1)), {timeout: 15000}).toBe(1)
})
