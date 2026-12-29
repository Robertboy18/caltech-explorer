// The visitor's side of a tour: when to point the way, and when to stay out of it.
import { expect, test, vi } from 'vitest'
import { tourClient, destinationFor } from '../src/gameplay/tours/client'
import { approaches } from '../src/wayfinding/approaches'
import stops from '../src/gameplay/tours/stops.json'

const me = 2
const tour = (extra) => ({
  id: 1, leader: 1, stops: ['red-door', 'hall', 'ramo'], index: 0, paused: false,
  members: [1, me], here: [], ...extra,
})

function setup(kind = 'walk') {
  const nav = {
    active: null,
    get destination() {
      return this.active?.place
    },
    running: false,
    plan: vi.fn(async (place) => ({ place })),
    flight: vi.fn((place) => ({ place, flight: true })),
    start: vi.fn((path) => {
      nav.active = { place: path.place }
      nav.running = true
    }),
    stopFor: vi.fn((place) => {
      if (nav.active?.place === place) {
        nav.active = null
        nav.running = false
      }
    }),
  }
  const where = { kind, time: 0 }
  const send = vi.fn()
  const guide = tourClient({ send, navigation: nav, ready: () => where.kind, now: () => where.time })
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
  async function step(state = tour(), self = me) {
    guide.sync(state, self)
    guide.tick()
    await settle()
  }
  return { nav, where, send, guide, step, settle }
}

test('a destination walks to the same doors the room counts', () => {
  for (const key of ['red-door', 'hall', 'ramo', 'building-093', 'beckman'])
    expect(approaches(destinationFor(key))[0].position.map((v) => Math.round(v * 100) / 100)).toEqual(
      stops[key].at[0],
    )
})

test('a member on foot is pointed to the current stop', async () => {
  const { nav, step } = setup()
  await step()
  expect(nav.plan).toHaveBeenCalledWith(
    expect.objectContaining({ name: stops['red-door'].name }),
    false,
    expect.anything(),
  )
  expect(nav.start).toHaveBeenCalledWith(expect.anything(), true, { stay: true })
})

test('someone not along gets no line', async () => {
  const { nav, step, guide } = setup()
  await step(tour({ members: [1] }))
  expect(nav.plan).not.toHaveBeenCalled()
  expect(guide.view()).toMatchObject({ member: false, total: 3, name: stops['red-door'].name })
})

test('the next stop replaces the line, and arriving takes it down', async () => {
  const { nav, step } = setup('bike')
  await step()
  const first = nav.active.place
  await step(tour({ index: 1 }))
  expect(nav.stopFor).toHaveBeenCalledWith(first)
  expect(nav.plan).toHaveBeenLastCalledWith(
    expect.objectContaining({ name: 'Caltech Hall' }),
    true,
    expect.anything(),
  )
  await step(tour({ index: 1, here: [me] }))
  expect(nav.running).toBe(false)
  await step(tour({ index: 1, here: [] }))
  expect(nav.plan).toHaveBeenCalledTimes(2)
})

test('a route the visitor chose is left alone until it ends', async () => {
  const { nav, step, guide } = setup()
  nav.active = { place: { name: 'Their own walk' } }
  nav.running = true
  await step()
  expect(nav.plan).not.toHaveBeenCalled()
  nav.active = null
  nav.running = false
  await step()
  expect(nav.plan).toHaveBeenCalledTimes(1)
  expect(guide.view().following).toBe(true)
})

test('showing the route on request replaces their own', async () => {
  const { nav, step, guide, settle } = setup()
  nav.active = { place: { name: 'Their own walk' } }
  nav.running = true
  await step()
  guide.show()
  guide.tick()
  await settle()
  expect(nav.active.place.name).toBe(stops['red-door'].name)
})

test('closing the tour line does not bring it back before the next stop', async () => {
  const { nav, step } = setup()
  await step()
  nav.active = null
  nav.running = false
  await step()
  expect(nav.plan).toHaveBeenCalledTimes(1)
})

test('indoors, in a cart or in a match the line waits', async () => {
  const { nav, where, step } = setup(null)
  await step()
  expect(nav.plan).not.toHaveBeenCalled()
  where.kind = 'fly'
  await step()
  expect(nav.flight).toHaveBeenCalled()
  expect(nav.plan).not.toHaveBeenCalled()
})

test('a slow plan for an earlier stop is dropped', async () => {
  const { nav, step, guide, settle } = setup()
  let finish
  nav.plan.mockImplementationOnce((place) => new Promise((resolve) => (finish = () => resolve({ place }))))
  guide.sync(tour(), me)
  guide.tick()
  await step(tour({ index: 1 }))
  finish()
  await settle()
  expect(nav.start).toHaveBeenCalledTimes(1)
  expect(nav.active.place.name).toBe('Caltech Hall')
})

test('a plan that fails is tried again a little later', async () => {
  const { nav, where, step } = setup()
  nav.plan.mockImplementationOnce(async () => null)
  await step()
  expect(nav.start).not.toHaveBeenCalled()
  where.time = 2000
  await step()
  expect(nav.plan).toHaveBeenCalledTimes(1)
  where.time = 3100
  await step()
  expect(nav.start).toHaveBeenCalledTimes(1)
})

