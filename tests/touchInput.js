import { expect } from '@playwright/test'

// Chromium supports a complete touch sequence. Elsewhere Playwright can
// tap, but cannot drag a finger. Exercise the same joystick via a captured
// mouse pointer on the touch layout. Keep real taps for the other controls.
async function touchProtocol(page) {
  if (page.context().browser().browserType().name() === 'chromium')
    return page.context().newCDPSession(page)
}

export async function joystick(page) {
  const stick = page.locator('#stick')
  const rect = await stick.boundingBox()
  const center = { id: 1, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
  const protocol = await touchProtocol(page)
  const send = (type, ...touchPoints) =>
    protocol.send('Input.dispatchTouchEvent', { type, touchPoints })
  const at = (dx, dy) => ({ ...center, x: center.x + dx, y: center.y + dy })
  // Record the actual captured pointer id for the synthetic cancellation.
  const capture =
    !protocol &&
    (await stick.evaluateHandle((node) => {
      const held = new AbortController()
      node.addEventListener(
        'pointerdown',
        (e) => {
          held.id = e.pointerId
        },
        { signal: held.signal },
      )
      return held
    }))
  let finger
  return {
    async start() {
      finger = center
      if (protocol) return send('touchStart', finger)
      await page.mouse.move(finger.x, finger.y)
      await page.mouse.down()
    },
    move(dx, dy) {
      finger = at(dx, dy)
      if (protocol) return send('touchMove', finger)
      return page.mouse.move(finger.x, finger.y)
    },
    async lookWhileSteering(dx, dy) {
      const look = { id: 2, x: 310, y: 360 }
      if (protocol) {
        await send('touchStart', finger, look)
        finger = at(dx, dy)
        await send('touchMove', finger, { ...look, x: 255 })
      } else {
        // A real second pointer lands on the canvas while the stick is down.
        await page.touchscreen.tap(look.x, look.y)
        await this.move(dx, dy)
      }
    },
    async cancel() {
      if (protocol) return send('touchCancel')
      await stick.dispatchEvent('pointercancel', {
        pointerId: await capture.evaluate((held) => held.id),
        pointerType: 'mouse',
      })
      try {
        // Pointerup must not mask a broken pointercancel handler.
        await expect(stick).not.toHaveClass(/sprinting/)
      } finally {
        await page.mouse.up()
      }
    },
    end() {
      return protocol ? send('touchEnd') : page.mouse.up()
    },
    async close() {
      if (protocol) return protocol.detach()
      await capture.evaluate((held) => held.abort())
      await capture.dispose()
    },
  }
}

export async function spreadLens(page, lens) {
  const protocol = await touchProtocol(page)
  const box = await lens.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  for (const [type, radius] of [
    ['touchStart', 28],
    ['touchMove', 56],
    ['touchEnd', 0],
  ]) {
    const points = radius ? [-1, 1].map((sign, id) => ({ id, x: x + sign * radius, y })) : []
    if (protocol) await protocol.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    else
      await lens.evaluate(
        (canvas, { type, points }) => {
          // WebKit requires a TouchList. These events test the lens handler and
          // its preventDefault, not the behaviour of a physical display.
          const touches = document.createTouchList
            ? document.createTouchList(
                ...points.map(({ id, x, y }) =>
                  document.createTouch(window, canvas, id, x + scrollX, y + scrollY, x, y),
                ),
              )
            : points.map(
                ({ id, x, y }) =>
                  new Touch({ identifier: id, target: canvas, clientX: x, clientY: y }),
              )
          const event = new TouchEvent(type.toLowerCase(), {
            touches,
            targetTouches: touches,
            bubbles: true,
            cancelable: true,
          })
          if (canvas.dispatchEvent(event) && points.length)
            throw Error('Pinch was not consumed by the lens')
        },
        { type, points },
      )
  }
  await protocol?.detach()
}
