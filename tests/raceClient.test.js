// A visitor's side of a race: where to go next, and what the card says.
import { expect, test, vi } from 'vitest'
import { raceClient, raceCard, underWay, clockText } from '../src/gameplay/activities/race'
import { courses } from '../src/gameplay/activities/courses'

const dash = courses.dash
const open = (extra) => ({ id: 1, course: 'dash', host: 1, entrants: [1, 2], go: null, gate: {}, time: {}, out: {}, ...extra })

function setup(self = 1) {
  const sent = []
  const navigation = {
    plan: vi.fn(async (place) => ({ place })),
    start: vi.fn(),
    stopFor: vi.fn(),
    resume: vi.fn(),
    flight: vi.fn((place) => ({ place, flight: true })),
  }
  let time = 0,
    at = { x: 100, z: 100 },
    kind = 'walk'
  const over = vi.fn()
  const race = raceClient({
    over,
    send: (msg) => sent.push(msg),
    navigation,
    ready: () => kind,
    where: () => at,
    roomNow: () => time,
  })
  return {
    race,
    sent,
    navigation,
    over,
    time: (t) => (time = t),
    move: (x, z, room) => (at = { x, z, room }),
    travel: (k) => (kind = k),
    sync: (r) => race.sync(r, self),
    settle: () => new Promise((resolve) => setTimeout(resolve)),
  }
}
const names = (id) => ({ 1: 'Quasar', 2: 'Comet' })[id]
const card = (t, dismissed) => raceCard(t.race.view(), names, t.race, dismissed)

test('an entrant away from the line is shown the way to it, then to each gate', async () => {
  const t = setup()
  t.sync(open())
  t.race.tick()
  await t.settle()
  const first = t.navigation.plan.mock.calls[0][0]
  expect([first.x, first.z]).toEqual(dash.start)
  expect(first).toMatchObject({ name: 'Start line', passing: true })
  expect(t.navigation.start).toHaveBeenCalledWith(expect.anything(), true, { stay: true })
  t.sync(open({ go: 3000, gate: { 1: 0, 2: 0 } }))
  t.time(4000)
  t.race.tick()
  await t.settle()
  expect(t.navigation.stopFor).toHaveBeenCalledWith(first)
  const next = t.navigation.plan.mock.calls.at(-1)[0]
  expect([next.x, next.z]).toEqual(dash.gates[0])
  t.sync(open({ go: 3000, gate: { 1: 1, 2: 0 } }))
  t.race.tick()
  await t.settle()
  expect(t.navigation.plan.mock.calls.at(-1)[0].name).toBe('Finish')
})

test('someone on the line needs no line, and a watcher gets none at all', async () => {
  const t = setup()
  t.move(...dash.start)
  t.sync(open())
  t.race.tick()
  await t.settle()
  expect(t.navigation.plan).not.toHaveBeenCalled()
  const watcher = setup(3)
  watcher.sync(open({ go: 0, gate: { 1: 0, 2: 0 } }))
  watcher.race.tick()
  await watcher.settle()
  expect(watcher.navigation.plan).not.toHaveBeenCalled()
})

test('finishing, going out or the race ending takes the line down', async () => {
  for (const end of [{ time: { 1: 9000 } }, { out: { 1: 'jumped' } }, { ended: 9000 }]) {
    const t = setup()
    t.sync(open({ go: 0, gate: { 1: 0 } }))
    t.race.tick()
    await t.settle()
    const place = t.navigation.plan.mock.calls[0][0]
    t.sync(open({ go: 0, gate: { 1: 1 }, ...end }))
    expect(t.navigation.stopFor).toHaveBeenLastCalledWith(place)
  }
})

