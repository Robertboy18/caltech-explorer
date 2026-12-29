import { expect, test } from '@playwright/test'

test.use({ serviceWorkers: 'block' })

// The fixed offer comes after 16 quiet seconds. A failure must not wait for it.
const soon = { timeout: 12000 }

async function open(page, broken) {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await broken?.()
  await page.goto('/', { waitUntil: 'commit' })
}

// Vite can fold geo into another dependency. Drop an actual module
// import, distinct from the entry script and optional assets.
async function moduleURL(page) {
  const response = await page.request.get('/')
  const src = await page.evaluate(html =>
    new DOMParser().parseFromString(html, 'text/html')
      .querySelector('link[rel="modulepreload"]')?.getAttribute('href'),
    await response.text(),
  )
  expect(src).toMatch(/\.js$/)
  return new URL(src, response.url()).href
}

for (const [name, target, reject] of [
  ['the survey is missing', '**/data/campus.json*', r => r.fulfill({ status: 404, body: 'Not found' })],
  // The packed survey falls back to the original, so both have to fail.
  ['the terrain request drops', '**/data/terrain.*', r => r.abort()],
  ['a code chunk drops', moduleURL, r => r.abort()],
]) {
  test('the loading screen says so when ' + name, async ({ page }) => {
    const match = typeof target === 'function' ? await target(page) : target
    let dropped = 0
    await open(page, () => page.route(match, route => {
      dropped++
      return reject(route)
    }))
    await expect(page.locator('#loading span')).toHaveText('The campus could not load.', soon)
    await expect(page.getByRole('link', { name: 'Reload campus' })).toBeVisible(soon)
    expect(dropped).toBeGreaterThan(0)
  })
}

test('the loading screen explains a browser without WebGL', async ({ page }) => {
  await open(page, () => page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
      return /webgl/.test(kind) ? null : context.call(this, kind, ...rest)
    }
  }))
  await expect(page.locator('#loading span')).toHaveText('3D graphics (WebGL) could not start in this browser.', soon)
  await expect(page.getByRole('link', { name: 'Reload campus' })).toBeVisible(soon)
})

test('a normal load reports nothing', async ({ page }) => {
  await page.addInitScript(() => {
    window.said = []
    new MutationObserver(() => {
      const text = document.querySelector('#loading span')?.textContent
      if (text && !window.said.includes(text)) window.said.push(text)
    }).observe(document, { subtree: true, childList: true, characterData: true })
  })
  await open(page)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
  const said = await page.evaluate(() => window.said)
  expect(said.filter((text) => /could not/.test(text))).toEqual([])
})
