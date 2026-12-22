import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function setup(page, url) {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto(url)
  await page.click('#settings', { timeout: 90000 })
  await expect(page.locator('#install')).toContainText('Ready offline')
  await page.click('#report')
  await expect(page.locator('#reportNote')).toBeVisible()
  return errors
}
async function download(page, kind) {
  const pending = page.waitForEvent('download', { timeout: 6000 })
  await page.click('[data-save="' + kind + '"]')
  return readFile(await (await pending).path())
}

test('keep a view and metadata-free reference locally, review before export and reopen offline', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1580, height: 880 })
  const errors = await setup(page, './?private=do-not-keep#inside-051')
  const sent = []
  context.on('request', (r) => {
    if (
      r.method() !== 'GET' ||
      (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(page.url()).origin)
    )
      sent.push(r.url())
  })
  await context.setOffline(true)
  // Insert a synthetic JPEG application segment. A saved photo should
  // contain the decoded pixels, with none of the original markers.
  const jpg = await page.screenshot({ type: 'jpeg' })
  const field = Buffer.from('Exif\0\0private-camera-test-marker')
  const bytes = Buffer.concat([
    jpg.subarray(0, 2),
    Buffer.from([255, 225, 0, field.length + 2]),
    field,
    jpg.subarray(2),
  ])
  const note = 'Queue beside the <counter> & west face.'
  await page.fill('#reportNote', note)
  await page.click('#reportLocal')
  await page.setInputFiles('#review-photo', {
    name: 'private-file.jpg',
    mimeType: 'image/jpeg',
    buffer: bytes,
  })
  await expect(page.locator('#review-preview img')).toHaveJSProperty('naturalWidth', 1580)
  await page.click('#review-keep')
  await expect(page.locator('#review-status')).toContainText('permission')
  await page.check('#review-consent')
  await page.click('#review-keep')
  await expect(page.locator('#review-where')).toBeFocused()
  await page.fill('#review-where', 'Side counter, June')
  await page.click('#review-keep')
  await expect(page.locator('.review-entry')).toContainText('Pending')
  await page.click('.review-entry')
  await expect(page.locator('.review-description')).toHaveText(note)
  await expect(page.locator('.review-where')).toHaveText('Side counter, June')
  await expect(page.locator('.review-description counter')).toHaveCount(0)
  await expect(page.locator('.review-pair img')).toHaveCount(2)
  await expect(page.locator('.review-pair img').last()).toHaveJSProperty('naturalWidth', 1440)
  await expect(page.locator('[data-save]')).toHaveCount(0)
  await page.click('#review-decision')
  await expect(page.locator('#review-decision')).toHaveText('Reopen for review')
  const text = (await download(page, 'text')).toString()
  expect(text).toContain('#room=051,')
  expect(text).toContain(note)
  expect(text).not.toMatch(/do-not-keep|private-file|private-camera/)
  const photo = await download(page, 'photo')
  expect(photo.subarray(0, 2)).toEqual(Buffer.from([255, 216]))
  expect(photo.includes(field)).toBe(false)
  const shot = await download(page, 'shot')
  expect(shot.subarray(0, 2)).toEqual(Buffer.from([255, 216]))
  expect(await page.evaluate(() => localStorage.getItem('caltech.reportTimes'))).toBeNull()
  await page.goto('./?from=second#turtle-pond')
  await page.click('#settings', { timeout: 90000 })
  await page.click('#report')
  await page.click('#reportLocal')
  await expect(page.locator('.review-entry')).toContainText('Approved')
  await page.click('.review-entry')
  await page.click('#review-visit')
  await expect(page.locator('#roomType')).toContainText('Red Door')
  expect(new URL(page.url()).search).toBe('?from=second')
  expect(sent).toEqual([])
  expect(errors).toEqual([])
})

test('a second tab cannot export a withdrawn report or resurrect a deleted copy', async ({
  context,
  page,
}) => {
  const other = await context.newPage()
  const errors = await setup(page, './#turtle-pond')
  const second = await setup(other, './#turtle-pond')
  for (const tab of [page, other]) {
    await tab.fill('#reportNote', 'Duplicate location')
    await tab.click('#reportLocal')
  }
  await page.click('#review-keep')
  await page.click('.review-entry')
  // Simulate an older Blob draft on a profile that can now only write
  // bytes. WebKit may already have written this draft in byte form.
  await page.evaluate(() => {
    window.reviewUpdates = []
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (entry, ...rest) {
      if (this.name === 'reports' && entry.shot) {
        window.reviewUpdates.push(entry.shot.constructor.name)
        if (entry.shot instanceof Blob) throw new DOMException('Cannot store Blob', 'UnknownError')
      }
      return put.call(this, entry, ...rest)
    }
  })
  await page.click('#review-decision')
  await expect(page.locator('[data-save=text]')).toBeVisible()
  const updates = await page.evaluate(() => window.reviewUpdates)
  expect([['Blob', 'ArrayBuffer'], ['ArrayBuffer']]).toContainEqual(updates)
  await other.click('#review-keep')
  await expect(other.locator('#review-status')).toContainText('already saved')
  await other.click('#review-back')
  await expect(other.locator('#reportNote')).toHaveValue('Duplicate location')
  await other.click('#reportLocal')
  await other.click('.review-entry')
  await other.click('#review-decision')
  await expect(other.locator('#review-decision')).toHaveText('Approve for export')
  await expect(page.locator('#review-status')).toContainText('changed')
  await expect(page.locator('[data-save=text]')).toHaveCount(0)
  await page.click('.review-entry')
  await expect(page.locator('#review-decision')).toHaveText('Approve for export')
  await other.click('#review-remove')
  await other.click('#review-cancel')
  await other.click('#review-remove')
  await other.click('#review-delete')
  await expect(other.locator('#review-status')).toContainText('Deleted')
  await expect(other.locator('.review-entry')).toHaveCount(0)
  await expect(page.locator('#review-entries')).toContainText('0 of')
  await expect(page.locator('#review-entries .review-pair')).toHaveCount(0)
  expect([...second, ...errors]).toEqual([])
})

