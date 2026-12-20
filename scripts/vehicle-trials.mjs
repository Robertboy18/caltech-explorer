import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Fixed inputs on two straight sections of the actual scene. This measures
// travel in metres, independently from frame pacing in the flight benchmark.
export async function groundControls({ go, page, dir }) {
  const log = {}
  for (const vehicle of ['bike', 'cart']) {
    await go(vehicle === 'bike' ? 'bike' : 'carts')
    if (vehicle === 'cart') {
      await page.locator('#interact').click({ timeout: 10000 })
      await page.waitForFunction(() => qa.fleet.active)
    }
    const trial = await page.evaluate(async (vehicle) => {
      const { p, keys } = qa
      const home =
        vehicle === 'bike' ? { x: -32.5, z: 98, yaw: 0 } : { x: 157, z: -113, yaw: Math.PI }
      const before = () => Object.assign(p, home, { speed: 0, reverseHold: 0 })
      async function input(frames, ...pressed) {
        for (const key of ['KeyW', 'KeyS', 'ShiftLeft', 'Space']) keys[key] = pressed.includes(key)
        for (let i = 0; i < frames; i++) await new Promise(requestAnimationFrame)
        const position = Math.hypot(p.x - home.x, p.z - home.z)
        return { position, speed: p.speed, braking: p.braking, pedalling: p.pedalling }
      }
      qa.driving = true
      try {
        const summary = {}
        for (const key of ['coast', 'stop', 'reverse', 'blur']) {
          before()
          const first = await input(1, 'KeyW')
          const release = await input(29, 'KeyW')
          const next = key === 'stop' ? ['Space'] : key === 'reverse' ? ['KeyS'] : []
          if (key === 'blur') window.dispatchEvent(new Event('blur'))
          const short = await input(1, ...next)
          const end = await input(13, ...next)
          const rest = await input(key === 'reverse' ? 24 : 60, ...next)
          summary[key] = { first, release, short, end, rest }
          await input(1)
        }
        return summary
      } finally {
        qa.driving = false
        keys.KeyW = keys.KeyS = keys.Space = false
        qa.setMode(0)
      }
    }, vehicle)
    log[vehicle] = trial
    await writeFile(dir + '/vehicle-controls.json', JSON.stringify(log, null, 2))
    const { coast, stop, reverse, blur } = trial
    assert.ok(coast.first.speed > 0 && coast.first.speed < 2)
    assert.ok(coast.release.speed > 9 && coast.release.speed < 11)
    assert.ok(coast.short.position > coast.release.position && !coast.short.pedalling)
    assert.ok(Math.abs(coast.rest.position - 5.5) < 0.02)
    assert.equal(coast.rest.speed, 0)
    assert.ok(stop.short.braking)
    assert.ok(
      stop.rest.position < coast.rest.position - 0.8 && stop.rest.position > stop.release.position,
    )
    assert.equal(stop.end.speed, 0)
    assert.equal(reverse.end.speed, 0)
    assert.ok(reverse.rest.speed < -4 && reverse.rest.position < reverse.end.position)
    assert.equal(blur.short.speed, 0)
    assert.equal(blur.rest.position, blur.release.position)
  }
  if (process.env.MOBILE === '1') {
    await go('bike')
    log.touch = await touchControls(page)
    await writeFile(dir + '/vehicle-controls.json', JSON.stringify(log, null, 2))
    const { touchEnd: released, touchCancel: cancelled } = log.touch
    assert.ok(released.yaw > 0 && cancelled.yaw > 0)
    assert.ok(released.extra > 0.2)
    assert.equal(cancelled.extra, 0)
    assert.equal(cancelled.speed, 0)
  }
  return log
}

// Send a real diagonal pointer through Chromium's emulated touchscreen.
// Lifting a finger lets the rider coast. An OS cancellation suspends input.
async function touchControls(page) {
  const input = await page.context().newCDPSession(page)
  const stick = await page.locator('#stick').boundingBox()
  const x = stick.x + stick.width / 2,
    y = stick.y + stick.height / 2
  const send = (type, ...touchPoints) =>
    input.send('Input.dispatchTouchEvent', { type, touchPoints })
  const results = {}
  try {
    for (const end of ['touchEnd', 'touchCancel']) {
      await page.evaluate((end) => {
        qa.setMode(2)
        qa.driving = true
        Object.assign(qa.p, { x: -32.5, z: 98, yaw: 0 })
        window.addEventListener(
          end === 'touchEnd' ? 'pointerup' : 'pointercancel',
          () => {
            const { x, z, yaw, speed } = qa.p
            qa.lifted = { x, z, yaw, speed }
          },
          { once: true },
        )
      }, end)
      await send('touchStart', { id: 1, x, y })
      await send('touchMove', { id: 1, x: x + 9, y: y - 33 })
      await page.waitForFunction(() => qa.p.speed > 5, null, { timeout: 3000 })
      await send(end)
      await page.waitForFunction(() => !qa.p.speed, null, { timeout: 4000 })
      results[end] = await page.evaluate(() => {
        const { x, z, yaw, speed } = qa.lifted
        return { yaw, speed, extra: Math.hypot(qa.p.x - x, qa.p.z - z) }
      })
    }
    return results
  } finally {
    await page.evaluate(() => (qa.driving = false))
    await input.detach()
  }
}
