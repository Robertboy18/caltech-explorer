import { test, expect } from './roomTest.js'
import { pathfinder } from '../src/gameplay/hide/path.js'
import { areaFor } from '../src/rules/hide.js'
import { arrivalBlock, ground } from './playfield.js'

const click = (page, name) => page.getByRole('button', { name, exact: true }).click()

// Everything a page sends and hears, parsed. The room batches moves at times.
function wire(page) {
  const log = { sent: [], got: [] }
  page.on('websocket', (ws) => {
    for (const [event, list] of [
      ['framesent', log.sent],
      ['framereceived', log.got],
    ])
      ws.on(event, ({ payload }) => {
        try {
          for (const msg of [JSON.parse(payload)].flat()) list.push({ at: Date.now(), msg })
        } catch {
          // Pings and capability words are not JSON.
        }
      })
  })
  return log
}

// Every position of `id` carried by anything a page heard, with when.
function positionsOf(log, id) {
  const found = []
  const walk = (value, at) => {
    if (Array.isArray(value)) return value.forEach((v) => walk(v, at))
    if (!value || typeof value !== 'object') return
    if (value.id === id && value.pose) found.push({ at, pose: value.pose })
    Object.values(value).forEach((v) => walk(v, at))
  }
  for (const { at, msg } of log.got) walk(msg, at)
  return found
}

const lastPose = (log) => log.sent.findLast((e) => e.msg.type === 'move')?.msg.pose
const placed = (log) => log.got.findLast((e) => e.msg.type === 'hide' && e.msg.event === 'place')?.msg.pose
const turnTo = (from, to) => {
  const turn = Math.atan2(to.x - from.x, from.z - to.z) - from.yaw
  return Math.atan2(Math.sin(turn), Math.cos(turn))
}

async function visitor(page, url, errors) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value) => (window.invite = value) },
    })
  })
  await page.goto(url)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
}

// Turn the camera with the arrow keys until it faces `to`.
async function face(page, log, to) {
  for (let i = 0; i < 12; i++) {
    const here = lastPose(log)
    const turn = turnTo(here, to)
    if (Math.abs(turn) < 0.2) return true
    const key = turn > 0 ? 'ArrowRight' : 'ArrowLeft'
    await page.keyboard.down(key)
    await page.waitForTimeout(Math.min(1500, (Math.abs(turn) / 1.8) * 1000))
    await page.keyboard.up(key)
    await page.waitForTimeout(250)
  }
  return false
}

// Walk to within `reach` metres by way of a route round the buildings.
async function walkRoute(page, log, to, reach) {
  const finder = pathfinder({ area: areaFor('linde'), blocked: arrivalBlock, ground })
  const route = finder.path(lastPose(log), to) ?? [to]
  for (const point of route.slice(0, -1)) await walkTo(page, log, point, 1.2)
  return walkTo(page, log, to, reach)
}

// Walk to within `reach` metres, going round what gets in the way.
async function walkTo(page, log, to, reach) {
  await page.bringToFront()
  for (let i = 0; i < 40; i++) {
    const here = lastPose(log)
    const away = Math.hypot(to.x - here.x, to.z - here.z)
    if (away <= reach) return true
    await face(page, log, to)
    await page.keyboard.down('w')
    await page.waitForTimeout(Math.min(1500, ((away - reach / 2) / 5) * 1000))
    await page.keyboard.up('w')
    await page.waitForTimeout(250)
    const moved = lastPose(log)
    if (Math.hypot(moved.x - here.x, moved.z - here.z) < 0.4) {
      const side = i % 2 ? 'a' : 'd'
      await page.keyboard.down(side)
      await page.waitForTimeout(900)
      await page.keyboard.up(side)
    }
  }
  return false
}

test.use({ actionTimeout: 90000 })
test.setTimeout(420000)