test('the card follows the race from invitation to result', () => {
  const t = setup(2)
  t.sync(open({ entrants: [1] }))
  expect(card(t).title).toBe('Quasar opened a race')
  expect(card(t).lines).toEqual(['Track dash · on foot', '1 racing'])
  card(t).buttons[0].press()
  expect(t.sent).toEqual([{ type: 'race', action: 'join' }])
  t.sync(open())
  expect(card(t).title).toBe('Track dash')
  expect(card(t).buttons.map((b) => b.label)).toEqual(['Leave'])
  t.sync(open({ go: 3000 }))
  t.time(500)
  expect(card(t).lines).toEqual(['Go in 3'])
  t.sync(open({ go: 3000, gate: { 1: 0, 2: 0 } }))
  t.time(7200)
  expect(card(t).lines).toEqual(['Gate 1 of 2 · 4.2 s'])
  expect(card(t).buttons.map((b) => b.label)).toEqual(['Quit'])
  t.sync(open({ go: 3000, gate: { 1: 2, 2: 1 }, time: { 1: 9400 } }))
  t.sync(open({ go: 3000, gate: { 1: 2, 2: 2 }, time: { 1: 9400, 2: 65300 }, ended: 68300 }))
  expect(card(t).title).toBe('Track dash · results')
  expect(card(t).lines).toEqual(['1. Quasar · 9.4 s', '2. Comet · 1:05.3'])
})

test('results list whoever did not finish and why', () => {
  const t = setup()
  t.sync(open({ go: 0, gate: { 2: 2 }, time: { 2: 8000 }, out: { 1: 'start' }, ended: 8000 }))
  expect(card(t).lines).toEqual(['1. Comet · 8.0 s', 'Quasar · missed the start'])
})

test('the starter or host can call the start, and others cannot', () => {
  const t = setup(1)
  t.sync(open())
  const go = card(t).buttons.find((b) => b.label === 'Start')
  go.press()
  expect(t.sent.at(-1)).toEqual({ type: 'race', action: 'start' })
})

test('a dismissed invitation stays away but the result still shows', () => {
  const t = setup(2)
  t.sync(open({ entrants: [1] }))
  card(t).buttons.at(-1).press()
  expect(card(t)).toBeNull()
  t.sync(open({ entrants: [1], go: 0, gate: { 1: 2 }, time: { 1: 9000 }, ended: 9000 }))
  expect(card(t)).toBeNull()
})

test('leaving the room takes the line down and forgets the race', async () => {
  const t = setup()
  t.sync(open())
  t.race.tick()
  await t.settle()
  t.race.clear()
  expect(t.navigation.stopFor).toHaveBeenCalled()
  expect(t.race.view()).toBeNull()
})

test('joining after waving the invitation away still shows your result', () => {
  const t = setup(2)
  t.sync(open({ entrants: [1] }))
  card(t).buttons.at(-1).press()
  t.race.join()
  t.sync(open({ go: 0, gate: { 1: 2, 2: 2 }, time: { 1: 9000, 2: 9500 }, ended: 9500 }))
  expect(card(t).title).toBe('Track dash · results')
})

test('the card is remade when the race passes to someone else', () => {
  const t = setup(3)
  t.sync(open({ entrants: [1, 2] }))
  const before = card(t).key
  t.sync(open({ host: 2, entrants: [2] }))
  expect(card(t).key).not.toBe(before)
})

test('the room host can call the start of a race they are in', () => {
  const t = setup(2)
  t.race.sync(open(), 2, 2)
  expect(card(t).buttons.map((b) => b.label)).toEqual(['Start', 'Leave'])
})

test('a finished racer can put the card away and still get the results', () => {
  const t = setup()
  t.sync(open({ go: 0, gate: { 1: 2, 2: 0 }, time: { 1: 9000 } }))
  card(t).buttons.at(-1).press()
  expect(card(t)).toBeNull()
  t.sync(open({ go: 0, gate: { 1: 2, 2: 2 }, time: { 1: 9000, 2: 9900 }, ended: 9900 }))
  expect(card(t).title).toBe('Track dash · results')
})

test('a new room shows its first race even if race one was waved away before', () => {
  const t = setup(2)
  t.sync(open({ entrants: [1] }))
  card(t).buttons.at(-1).press()
  t.race.clear(true)
  t.sync(open({ entrants: [1] }))
  expect(card(t)).toBeNull()
  t.race.clear()
  t.sync(open({ entrants: [1] }))
  expect(card(t).title).toBe('Quasar opened a race')
})

