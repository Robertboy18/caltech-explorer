import { toPitch, toWorld } from '../src/gameplay/soccer.js'
import { court } from '../src/match/court.js'
import { expect, test } from './roomTest.js'

const field = court(0, 3)
const click = (page, name) => page.getByRole('button', { name, exact: true }).click()

/** A campus view standing at court metres on North Field, facing its far goal. */
function view(u, v) {
  const [x, z] = toWorld(0, u, v)
  const [ux, uz] = toWorld(0, u + 1, v)
  const yaw = Math.atan2(ux - x, -(uz - z))
  return `#at=${x.toFixed(2)},${z.toFixed(2)},${yaw.toFixed(2)},0.00,1.8,0`
}

// What each screen hears of the room's match, and where its player is.
async function visitor(page, url, errors) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value) => { window.invite = value } },
    })
    window.heard = { record: null, frame: null, frames: 0, moved: null, notices: [] }
    const Socket = WebSocket
    window.WebSocket = class extends Socket {
      constructor(...args) {
        super(...args)
        if (!this.url.includes('/_room/')) return
        this.addEventListener('message', (e) => {
          if (e.data === 'pong') return
          const message = JSON.parse(e.data)
          const world = message.type === 'state' ? message.world : message.changes
          if (world && 'football' in world) window.heard.record = world.football
          if (message.type === 'joined') window.heard.id = String(message.id)
          if (message.type === 'notice') window.heard.notices.push(message.text)
          if (message.type === 'match') {
            window.heard.frame = message
            window.heard.frames++
          }
        })
      }
      send(data) {
        if (typeof data === 'string' && data.startsWith('{')) {
          const message = JSON.parse(data)
          if (message.type === 'move') window.heard.moved = message.pose
        }
        super.send(data)
      }
    }
  })
  await page.goto(url)
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 90000 })
}

const heard = (page) => page.evaluate(() => window.heard)
const seated = async (page) => {
  const { record, id } = await heard(page)
  return Boolean(record?.roster.some((r) => r.id === id))
}
// Where the player last told the room they are, in court metres.
const courtSpot = async (page) => {
  const { moved } = await heard(page)
  return moved ? toPitch(0, moved.x, moved.z) : [Infinity, Infinity]
}
const onCourt = async (page) => {
  const [u, v] = await courtSpot(page)
  return Math.abs(u) <= field.halfLength + 1 && Math.abs(v) <= field.halfWidth + 1
}
const score = (page) => page.locator('#matchBoard strong')

async function room(a, browser, errors, startA, startB) {
  const context = await browser.newContext()
  const b = await context.newPage()
  await visitor(a, '/' + startA, errors)
  await click(a, 'Play together')
  await click(a, 'Create private room')
  await click(a, 'Copy invitation')
  const invite = await a.evaluate(() => window.invite)
  await click(a, 'Close')
  await visitor(b, invite, errors)
  await click(b, 'Join room')
  await click(b, 'Close')
  if (startB) await b.evaluate((hash) => { location.hash = hash }, startB)
  return { b, context }
}

async function invite(page) {
  await page.keyboard.press('g')
  await expect(page.getByRole('button', { name: 'Invite the room', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Play solo/ })).toBeVisible()
  await click(page, 'Invite the room')
}

test('a match: invite, join by standing near, one score, and a CPU for a leaver', async ({ page: a, browser }) => {
  const errors = []
  // A by the court's side; B a few metres from the other touchline.
  const { b, context } = await room(a, browser, errors,
    view(-4, field.halfWidth + 6), view(4, -field.halfWidth - 6))
  try {
    await a.evaluate((hash) => { location.hash = hash }, view(-4, field.halfWidth + 6))
    await invite(a)
    await expect.poll(() => seated(a)).toBe(true)
    await expect(a.locator('#matchInvite')).toContainText('Kick off in')
    await expect(b.locator('#matchInvite')).toContainText('started 3 a side on North Field')
    // B stands near, so is counted in without pressing anything.
    await expect(b.locator('#matchInvite')).toContainText('Joining in')
    await expect.poll(() => seated(b), { timeout: 30000 }).toBe(true)
    for (const page of [a, b]) await expect.poll(() => onCourt(page)).toBe(true)
    await click(a, 'Start now')
    for (const page of [a, b]) {
      await expect.poll(async () => (await heard(page)).record?.phase).toBe('playing')
      await expect(score(page)).toHaveText(/^\d – \d$/)
      await expect.poll(async () => (await heard(page)).frames).toBeGreaterThan(20)
    }
    // Both read the same score.
    await expect.poll(async () => (await score(a).textContent()) === (await score(b).textContent())).toBe(true)
    expect((await heard(a)).record.roster.map((r) => r.team).sort()).toEqual([0, 1])
    // B leaves by the menu, and a CPU plays on in that place.
    await b.keyboard.press('Escape')
    await click(b, 'Leave match')
    await expect.poll(() => seated(b)).toBe(false)
    await expect.poll(async () => (await heard(a)).record.roster.length).toBe(1)
    await expect.poll(async () => (await heard(a)).frame.players.filter((p) => p[7] !== null).length).toBe(1)
    expect((await heard(a)).record.phase).toBe('playing')
    await expect(b.locator('#matchBoard')).toHaveCount(0)
    await expect(b.locator('#matchInvite')).toContainText('North Field')
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})

test('Join from across the campus, in flight, lands on the court', async ({ page: a, browser }) => {
  const errors = []
  const { b, context } = await room(a, browser, errors, view(-4, field.halfWidth + 6))
  try {
    await a.evaluate((hash) => { location.hash = hash }, view(-4, field.halfWidth + 6))
    // B is aloft, far away.
    await b.evaluate(() => { location.hash = '#at=0.00,0.00,0.00,-0.40,60,1' })
    await invite(a)
    await expect(b.locator('#matchInvite')).toContainText('North Field')
    await expect(b.locator('#matchInvite')).not.toContainText('Joining in')
    await click(b, 'Join')
    await expect.poll(() => seated(b)).toBe(true)
    await expect.poll(() => onCourt(b)).toBe(true)
    expect((await heard(b)).moved.mode).toBe(0)
    await expect(b.locator('#matchBoard')).toBeVisible()
    await expect(score(a)).toHaveText(await score(b).textContent())
    // The organiser can call it off, and it goes from both screens.
    await click(a, 'Cancel')
    for (const page of [a, b]) {
      await expect.poll(async () => (await heard(page)).record).toBe(null)
      await expect(page.locator('#matchBoard')).toHaveCount(0)
    }
    expect((await heard(b)).notices).toEqual([])
    expect(errors).toEqual([])
  } finally {
    await context.close()
  }
})