test('a round: invite, blindfold, hidden positions, tag and results', async ({ page: host, browser }) => {
  const errors = []
  const context = await browser.newContext({ viewport: { width: 1000, height: 700 } })
  const guest = await context.newPage()
  const hostLog = wire(host),
    guestLog = wire(guest)
  try {
    await visitor(host, '/', errors)
    await click(host, 'Play together')
    await click(host, 'Create private room')
    await click(host, 'Copy invitation')
    await visitor(guest, await host.evaluate(() => window.invite), errors)
    await click(guest, 'Join room')
    await expect(guest.locator('.room-list')).toContainText('You')
    await guest.keyboard.press('Escape')

    await host.locator('.room-tabs button').filter({ hasText: 'Games' }).click()
    await click(host, 'Start hide-and-seek')
    const invite = guest.locator('#tourInvite')
    await expect(invite).toContainText('started hide-and-seek at Linde and Mudd')
    await invite.getByRole('button', { name: 'Join', exact: true }).click()
    await expect(host.locator('#room-panel')).toContainText('(you),')
    await click(host, 'Start now')

    // The earliest to join seeks first, and sees nothing while the other hides.
    await expect(host.locator('#hideBlind')).toBeVisible()
    await expect(guest.locator('#hideBanner')).toContainText('Hide now')
    await expect(guest.locator('#hideBlind')).toHaveCount(0)
    await host.screenshot({ path: '.cache/hide/room-blindfold.png' })
    await expect.poll(() => placed(hostLog) && placed(guestLog)).toBeTruthy()
    const base = placed(hostLog),
      guestId = guestLog.got.find((e) => e.msg.type === 'joined').msg.id
    const startedAt = Date.now()

    // Flight and the other camera are off limits.
    await guest.bringToFront()
    await guest.keyboard.press('2')
    await guest.keyboard.press('v')
    await guest.keyboard.press('c')
    await expect.poll(() => lastPose(guestLog)?.crouch).toBe(true)
    expect(lastPose(guestLog).mode).toBe(0)
    await guest.keyboard.press('c')

    // The hider walks up to the blindfolded seeker, so the tag can be tested.
    expect(await walkRoute(guest, guestLog, { x: base.x, z: base.z }, 3.5)).toBe(true)
    expect(guestLog.got.filter((e) => e.msg.type === 'correct')).toEqual([])
    // Nothing the seeker heard while blindfolded placed the hider.
    const seekingFrom = () =>
      hostLog.got.find((e) => e.msg.type === 'state' && e.msg.hide?.phase === 'seeking')?.at
    await expect.poll(seekingFrom, { timeout: 60000 }).toBeTruthy()
    expect(
      positionsOf(hostLog, guestId).filter((p) => p.at > startedAt && p.at < seekingFrom()),
    ).toEqual([])

    await host.bringToFront()
    await expect(host.locator('#hideBlind')).toHaveCount(0)
    await expect(host.locator('#hideBanner')).toContainText('1 of 1 still hidden')
    await expect(host.locator('.visitor-name:visible')).toHaveCount(0)
    await expect.poll(() => positionsOf(hostLog, guestId).at(-1)?.at > startedAt).toBeTruthy()
    const spot = () => positionsOf(hostLog, guestId).at(-1).pose
    await face(host, hostLog, spot())
    await host.screenshot({ path: '.cache/hide/room-seeking.png' })
    await host.keyboard.press('e')
    await expect(host.locator('#hideResult')).toContainText('found', { timeout: 30000 })
    await expect(guest.locator('#hideResult')).toContainText('found')
    await host.screenshot({ path: '.cache/hide/room-results.png' })

    // Afterwards everything is as it was.
    await expect(host.locator('#hideBanner')).toHaveCount(0, { timeout: 40000 })
    await host.keyboard.press('2')
    await expect.poll(() => lastPose(hostLog)?.mode).toBe(1)
    expect(errors).toEqual([])
    // Leave the panel on the tab the cleanup looks in.
    await click(host, 'Play together')
    await host.locator('.room-tabs button').filter({ hasText: 'People' }).click()
    await host.keyboard.press('Escape')
  } finally {
    await context.close()
  }
})