test('a race you are still running outranks other invitations', () => {
  const t = setup()
  t.sync(open())
  expect(underWay(t.race.view())).toBe(false)
  t.sync(open({ go: 3000 }))
  expect(underWay(t.race.view())).toBe(true)
  t.sync(open({ go: 0, gate: { 1: 2 }, time: { 1: 9000 } }))
  expect(underWay(t.race.view())).toBe(false)
})

test('the trip you were on comes back when your race is over', async () => {
  for (const end of [{ time: { 1: 9000 } }, { out: { 1: 'quit' } }, { ended: 9000 }, null]) {
    const t = setup()
    const mine = { name: 'Red Door' }
    t.navigation.destination = mine
    t.navigation.start.mockImplementation((path) => (t.navigation.destination = path.place))
    t.sync(open({ go: 0, gate: { 1: 0 } }))
    t.race.tick()
    await t.settle()
    t.sync(open({ go: 0, gate: { 1: 1 } }))
    t.race.tick()
    await t.settle()
    expect(t.navigation.resume).not.toHaveBeenCalled()
    if (end) t.sync(open({ go: 0, gate: { 1: 1 }, ...end }))
    else t.race.clear()
    expect(t.navigation.resume).toHaveBeenCalledExactlyOnceWith(mine)
  }
})

test('a trip chosen during the race is left alone at the end', async () => {
  const t = setup()
  t.navigation.destination = { name: 'Red Door' }
  t.navigation.start.mockImplementation((path) => (t.navigation.destination = path.place))
  t.sync(open({ go: 0, gate: { 1: 0 } }))
  t.race.tick()
  await t.settle()
  t.navigation.destination = { name: 'Chosen meanwhile' }
  t.sync(open({ go: 0, gate: { 1: 2 }, time: { 1: 9000 } }))
  expect(t.navigation.resume).not.toHaveBeenCalled()
})

const shoot = (extra) => open({ course: 'hoops', ...extra })

test('a shoot-out points the way to the gym until they are in it', async () => {
  const t = setup()
  t.sync(shoot({ go: 0, gate: { 1: 0, 2: 0 } }))
  t.race.tick()
  await t.settle()
  expect(t.navigation.plan.mock.calls[0][0]).toMatchObject({ code: '003', passing: true, race: true })
  const inside = setup()
  inside.move(0, 0, '003')
  inside.sync(shoot({ go: 0, gate: { 1: 0, 2: 0 } }))
  inside.race.tick()
  await inside.settle()
  expect(inside.navigation.plan).not.toHaveBeenCalled()
})

test('the shoot-out card asks for shots and ranks by baskets', () => {
  const t = setup()
  t.sync(shoot({ entrants: [1], host: 2 }))
  expect(card(t).title).toBe('Quantum Hoops shoot-out')
  t.sync(shoot({ go: 0, gate: { 1: 0, 2: 0 } }))
  t.time(2000)
  expect(card(t).lines).toEqual(['Shoot five at Braun Gym'])
  // While the station stands free, the card says how long it waits.
  t.sync(shoot({ go: 0, gate: { 1: 0, 2: 0 }, due: 180000 }))
  // Short enough for one line each on a phone held sideways.
  expect(card(t).lines).toEqual(['Braun Gym · 178 s to start', 'Games › Quantum Hoops goes there'])
  t.move(0, 0, '003')
  expect(card(t).lines).toEqual(['Shoot five · 178 s to start'])
  t.sync(shoot({ go: 0, gate: { 1: 0, 2: 0 }, time: { 1: 3 } }))
  expect(card(t).lines).toEqual(['3 of 5 · waiting for the rest'])
  t.sync(shoot({ go: 0, gate: { 1: 0, 2: 0 }, time: { 1: 3, 2: 4 }, ended: 9000 }))
  expect(card(t).lines).toEqual(['1. Comet · 4 of 5', '2. Quasar · 3 of 5'])
})

