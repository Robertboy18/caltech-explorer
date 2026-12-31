import { test, expect } from '@playwright/test'
test.use({ viewport: { width: 900, height: 600 } })

test('an early animation timestamp cannot invert the opening flight camera', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    const raf = window.requestAnimationFrame.bind(window)
    // Model one frame queued before a long compilation, then resume.
    let early = true
    window.requestAnimationFrame = (callback) =>
      raf((t) => {
        const stale = early && !document.querySelector('#loading')
        if (stale) early = false
        callback(stale ? t - 5000 : t)
      })
    window.projections = []
    const gl = WebGL2RenderingContext.prototype
    const update = gl.uniformMatrix4fv
    gl.uniformMatrix4fv = function (location, transpose, v, ...rest) {
      // Only the outdoor perspective matrix has the 20 cm near plane.
      if (
        v[11] === -1 &&
        Math.abs(v[14] + 0.4) < 0.0001 &&
        window.projections.length < 64 &&
        window.projections.at(-1) !== v[5]
      )
        window.projections.push(v[5])
      return update.call(this, location, transpose, v, ...rest)
    }
  })
  await page.goto('/#mall-fronts')
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
  const scales = await page.evaluate(async () => {
    for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
    return window.projections
  })
  expect(scales.length).toBeGreaterThan(1)
  // From 62° at initialization to 54° in flight. A negative damping
  // interval otherwise drives the projection through arbitrarily many turns.
  expect(
    scales.every((scale) => scale >= 1.6 && scale <= 2.01),
    JSON.stringify(scales),
  ).toBe(true)
})

test('a saved link and exact search locate the original footprint without inventing a room', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#room=building-884,main,0,0,0,0')
  await expect(page.locator('#modes .selected')).toHaveAttribute('data-mode','1',{timeout:90000})
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  await page.keyboard.press('i')
  await page.locator('#roomSearch').fill('#884')
  await expect(page.locator('#roomResults button')).toHaveCount(0)
  await page.locator('#withPhotos').uncheck()
  await expect(page.locator('#roomResults button')).toHaveText('Building #884 — Exterior only')
  await page.locator('#roomResults button').click()
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  await page.goto('/#building-093')
  await expect(page.locator('#interact')).toContainText('Moore')
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toContainText('Marandi optics lab')
  await expect(page.locator('#roomPhotos, #comparison')).toHaveCount(0)
  await page.goto('/#inside-059')
  await expect(page.locator('#card h3')).toHaveText('Ricketts House')
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  await expect(page.locator('#card .enterRoom')).toHaveCount(0)
})

test('a stationary room redraws on the first frame after WebGL recovery', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 })
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#inside-043')
  await expect(page.locator('#roomType')).toContainText('Fairchild', { timeout: 90000 })
  const colors = await page.locator('#world').evaluate(async canvas => {
    const gl = canvas.getContext('webgl2')
    const extension = gl.getExtension('WEBGL_lose_context')
    const once = type => new Promise(resolve => canvas.addEventListener(type, resolve, { once: true }))
    const lost = once('webglcontextlost')
    extension.loseContext()
    await lost
    // Let the loss event finish dispatching before requesting restoration.
    await new Promise(requestAnimationFrame)
    const restored = once('webglcontextrestored')
    extension.restoreContext()
    await restored
    // Sample the room before the browser discards the drawing buffer.
    await new Promise(requestAnimationFrame)
    const row = new Uint8Array(gl.drawingBufferWidth * 4)
    gl.readPixels(0, Math.floor(gl.drawingBufferHeight / 2), gl.drawingBufferWidth, 1,
      gl.RGBA, gl.UNSIGNED_BYTE, row)
    return new Set(new Uint32Array(row.buffer)).size
  })
  expect(colors).toBeGreaterThan(1)
})

test('a still Braun view updates its wall clock and shows the new time on return', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    localStorage.setItem('caltech.start', 'live')
  })
  const view = '#room=003,main,-4.792,27.15,3.14159,0.647'
  const time = minute => page.clock.setFixedTime(new Date('2026-12-18T20:' + minute + ':00Z'))
  await time('00')
  await page.goto('/' + view)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
  const face = async minute => {
    await expect(page.locator('#time')).toContainText('12:' + minute)
    await expect(page.locator('body')).toHaveClass(/indoors/)
    // The centre of this view contains just the dial and its stationary guard.
    return page.screenshot({ clip: { x: 410, y: 260, width: 80, height: 80 } })
  }
  const noon = await face('00')
  await time('30')
  const half = await face('30')
  expect(half.equals(noon)).toBe(false)
  await page.evaluate(() => { location.hash = 'braun' })
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  await time('00')
  await expect(page.locator('#time')).toContainText('12:00')
  await page.evaluate(hash => { location.hash = hash }, view)
  expect((await face('00')).equals(noon)).toBe(true)
})

test('load the court approach and sit facing the tennis courts at both bleachers', async ({page}, info)=>{
  const errors = []
  page.on('pageerror',error=>errors.push(error.message))
  await page.addInitScript(()=>localStorage.setItem('caltech.quality','low'))
  const action = page.locator('#interact')
  for (const [x,z] of [[-35.43,260.76],[-35.58,335.48]]) {
    await page.goto('/#at=-34.64,'+z+',1.57,0,0,0,first')
    await expect(action).toHaveText('Sit on bench',{timeout:90000})
    await action.click()
    await expect(action).toHaveText('Stand up')
    await page.screenshot({path:info.outputPath('bleachers-'+z+'.jpg')})
    // The UI text is identical at the two stops. Verify the actual seat
    // via the local download without opening a draft or touching GitHub.
    await page.locator('#settings').click()
    await page.locator('#report').click()
    const download = page.waitForEvent('download')
    await page.locator('#reportText').click()
    const stream = await (await download).createReadStream()
    const text = Buffer.concat(await stream.toArray()).toString()
    expect(text).toContain(',seat,'+x.toFixed(6)+','+z.toFixed(6))
    await page.keyboard.press('Escape')
    await page.keyboard.press('e')
    await expect(action).toHaveText('Sit on bench')
    await page.goto(text.match(/Simulator view: (\S+)/)[1])
    await expect(action).toHaveText('Stand up')
    await page.keyboard.press('e')
    await expect(action).toHaveText('Sit on bench')
  }
  expect(errors).toEqual([])
})