test('revisiting a saved outdoor view from a room keeps the actual location', async ({ page }) => {
  // Also exercise the byte fallback on browsers that normally accept Blobs.
  await page.addInitScript(() => {
    window.reviewWrites = []
    const add = IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add = function (entry, ...rest) {
      if (this.name === 'reports' && entry.shot) {
        window.reviewWrites.push(entry.shot.constructor.name)
        if (entry.shot instanceof Blob)
          throw new DOMException('Cannot store Blob', 'DataCloneError')
      }
      return add.call(this, entry, ...rest)
    }
  })
  const errors = await setup(page, './#turtle-pond')
  await page.fill('#reportNote', 'West footbridge')
  await page.click('#reportLocal')
  await page.click('#review-keep')
  await expect(page.locator('.review-entry')).toHaveCount(1)
  expect(await page.evaluate(() => window.reviewWrites)).toEqual(['Blob', 'ArrayBuffer'])
  await page.click('#close')
  await page.goto('./#inside-051')
  await expect(page.locator('#roomType')).toContainText('Red Door')
  await page.click('#settings')
  await page.click('#report')
  await page.click('#reportLocal')
  await page.click('.review-entry')
  await expect
    .poll(() => page.locator('.review-pair img').evaluate((img) => img.naturalWidth))
    .toBeGreaterThan(0)
  await page.click('#review-visit')
  await expect(page).toHaveURL(/#at=/)
  await expect(page.locator('#roomType')).toBeHidden()
  await page.click('#settings')
  await page.click('#report')
  await expect(page.locator('#reportNote')).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.click('#reportText')
  const report = (await readFile(await (await pending).path())).toString()
  expect(report).toContain(page.url())
  expect(errors).toEqual([])
})

test.describe('small touch viewport', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 360, height: 680 } })
  test('storage refusal on a phone leaves the report and text download intact', async ({
    page,
  }) => {
    await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', { value: undefined }))
    const errors = await setup(page, './#red-door')
    await page.fill('#reportNote', 'Handle at the east entrance')
    await page.click('#reportLocal')
    await expect(page.locator('#review-status')).toContainText('storage')
    await page.fill('#review-copy', 'A private note')
    const note = page.waitForEvent('download')
    await page.tap('#review-note-file')
    expect((await readFile(await (await note).path())).toString()).toContain('A private note')
    await page.click('#review-back')
    await expect(page.locator('#reportNote')).toHaveValue('Handle at the east entrance')
    const pending = page.waitForEvent('download')
    await page.click('#reportText')
    expect((await pending).suggestedFilename()).toContain('report')
    expect(errors).toEqual([])
  })
  test('photo removal is explicit and the local queue stays bounded across tabs', async ({
    page,
    context,
  }) => {
    const errors = await setup(page, './#red-door')
    await page.tap('#reportLocal')
    await page.tap('#review-keep')
    await expect(page.locator('#review-copy')).toBeFocused()
    await page.setInputFiles('#review-photo', {
      name: 'empty.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.alloc(0),
    })
    await expect(page.locator('#review-status')).toContainText('Choose a JPEG')
    await page.setInputFiles('#review-photo', {
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
      buffer: await page.screenshot({ type: 'jpeg' }),
    })
    await page.tap('#review-detach')
    await expect(page.locator('#review-preview img')).toHaveCount(0)
    for (let i = 1; i <= 7; i++) {
      if (i > 1) {
        await page.tap('#review-back')
        await expect(page.locator('#reportNote')).toHaveValue('')
        await page.tap('#reportLocal')
      }
      await page.fill('#review-copy', 'Change ' + i)
      await page.tap('#review-keep')
      await expect(page.locator('.review-entry')).toHaveCount(i)
    }
    await page.tap('#review-back')
    await page.tap('#reportLocal')
    const second = await context.newPage()
    const extra = await setup(second, './#red-door')
    await second.tap('#reportLocal')
    await page.fill('#review-copy', 'Eighth')
    await second.fill('#review-copy', 'Ninth')
    await Promise.all([page.tap('#review-keep'), second.tap('#review-keep')])
    await expect(page.locator('.review-entry')).toHaveCount(8)
    await expect(second.locator('.review-entry')).toHaveCount(8)
    const notes = await Promise.all(
      [page, second].map((t) => t.locator('#review-status').textContent()),
    )
    expect(notes.filter((n) => n.includes('full'))).toHaveLength(1)
    await page.tap('#close')
    await expect(page.locator('#review-copy')).toHaveCount(0)
    expect([...errors, ...extra]).toEqual([])
  })
})