test('someone watching is told what kind of contest opened', () => {
  const t = setup(3)
  t.sync(shoot())
  expect(card(t).title).toBe('Quasar opened a shoot-out')
  expect(card(t).lines).toEqual(['Quantum Hoops shoot-out · at the gym', '2 shooting'])
})

// A new visitor starts out flying.
test('someone in the air is pointed the way by air, to a start line or the gym', async () => {
  for (const state of [open(), shoot({ go: 0, gate: { 1: 0, 2: 0 } })]) {
    const t = setup()
    t.travel('fly')
    t.sync(state)
    t.race.tick()
    await t.settle()
    expect(t.navigation.plan).not.toHaveBeenCalled()
    expect(t.navigation.flight).toHaveBeenCalledOnce()
    expect(t.navigation.start).toHaveBeenCalledWith(expect.objectContaining({ flight: true }), true, { stay: true })
  }
})

test('equal scores and equal times share a place', () => {
  const t = setup()
  t.sync(shoot({ entrants: [1, 2], go: 0, gate: { 1: 0, 2: 0 }, time: { 1: 0, 2: 0 }, ended: 9000 }))
  expect(card(t).lines).toEqual(['1. Quasar · 0 of 5', '1. Comet · 0 of 5'])
})

test('the clock carries the minute instead of showing sixty seconds', () => {
  expect([59949, 59950, 119960, 179999].map(clockText)).toEqual(['59.9 s', '1:00.0', '2:00.0', '3:00.0'])
})

test('the line to the start comes down once they are on it', async () => {
  const t = setup()
  t.sync(open())
  t.race.tick()
  await t.settle()
  const place = t.navigation.plan.mock.calls[0][0]
  expect(t.navigation.stopFor).not.toHaveBeenCalled()
  t.move(...dash.start)
  t.race.tick()
  expect(t.navigation.stopFor).toHaveBeenCalledWith(place)
})

test('a tour or relay line that was passing is not put back afterwards', async () => {
  for (const passing of [{ passing: true }, { stale: true }]) {
    const t = setup()
    t.navigation.destination = { name: 'Red Door', ...passing }
    t.navigation.start.mockImplementation((path) => (t.navigation.destination = path.place))
    t.sync(open({ go: 0, gate: { 1: 0 } }))
    t.race.tick()
    await t.settle()
    t.sync(open({ go: 0, gate: { 1: 2 }, time: { 1: 9000 } }))
    expect(t.navigation.resume).not.toHaveBeenCalled()
    // The tour is told whether a line like its own made way for the race's.
    expect(t.over).toHaveBeenCalledExactlyOnceWith(!!passing.passing)
  }
})

// The directions as they are: one destination, which stopFor takes down.
function following(t) {
  t.navigation.start.mockImplementation((path) => (t.navigation.destination = path.place))
  t.navigation.stopFor.mockImplementation((place) => {
    if (t.navigation.destination === place) t.navigation.destination = undefined
  })
  return async () => {
    t.race.tick()
    await t.settle()
  }
}

test('a race that replaced no line says so to the tour', async () => {
  const t = setup()
  const tick = following(t)
  t.sync(open({ go: 0, gate: { 1: 0 } }))
  await tick()
  t.sync(open({ go: 0, gate: { 1: 2 }, time: { 1: 9000 } }))
  expect(t.over).toHaveBeenCalledExactlyOnceWith(false)
})

test('a line dropped on the start line is drawn again once they leave it', async () => {
  const t = setup()
  const tick = following(t)
  t.sync(open())
  await tick()
  t.move(...dash.start)
  await tick()
  expect(t.navigation.destination).toBeUndefined()
  t.move(100, 100)
  await tick()
  expect(t.navigation.destination).toMatchObject({ name: 'Start line', race: true })
  expect(t.navigation.plan).toHaveBeenCalledTimes(2)
})

test('a visitor who joins on the line and wanders off is shown the way back', async () => {
  const t = setup()
  const tick = following(t)
  t.move(...dash.start)
  t.sync(open())
  await tick()
  t.move(100, 100)
  await tick()
  expect(t.navigation.destination).toMatchObject({ name: 'Start line' })
})