test('the Kármán west landing still opens the lecture hall between the two benches', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('caltech.quality','low'))
  await page.goto('/#at=36.25,141,1.57,0,0,0,first')
  const action=page.locator('#interact')
  await expect(action).toContainText('Enter',{timeout:90000})
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toContainText('Von Kármán')
  await page.locator('#exitGym').click()
  await expect(action).toContainText('Enter')
  for(const [z,heading] of [[140.45,0],[142.08,3.14]]) {
    await page.evaluate(hash=>{location.hash=hash},'at=36.24,'+z+','+heading+',-0.16,0,0')
    await expect(action).toHaveText('Sit on bench')
    await action.click()
    await expect(action).toHaveText('Stand up')
    await action.click()
    await expect(action).toHaveText('Sit on bench')
  }
})

test('Broad Café faces the paired north doors and returns to the same patio', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#broad-cafe')
  const action = page.locator('#interact')
  await expect(action).toHaveText('Enter Broad Café', { timeout: 90000 })
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toContainText('Café at Broad')
  await page.locator('#exitGym').click()
  await expect(action).toHaveText('Enter Broad Café')
  // Outdoor reports round standing poses to decimetres and angles to
  // hundredths. Assert the serialized pose without submitting a report.
  await page.locator('#settings').click()
  await page.locator('#report').click()
  const download = page.waitForEvent('download')
  await page.locator('#reportText').click()
  const stream = await (await download).createReadStream()
  const text = Buffer.concat(await stream.toArray()).toString()
  const [x, z, yaw] = text.match(/#at=([^\s]+)/)[1].split(',').map(Number)
  expect([x, z]).toEqual([-135.5, Number((-237.75).toFixed(1))])
  expect(yaw).toBe(Number(Math.atan2(-133.67 + 135.5, 233.16 - 237.75).toFixed(2)))
})

test('Back restores the opening flight and Forward returns to the bike', async ({ page }) => {
  await page.goto('/')
  const mode = page.locator('#modes .selected')
  await expect(mode).toContainText('Fly', { timeout: 90000 })
  await page.goto('/#bike')
  await expect(mode).toContainText('Bike')
  await page.goBack()
  await expect(mode).toContainText('Fly')
  await page.goForward()
  await expect(mode).toContainText('Bike')
})

test('a report from inside Red Door restores its camera and patio exit', async ({ page }) => {
  // Keep the real issue composer but never open GitHub or change the system clipboard.
  await page.addInitScript(() => {
    window.open = url => {
      window.issue = url
      return {}
    }
    Object.defineProperty(navigator, 'clipboard', { value: { write: async () => {} } })
  })
  async function reportLink() {
    await page.locator('#settings').click()
    await expect(page.locator('#credits')).toHaveCount(0)
    await page.locator('#report').click()
    await expect(page.locator('#reportNote')).toBeVisible()
    await page.locator('#reportIssue').click()
    await expect(page.locator('#reportStatus')).toContainText('Describe')
    await page.locator('#reportNote').fill('Check the glass by the patio')
    await page.locator('#reportIssue').click()
    const url = await page.evaluate(() => {
      const issue = window.issue
      delete window.issue
      return issue
    })
    expect(new URL(url).pathname).toBe('/Robertboy18/caltech-explorer/issues/new')
    await page.locator('#reportIssue').click()
    await expect(page.locator('#reportStatus')).toContainText('Please wait')
    const body = new URL(url).searchParams.get('body')
    expect(body).toContain('Red Door')
    await page.keyboard.press('Escape')
    return body.match(/Simulator view: (\S+)/)[1]
  }

  await page.goto('/#red-door-patio')
  const button = page.locator('#interact')
  await expect(button).toHaveText('Enter Red Door · Patio', { timeout: 90000 })
  await page.keyboard.press('e')
  await expect(page.locator('#roomType')).toContainText('Red Door')
  // Turn away from the default entrance view so simply reopening the room fails.
  await page.keyboard.down('ArrowRight')
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.keyboard.up('ArrowRight')
  const link = await reportLink()
  expect(new URL(link).hash).toMatch(/^#room=051,patio,/)
  expect(Number(new URL(link).hash.split(',')[4])).not.toBeCloseTo(Math.PI / 2, 6)
  await page.goto('/#bike')
  await expect(page.locator('#modes .selected')).toContainText('Bike')
  await page.clock.setFixedTime(new Date(Date.now() + 4000))
  await page.goto(link)
  await expect(page.locator('body')).toHaveClass(/room-view/)
  expect(await reportLink()).toBe(link)
  await page.locator('#exitGym').click()
  await expect(button).toHaveText('Enter Red Door · Patio')
})

test('an old interior link leaves a running challenge before showing the exterior', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#building-093')
  await expect(page.locator('#card h3')).toContainText('Moore', { timeout: 90000 })
  await page.locator('#games').click()
  await page.locator('.game').first().click()
  await page.locator('#start').click()
  await expect(page.locator('#end')).toBeVisible()
  await page.goto('/#inside-059')
  await expect(page.locator('#end')).toBeHidden()
  await expect(page.locator('#card h3')).toHaveText('Ricketts House')
})
