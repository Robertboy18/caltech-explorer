import { test, expect } from './roomTest.js'

const button = (page, name) => page.getByRole('button', { name, exact: true }).click()
const go = (page, hash) => page.evaluate((h) => (location.hash = h), hash)

test('only the full map lets a visitor teleport to a teammate outdoors or on a library floor', async ({
  page: a,
  browser,
}) => {
  const b = await browser.newPage()
  const errors = []
  try {
    for (const p of [a, b]) {
      p.on('pageerror', (e) => errors.push(e.message))
      await p.addInitScript(() => {
        localStorage.setItem('caltech.quality', 'low')
        window.WebSocket = class extends WebSocket {
          constructor(...args) {
            super(...args)
            if (this.url.includes('/_room/')) window.roomSocket = this
          }
        }
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText: async (value) => {
              window.invite = value
            },
          },
        })
      })
    }
    await a.goto('/#carts')
    await expect(a.locator('#loading')).toHaveCount(0, { timeout: 60000 })
    await button(a, 'Play together')
    await button(a, 'Create private room')
    await expect(a.locator('dialog h2')).toHaveText('Private room')
    await button(a, 'Copy invitation')
    await b.goto(await a.evaluate(() => window.invite))
    await button(b, 'Join room')
    await expect(b.locator('.room-list')).toContainText('Comet')
    for (const p of [a, b]) await button(p, 'Close')
    await go(b, 'at=-24,-33,0,-0.12,1.7,0')
    await expect(a.locator('.team-mini .directional')).toHaveCount(1)
    await expect(a.locator('.team-mini button, .team-edge button')).toHaveCount(0)
    await a.keyboard.press('m')
    const pin = a.locator('.team-atlas .team-pin')
    await expect(pin).toHaveText('Comet')
    await pin.click()
    await button(a, 'Cancel')
    await expect(a.locator('.team-travel')).toHaveCount(0)
    await pin.click()
    if (process.env.SNAPSHOTS)
      await a.screenshot({ path: process.env.SNAPSHOTS + '/teammate-jump.jpg', quality: 85 })
    // Hold both room replies. Cancel the first request after the server
    // accepts it and release the delayed reply while the retry is in flight.
    await a.evaluate(() => {
      const socket = window.roomSocket
      const receive = socket.onmessage
      const pending = (window.delayedTravel = [])
      socket.onmessage = (event) => {
        if (event.data !== 'pong' && JSON.parse(event.data).teleport) pending.push(event)
        else receive.call(socket, event)
      }
      window.deliverTravel = () => {
        receive.call(socket, pending.shift())
        if (!pending.length) socket.onmessage = receive
      }
    })
    await button(a, 'Teleport to Comet')
    await expect.poll(() => a.evaluate(() => window.delayedTravel.length)).toBe(1)
    await button(a, 'Cancel')
    await pin.click()
    await button(a, 'Teleport to Comet')
    await expect.poll(() => a.evaluate(() => window.delayedTravel.length)).toBe(2)
    await a.evaluate(() => window.deliverTravel())
    await expect(a.locator('.team-travel')).toBeVisible()
    await a.evaluate(() => window.deliverTravel())
    await expect(a.locator('#atlas')).toBeHidden()
    await expect(a.locator('.team-mini .directional')).toHaveCount(0)
    await expect(a.locator('.visitor-name:visible')).toHaveText('Comet')
    // The room must see the real upper landing both before teleport and
    // on the first pose from the arriving teammate. The map alone has no y.
    for (const page of [a,b]) await page.evaluate(() => {
      const socket = window.roomSocket
      const send = socket.send.bind(socket)
      socket.send = data => {
        if (typeof data === 'string' && data.startsWith('{')) {
          const sample = JSON.parse(data)
          if (sample.type === 'move') window.localMove = sample.pose
        }
        return send(data)
      }
      socket.addEventListener('message', event => {
        if (event.data === 'pong') return
        const message = JSON.parse(event.data)
        if (message.type === 'move' && !message.teleport) window.lastMove = message.pose
        if (message.type === 'correct' && message.pose?.mode === 2) window.adjustedBike = message.pose
      })
    })
    const nearDeck = page => page.evaluate(() => {
      const at = window.lastMove
      return !!at && !at.room && Math.abs(at.y-11.66) < .02 &&
        Math.hypot(at.x-73.2,at.z+323.8) < 2
    })
    // The only other place for the second bicycle needs a different
    // heading. Its next wire sample must still match both tyres.
    const lowBike = 'at=74.11,-322.71,0.26,-0.12,1.8,2,first'
    await go(b, lowBike)
    await expect.poll(() => a.evaluate(() => window.lastMove?.x)).toBeCloseTo(74.11, 2)
    await expect.poll(() => a.evaluate(() => window.lastMove?.mode)).toBe(2)
    await go(a, lowBike)
    await expect.poll(() => a.evaluate(() => window.adjustedBike?.x)).toBeGreaterThan(73.5)
    const lower = await a.evaluate(() => window.adjustedBike)
    expect(lower.yaw).not.toBeCloseTo(.26, 1)
    await expect.poll(() => a.evaluate(() => window.localMove?.yaw)).toBeCloseTo(lower.yaw, 2)
    await expect.poll(() => b.evaluate(() => window.lastMove?.yaw)).toBeCloseTo(lower.yaw, 2)
    await go(a, 'at=-29,-36,0,-0.12,1.7,0')
    await expect.poll(() => b.evaluate(() => window.lastMove?.x)).toBeCloseTo(-29, 1)
    await a.evaluate(() => { window.adjustedBike = null })
    const bike = 'at=72.84,-323.95,-2.22,-0.12,1.8,2,first,deck,1'
    await go(b, bike)
    await expect.poll(() => a.evaluate(() => window.lastMove?.x)).toBeCloseTo(72.84, 2)
    await expect.poll(() => a.evaluate(() => window.lastMove?.mode)).toBe(2)
    await go(a, bike)
    await expect.poll(() => a.evaluate(() => window.adjustedBike?.y)).toBeCloseTo(8.16, 2)
    const mounted = await a.evaluate(() => window.adjustedBike)
    expect(mounted.yaw).not.toBeCloseTo(-2.22, 1)
    await expect.poll(() => a.evaluate(() => window.localMove?.yaw)).toBeCloseTo(mounted.yaw, 2)
    await expect.poll(() => b.evaluate(() => window.lastMove?.yaw)).toBeCloseTo(mounted.yaw, 2)
    await go(a, 'at=-29,-36,0,-0.12,1.7,0')
    await expect.poll(() => b.evaluate(() => window.lastMove?.x)).toBeCloseTo(-29, 1)
    await go(b, 'at=73.2,-323.8,0,-0.12,1.8,0,first,deck,2')
    await expect.poll(() => nearDeck(a)).toBe(true)
    await a.keyboard.press('m')
    await pin.click()
    await button(a, 'Teleport to Comet')
    await expect(a.locator('#atlas')).toBeHidden()
    await expect.poll(() => nearDeck(b)).toBe(true)
    await expect(a.locator('#interact')).toBeHidden()
    if (process.env.SNAPSHOTS)
      await a.screenshot({ path: process.env.SNAPSHOTS + '/upper-landing.jpg', quality: 90 })
    // The engineering entrance has a path beneath the upper doorway.
    // Two visitors can occupy the same map coordinates on different
    // levels, then use the map to join each other on the landing.
    const doorway = 'at=202.69,-187.37,3.14159,0,1.8,0,first'
    const byDoor = (page, y) => page.evaluate(height => {
      const at = window.lastMove
      return !!at && !at.room && Math.abs(at.y-height) < .04 &&
        Math.hypot(at.x-202.69,at.z+187.37) < 2
    }, y)
    await go(b, doorway + ',deck,1')
    await expect.poll(() => byDoor(a, 5.84)).toBe(true)
    await go(a, doorway)
    await expect.poll(() => byDoor(b, 1.83)).toBe(true)
    await a.keyboard.press('m')
    await pin.click()
    await button(a, 'Teleport to Comet')
    await expect(a.locator('#atlas')).toBeHidden()
    await expect.poll(() => byDoor(b, 5.84)).toBe(true)
    await expect(a.locator('#interact')).toBeHidden()
    if (process.env.SNAPSHOTS)
      await a.screenshot({ path: process.env.SNAPSHOTS + '/engineering-landing.jpg', quality: 90 })
    // Bechtel's upper gallery sits 4.13 above the ground at the same spot.
    // Here the guest uses the map to join the host.
    const gallery = 'at=48,-286.82,1.57,-0.12,1.8,0,first'
    const onGallery = page => page.evaluate(() => {
      const at = window.lastMove
      return !!at && !at.room && Math.abs(at.x-48) <= 2.65 &&
        at.z >= -287.4 && at.z <= -286.2 ? at.y : null
    })
    await go(a, gallery)
    await expect.poll(() => onGallery(b)).not.toBeNull()
    const galleryY = await onGallery(b) + 4.13
    await go(a, gallery + ',deck,1')
    await expect.poll(() => onGallery(b)).toBeCloseTo(galleryY, 1)
    await b.keyboard.press('m')
    await b.locator('.team-atlas .team-pin').click()
    await b.getByRole('button', { name: /^Teleport to / }).click()
    await expect(b.locator('#atlas')).toBeHidden()
    await expect.poll(() => onGallery(a)).toBeCloseTo(galleryY, 1)
    await go(b, 'inside-043-2')
    await a.keyboard.press('m')
    await expect(pin).toContainText('Fairchild · 2')
    await pin.click()
    await button(a, 'Teleport to Comet')
    await expect(a.locator('#libraryLevel')).toContainText('2')
    // Room indices identify different interiors in the same building.
    // Include the library levels, workshop, offset suite and store.
    for (const [key, label, title] of [
      ['014-5', 'Four-bedroom suite', '4-bedroom'],
      ['032-1', 'TechHub', 'TechHub'],
      ['040-1', 'Reading room', 'Reading room'],
      ['040-2', 'Basement stacks', 'Basement stacks'],
      ['046-1', 'Aerodrome', 'Aerodrome'],
      ['054-1', 'Lloyd dining hall', 'Lloyd dining hall'],
      ['099-1', 'Avery House Library', 'Avery House Library'],
      ['051-1', 'Caltech Store', 'Caltech Store'],
    ]) {
      await a.locator('#exitGym').click()
      await go(b, 'inside-' + key)
      await expect(b.locator('#spacePicker')).toContainText(title)
      await a.keyboard.press('m')
      await expect(pin).toContainText(label)
      await pin.click()
      await button(a, 'Teleport to Comet')
      await expect(a.locator('#spacePicker')).toContainText(title)
      await expect(a.locator('.visitor-name:visible')).toHaveText('Comet')
    }
    // East Bridge has its own floor survey but no multi-space picker.
    await a.locator('#exitGym').click()
    await go(b, 'room=033E,main,-5.29,5.86,0.42,-0.29')
    await expect(b.locator('#roomType')).toContainText('East Bridge 201')
    await b.locator('#interact').filter({hasText:'Sit down'}).click()
    await expect(b.locator('#interact')).toHaveText('Stand up')
    await expect.poll(() => a.evaluate(() => window.lastMove)).toMatchObject({room:'033E',sitting:true})
    await a.keyboard.press('m')
    await expect(pin).toContainText('Bridge')
    await pin.click()
    await button(a, 'Teleport to Comet')
    await expect(a.locator('#roomType')).toContainText('East Bridge 201')
    await expect.poll(() => a.evaluate(() => {
      const at = window.localMove
      return at?.room === '033E' && at.y > 2 && !at.sitting
    })).toBe(true)
    // The lounge shares the dining-room key. A successful map jump has
    // to arrive beyond the arches, not at the dining-room spawn.
    await a.locator('#exitGym').click()
    await go(b, 'room=057,main,0,16,0,0')
    await expect.poll(() => a.evaluate(() => window.lastMove)).toMatchObject({
      room:'057', x:0, z:16,
    })
    await a.keyboard.press('m')
    await pin.click()
    await button(a, 'Teleport to Comet')
    await expect(a.locator('#atlas')).toBeHidden()
    await expect.poll(() => a.evaluate(() => {
      const pose = window.localMove
      return pose?.room === '057' && Math.hypot(pose.x, pose.z - 16) < 2
    })).toBe(true)
    await expect(a.locator('.visitor-name:visible')).toHaveText('Comet')
    // This approach used to pick the near corner of a rotated chair.
    // The receiving client silently kept the visitor at the café door.
    await a.locator('#exitGym').click()
    await go(b, 'room=051,main,0.91,-4.24,1.57,0')
    await expect.poll(() => a.evaluate(() => window.lastMove)).toMatchObject({
      room:'051', x:0.91, z:-4.24,
    })
    await a.keyboard.press('m')
    await pin.click()
    await button(a, 'Teleport to Comet')
    await expect(a.locator('#atlas')).toBeHidden()
    await expect.poll(() => a.evaluate(() => {
      const pose = window.localMove
      return pose?.room === '051' && Math.hypot(pose.x - .91, pose.z + 4.24) < 2
    })).toBe(true)
    expect(errors).toEqual([])
  } finally {
    await b.close()
  }
})