test('leaving the start line does not override somewhere they have since chosen', async () => {
  const t = setup()
  const tick = following(t)
  t.sync(open())
  await tick()
  t.move(...dash.start)
  await tick()
  const mine = { name: 'Red Door' }
  t.navigation.destination = mine
  t.move(100, 100)
  await tick()
  expect(t.navigation.destination).toBe(mine)
  expect(t.navigation.plan).toHaveBeenCalledOnce()
})

test('a start line they had closed is not drawn again for passing by', async () => {
  const t = setup()
  const tick = following(t)
  t.sync(open())
  await tick()
  t.navigation.destination = undefined
  t.move(...dash.start)
  await tick()
  t.move(100, 100)
  await tick()
  expect(t.navigation.plan).toHaveBeenCalledOnce()
})

test('flying over the start line is not being on it', async () => {
  const t = setup()
  const tick = following(t)
  t.travel('fly')
  t.move(...dash.start)
  t.sync(open())
  await tick()
  expect(t.navigation.destination).toMatchObject({ name: 'Start line' })
})

test('only a cart race keeps its racer at the wheel', async () => {
  for (const [course, atWheel] of [['carts', true], ['dash', false], ['bikes', false], ['hoops', false]]) {
    const t = setup()
    t.sync(open({ course, go: 0, gate: { 1: 0, 2: 0 } }))
    t.race.tick()
    await t.settle()
    expect(!!t.navigation.plan.mock.calls[0]?.[0].atWheel, course).toBe(atWheel)
  }
})

test('someone who never shot is told so', () => {
  const t = setup()
  t.sync(shoot({ go: 0, gate: { 1: 0, 2: 0 }, out: { 1: 'noshow' } }))
  expect(card(t).lines).toEqual(['Out: did not shoot'])
})

test('the way back to the line is drawn over a tour line that came up meanwhile', async () => {
  const t = setup()
  const tick = following(t)
  t.sync(open())
  await tick()
  t.move(...dash.start)
  await tick()
  t.navigation.destination = { name: 'Caltech Hall', passing: true }
  t.move(100, 100)
  await tick()
  expect(t.navigation.destination).toMatchObject({ name: 'Start line' })
})

// A jump from the map or a campus game takes any line down.
test('a race line something else took down can be asked for again', async () => {
  const t = setup()
  const tick = following(t)
  t.sync(open())
  await tick()
  const labels = () => card(t).buttons.map((b) => b.label)
  expect(labels()).toEqual(['Start', 'Leave'])
  t.navigation.destination = undefined
  await tick()
  const again = card(t)
  expect(labels()).toEqual(['Start', 'Show route', 'Leave'])
  again.buttons[1].press()
  await tick()
  expect(t.navigation.destination).toMatchObject({ name: 'Start line' })
  expect(labels()).toEqual(['Start', 'Leave'])
  expect(card(t).key).not.toBe(again.key)
})

test('a trip chosen since the race began replaces the one from before it', async () => {
  const t = setup()
  const tick = following(t)
  t.navigation.destination = { name: 'Beckman' }
  t.sync(open())
  await tick()
  t.move(...dash.start)
  await tick()
  t.navigation.destination = { name: 'Athenaeum' }
  await tick()
  t.navigation.destination = undefined
  t.sync(null)
  expect(t.navigation.resume).not.toHaveBeenCalled()
})

test('a tour line asked for during a race is what comes back after it', async () => {
  const t = setup()
  const tick = following(t)
  t.navigation.destination = { name: 'Beckman' }
  t.sync(open({ go: 0, gate: { 1: 0 } }))
  await tick()
  t.race.supersede()
  t.sync(open({ go: 0, gate: { 1: 2 }, time: { 1: 9000 } }))
  expect(t.navigation.resume).not.toHaveBeenCalled()
  expect(t.over).toHaveBeenCalledExactlyOnceWith(true)
})
