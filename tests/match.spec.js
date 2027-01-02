// A solo match from the first press to the way back to the campus. The parts
// that would take minutes (a goal, a ball out of play, the clock running down)
// are set up in the match the page keeps for a reload, and carried on from there.
import { expect, test } from '@playwright/test'

// Walking, just south of the North Field ball and facing north up the pitch.
const atBall = '/#at=-99.4,334.4,0.00,0.00,1.8,0'
const minute = 3600

async function loaded(page) {
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 180000 })
}

async function open(page, errors) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'low')
    const made = localStorage.getItem('test.match')
    if (!made) return
    sessionStorage.setItem('caltech.match', made)
    localStorage.removeItem('test.match')
  })
  await page.goto(atBall)
  await loaded(page)
  await expect(page.locator('#interact')).toHaveText('Kick the ball')
}

/** The match as it stands: leaving the page is what saves it at once. */
const kept = (page) => page.evaluate(() => {
  dispatchEvent(new Event('pagehide'))
  return JSON.parse(sessionStorage.getItem('caltech.match') ?? 'null')?.state ?? null
})

/** Reload into a situation made from the match being played, and resume it. */
async function carryOn(page, make) {
  const state = make(await kept(page))
  await page.evaluate((text) => localStorage.setItem('test.match', text),
    JSON.stringify({ v: state.v, state, at: Date.now() }))
  await page.reload()
  await loaded(page)
  await page.locator('#matchCard').getByRole('button', { name: 'Resume match' }).click()
  await expect(page.locator('#matchBoard')).toBeVisible()
}

/** Open play, everyone standing where `places` puts them by slot. */
function situation(state, places, more) {
  const players = state.players.map((p) => ({
    ...p, ...places[p.slot], du: 0, dv: 0, think: null, dive: null, lunge: null, buffered: null,
    cool: 0, noKick: 0, noClaim: 0, stun: 0,
  }))
  return {
    ...state, phase: 'live', until: 0, restart: null, taken: null, owner: -1, hands: false,
    contest: null, rush: null, players, ...more,
  }
}

const still = (u, v, h = 0.17) => ({ u, v, h, du: 0, dv: 0, dh: 0 })
// Slot 1 is mine. Team 0 keeps the goal at the negative end in the first half.
const spread = {
  0: { u: -17, v: 0 }, 1: { u: -5, v: -5, fu: 1, fv: 0 }, 2: { u: -9, v: 7 },
  3: { u: 17, v: 0 }, 4: { u: 9, v: -8 }, 5: { u: 9, v: 8 },
}
const theirs = (state) => [{ slot: 4, team: 1, kind: 'pass', tick: state.tick }]