test('ending or leaving takes the line down', async () => {
  const { nav, step, guide } = setup()
  await step()
  await step(null)
  expect(nav.running).toBe(false)
  expect(guide.view()).toBeNull()
})

test('controls send tour commands', () => {
  const { send, guide } = setup()
  guide.sync(tour({ leader: me }), me)
  guide.join()
  guide.leave()
  guide.next()
  guide.back()
  guide.pause()
  guide.resume()
  guide.lead(1)
  guide.end()
  guide.create(['hall'])
  guide.create('caltech')
  expect(send.mock.calls.map(([m]) => m)).toEqual([
    { type: 'tour', action: 'join' },
    { type: 'tour', action: 'leave' },
    { type: 'tour', action: 'next' },
    { type: 'tour', action: 'back' },
    { type: 'tour', action: 'pause' },
    { type: 'tour', action: 'resume' },
    { type: 'tour', action: 'lead', id: 1 },
    { type: 'tour', action: 'end' },
    { type: 'tour', action: 'create', stops: ['hall'] },
    { type: 'tour', action: 'create', preset: 'caltech' },
  ])
})

test('asking for the line when it cannot start does not let it take over later', async () => {
  const { nav, where, step, guide, settle } = setup(null)
  await step()
  expect(guide.show()).toBe(false)
  nav.active = { place: { name: 'Their own walk' } }
  nav.running = true
  where.kind = 'walk'
  guide.tick()
  await settle()
  expect(nav.active.place.name).toBe('Their own walk')
})

test('after a failed request, a route chosen in the meantime wins', async () => {
  const { nav, where, step, guide, settle } = setup()
  await step(tour({ members: [1] }))
  guide.sync(tour(), me)
  nav.plan.mockImplementationOnce(async () => null)
  expect(guide.show()).toBe(true)
  guide.tick()
  await settle()
  nav.active = { place: { name: 'Their own walk' } }
  nav.running = true
  where.time = 4000
  guide.tick()
  await settle()
  expect(nav.active.place.name).toBe('Their own walk')
})

test('in a cart the line is a drive', async () => {
  const { nav, step } = setup('drive')
  await step()
  expect(nav.plan).toHaveBeenCalledWith(expect.anything(), false, expect.anything())
  expect(nav.start).toHaveBeenCalled()
})

test('a hidden card comes back on joining, and in another room', async () => {
  const { guide } = setup()
  guide.sync(tour({ members: [1] }), me)
  guide.dismiss()
  guide.join()
  expect(guide.view().dismissed).toBe(false)
  guide.dismiss()
  guide.clear(true)
  guide.sync(tour(), me)
  expect(guide.view().dismissed).toBe(true)
  guide.clear()
  guide.sync(tour(), me)
  expect(guide.view().dismissed).toBe(false)
})

test('a line asked for indoors replaces the trip that was running when they asked', async () => {
  const { nav, where, step, guide, settle } = setup()
  nav.active = { place: { name: 'Their own walk' } }
  nav.running = true
  await step()
  where.kind = null
  expect(guide.show()).toBe(false)
  where.kind = 'walk'
  guide.tick()
  await settle()
  expect(nav.active.place.name).toBe('Red Door Café · Hameetman Center')
})

test('a place chosen while the tour line was being found is kept', async () => {
  const { nav, step, guide, settle } = setup()
  await step(tour({ members: [1] }))
  guide.sync(tour(), me)
  let found
  nav.plan.mockImplementationOnce((place) => new Promise((resolve) => (found = () => resolve({ place }))))
  expect(guide.show()).toBe(true)
  guide.tick()
  nav.active = { place: { name: 'My own choice' } }
  nav.running = true
  found()
  await settle()
  expect(nav.active.place.name).toBe('My own choice')
})

test('after a race takes the tour line down it is drawn again', async () => {
  const { nav, step, guide, settle } = setup()
  await step()
  nav.active = null
  nav.running = false
  // The race's line stood where the tour's had.
  guide.again(true)
  guide.tick()
  await settle()
  expect(nav.plan).toHaveBeenCalledTimes(2)
  expect(nav.running).toBe(true)
})

test('after a race, a member who had reached the stop is led back to it', async () => {
  const { nav, step, guide, settle } = setup()
  await step()
  await step(tour({ here: [me] }))
  await step()
  guide.again(false)
  guide.tick()
  await settle()
  expect(nav.plan).toHaveBeenCalledTimes(2)
  expect(nav.running).toBe(true)
})

test('after a race, a line they had closed stays closed', async () => {
  const { nav, step, guide, settle } = setup()
  await step()
  nav.active = null
  nav.running = false
  guide.again(false)
  guide.tick()
  await settle()
  expect(nav.plan).toHaveBeenCalledTimes(1)
})

test('the guide moving on while a race line goes up is not lost', async () => {
  const { nav, step, guide, settle } = setup()
  await step()
  let found
  nav.plan.mockImplementationOnce((place) => new Promise((resolve) => (found = () => resolve({ place }))))
  guide.sync(tour({ index: 1 }), me)
  guide.tick()
  // The race's next gate gets there first.
  const gate = { place: { name: 'Gate 2', passing: true, race: true } }
  nav.active = gate
  nav.running = true
  found()
  await settle()
  expect(nav.active).toBe(gate)
  nav.active = null
  nav.running = false
  guide.tick()
  await settle()
  expect(nav.active.place.name).toBe('Caltech Hall')
})
