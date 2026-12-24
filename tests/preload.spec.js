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
