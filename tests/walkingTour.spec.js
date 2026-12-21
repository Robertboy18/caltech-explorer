import { test, expect } from '@playwright/test'

test('walk independently, open a guide note, and resume the walk', async ({ page }) => {
  await page.goto('/#beckman')
  const note = page.locator('.tour-note')
  await note.locator('summary').click({ timeout: 90000 })
  await expect(note).toContainText('32 tapered columns')
  await expect(note.locator('a')).toHaveAttribute('href', /Walking_Tour_2024.pdf#page=3$/)

  const openTour = async () => {
    await page.keyboard.press('m')
    await page.locator('#types button', { hasText: 'Tour' }).click()
    await expect(page.locator('#stops button')).toHaveCount(21)
  }
  await openTour()
  await expect(page.locator('#stops .suggested')).toContainText('Beckman Institute')
  await page.locator('#stops button', { hasText: 'Moore Laboratory' }).click()
  await expect(note.locator('summary')).toContainText('Stop 6')
  await page.reload()
  await expect(note.locator('summary')).toContainText('Stop 1', { timeout: 90000 })
  await openTour()
  await expect(page.locator('#stops h4')).toContainText('2 of 21')
  await expect(page.locator('#stops .walked')).toHaveCount(2)
  await expect(page.locator('#stops .suggested')).toContainText('Beckman Institute')
})

test('play a stop only with a local voice and release it on collapse and dismissal', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const voice = Object.assign(new EventTarget(), {
      local: false,
      requests: [],
      cancelled: 0,
      getVoices() {
        return [
          { lang: 'en-US', default: true, localService: false },
          { lang: 'de-DE', default: true, localService: true },
          ...(this.local ? [{ lang: 'en-GB', localService: true }] : []),
        ]
      },
      speak({ voice, text }) {
        this.requests.push([voice.lang, voice.localService, text])
      },
      cancel() {
        this.cancelled++
      },
    })
    Object.defineProperty(window, 'speechSynthesis', { value: voice })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(text) {
          this.text = text
        }
      },
    })
  })
  await page.goto('/#beckman')
  const summary = page.locator('.tour-note summary')
  const play = page.locator('.tour-note .listen')
  await summary.click({ timeout: 90000 })
  await play.click()
  await expect(play).toContainText('No local English voice')
  expect(await page.evaluate(() => speechSynthesis.requests)).toEqual([])
  await page.evaluate(() => {
    speechSynthesis.local = true
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  await expect(play).toHaveText('Listen')
  await play.click()
  await expect(play).toHaveText('Stop listening')
  expect(await page.evaluate(() => speechSynthesis.requests)).toEqual([
    ['en-GB', true, expect.stringContaining('32 tapered columns')],
  ])
  await summary.click()
  await expect.poll(() => page.evaluate(() => speechSynthesis.cancelled)).toBe(1)
  await summary.click()
  await play.click()
  await page.locator('#card [aria-label="Dismiss"]').click()
  await expect(play).toHaveCount(0)
  expect(await page.evaluate(() => speechSynthesis.cancelled)).toBe(2)
})