test('plays a short match from kick off to full time and hands the campus back', async ({ page }) => {
  const errors = []
  await open(page, errors)
  const board = page.locator('#matchBoard'), spoken = page.locator('#matchSpoken')
  const restart = page.locator('#matchRestart')
  const phase = async () => (await kept(page))?.phase

  await test.step('set up from the field and kick off', async () => {
    await page.keyboard.press('g')
    const card = page.getByRole('dialog', { name: 'Soccer match' })
    await expect(card).toBeVisible()
    await card.getByRole('combobox').selectOption('1')
    await card.getByRole('button', { name: 'Kick off' }).click()
    await expect(board).toBeVisible()
    await expect(page.locator('#modes')).toBeHidden()
    await expect(page.locator('#score')).toBeHidden()
    await expect(spoken).toContainText('Get ready')
    await expect(restart).toContainText('Your kick off')
  })

  await test.step('the keys that would leave the match do nothing', async () => {
    for (const key of ['2', 'p']) await page.keyboard.press(key)
    await expect(board).toBeVisible()
    await expect(page.locator('body')).toHaveClass(/match-on/)
    await expect(page.locator('body')).not.toHaveClass(/photo/)
  })

  await test.step('pass', async () => {
    await expect.poll(async () => {
      await page.keyboard.press('f')
      return phase()
    }).toBe('live')
  })

  await test.step('run with the arrows, no faster on a diagonal', async () => {
    const before = (await kept(page)).players[1]
    await page.keyboard.down('Shift')
    await page.keyboard.down('ArrowDown')
    await page.keyboard.down('ArrowLeft')
    await expect.poll(async () => (await kept(page)).players[1].u).toBeLessThan(before.u - 2)
    const me = (await kept(page)).players[1]
    expect(Math.hypot(me.du, me.dv)).toBeLessThan(8.5)
    for (const key of ['ArrowLeft', 'ArrowDown', 'Shift']) await page.keyboard.up(key)
  })

  await test.step('shoot and score', async () => {
    await carryOn(page, (s) => situation(s, {
      ...spread, 1: { u: 12, v: 0, fu: 1, fv: 0 }, 3: { u: 14, v: -11 },
    }, { owner: 1, ownedAt: s.tick, ball: still(12.6, 0) }))
    await page.keyboard.down('Space')
    await expect(page.getByRole('progressbar', { name: 'Kick power' }))
      .toHaveAttribute('aria-valuenow', /^([5-9]\d|100)$/)
    await page.keyboard.up('Space')
    await expect(spoken).toContainText('GOAL!. You')
    await expect(board).toContainText('1 – 0')
  })

  await test.step('concede', async () => {
    await carryOn(page, (s) => situation(s, { ...spread, 0: { u: -16, v: 10 } }, {
      ball: { ...still(-14, -0.5), du: -18 }, touches: theirs(s),
    }))
    await expect(spoken).toContainText('GOAL!. Navy')
    await expect(board).toContainText('1 – 1')
    await expect(restart).toContainText('Your kick off')
  })

  await test.step('take a throw-in', async () => {
    await carryOn(page, (s) => situation(s, { ...spread, 1: { u: 2, v: 6 } }, {
      ball: { ...still(3, 11), dv: 8 }, touches: theirs(s),
    }))
    await expect(restart).toContainText('Your throw-in')
    await expect.poll(async () => {
      await page.keyboard.press('Space')
      return phase()
    }).toBe('live')
  })

  await test.step('take a corner', async () => {
    await carryOn(page, (s) => situation(s, { ...spread, 1: { u: 10, v: 4 }, 3: { u: 17, v: -8 } }, {
      ball: { ...still(17, 8), du: 9 }, touches: theirs(s),
    }))
    await expect(restart).toContainText('Your corner')
    await expect.poll(async () => {
      await page.keyboard.press('r')
      return phase()
    }).toBe('live')
  })

  await test.step('pause, and look through the other camera', async () => {
    await page.keyboard.press('Escape')
    const menu = page.getByRole('dialog', { name: 'Match menu' })
    await expect(menu).toContainText('Paused')
    const { tick } = await kept(page)
    await page.waitForTimeout(500)
    expect((await kept(page)).tick).toBe(tick)
    await menu.getByRole('button', { name: 'Resume' }).click()
    await expect(menu).toBeHidden()
    const camera = page.getByRole('button', { name: 'Camera: follow view' })
    await page.keyboard.press('v')
    await expect(camera).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('v')
    await expect(camera).toHaveAttribute('aria-pressed', 'false')
  })

  await test.step('half time swaps the ends and keeps the keepers home', async () => {
    await carryOn(page, (s) => situation(s, spread, {
      period: 1, played: minute - 30, added: 0, ball: still(0, 3),
    }))
    await expect(spoken).toContainText('Half time')
    await expect(board).toContainText('2nd')
    await expect.poll(phase, { timeout: 60000 }).toBe('live')
    const s = await kept(page)
    expect(s.sides).toEqual([-1, 1])
    for (const keeper of [0, 3])
      expect(Math.abs(s.players[keeper].u + s.sides[s.players[keeper].team] * 18)).toBeLessThan(5)
  })

  await test.step('full time, then play again', async () => {
    await carryOn(page, (s) => situation(s, spread, {
      period: 2, played: minute - 30, added: 0, score: [2, 1], ball: still(0, 3),
    }))
    const over = page.getByRole('dialog', { name: 'Full time' })
    await expect(over).toContainText('You win!')
    await expect(over).toContainText('Orange 2 – 1 Navy')
    expect(await kept(page)).toBeNull()
    await over.getByRole('button', { name: 'Play again' }).click()
    await expect(over).toBeHidden()
    await expect(board).toContainText('0 – 0')
    await expect(spoken).toContainText('Get ready')
  })

  await test.step('quit, with the campus as it was', async () => {
    await page.getByRole('button', { name: 'Match menu' }).click()
    await page.getByRole('dialog', { name: 'Match menu' }).getByRole('button', { name: 'Quit match' }).click()
    await expect(board).toHaveCount(0)
    await expect(page.locator('body')).not.toHaveClass(/match-on/)
    for (const id of ['#modes', '#actions', '#mini', '#score', '#compass'])
      await expect(page.locator(id)).toBeVisible()
    expect(await kept(page)).toBeNull()

    // Walking and turning are the campus ones again.
    const place = () => page.evaluate(() => {
      dispatchEvent(new Event('pagehide'))
      return sessionStorage.getItem('caltech.place')
    })
    const before = await place()
    await page.keyboard.down('ArrowLeft')
    await expect.poll(place).not.toBe(before)
    await page.keyboard.up('ArrowLeft')

    // And so is the kickaround. A new address moves the visitor to the ball.
    await page.goto(atBall.replace('334.4', '334.5'))
    await expect(page.locator('#interact')).toHaveText('Kick the ball')
    await page.keyboard.down('Space')
    await expect(page.getByRole('progressbar', { name: 'Kick power' }))
      .toHaveAttribute('aria-valuenow', '100')
    await page.keyboard.up('Space')
    await expect(page.locator('#goalBanner')).toContainText('GOAL!', { timeout: 30000 })
  })

  expect(errors).toEqual([])
})
