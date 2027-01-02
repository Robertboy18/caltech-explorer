import { visits, data, ui } from './visitFixture'
import { expect, test, vi } from 'vitest'
import { places } from '../src/map/places'
import { nearby, catalog, entryVisit } from '../src/interiors/interiors'
import { hasInterior } from '../src/map/photoCatalog'
import { approaches } from '../src/wayfinding/approaches'

const door = { x: 69.5, z: 107.25, yaw: Math.PI, pitch: 0 }

function visitPoint(pose, { mode = 0, running = false, cartAction, stops = visits, arrival } = {}) {
  const p = { yaw: 0, pitch: 0, ...pose }
  const games = { running, open: vi.fn() }
  const campus = places(p, { stop() {} }, cartAction, { ...data, visits: stops }, vi.fn(), {})
  const card = campus.update(games, mode, false, arrival)
  return { p, games, campus, card, button: ui.$('#interact') }
}

test('the bronze Guggenheim door enters #045 and walking out returns to it', () => {
  expect(nearby(catalog(data.roomFootprints, visits), door)?.code).toBe('045')
  const { p, games, campus, button } = visitPoint(door)

  expect(button.textContent).toMatch(/^Enter /)
  campus.interact()
  expect(games.open).not.toHaveBeenCalled()
  expect(campus.location()?.code).toBe('045')

  for (let step = 0; step < 100 && campus.inside; step++) {
    campus.walk(0, 0.25)
    campus.update(games, 0, true)
  }
  expect(campus.inside).toBe(false)
  expect(p).toMatchObject(door)
})

test('the GALCIT rocket test stays available in the courtyard', () => {
  const { games, campus, button } = visitPoint({ x: 70, z: 97, yaw: 0, pitch: 0 })

  expect(button.textContent).toBe('GALCIT rocket test')
  campus.interact()
  expect(games.open).toHaveBeenCalledWith(3)
})

const northOf033W = { x: -100.25, z: 125.25 }

test.each([
  ['033W', -100.25, 125.25],
  ['079', 99.75, -28.25],
  ['081', 99.75, -77.75],
  ['038', 6, 125.75],
])('the exterior landing of #%s selects its own card without a prompt', (code, x, z) => {
  const { card, campus, games, button } = visitPoint({ x, z })

  expect(card?.code).toBe(code)
  expect(visits).toContain(card)
  expect(campus.forPlace(card, true)).toBeUndefined()
  expect(button.hidden).toBe(true)
  expect(button.textContent).toBe('')
  campus.interact()
  expect(campus.inside).toBe(false)
  expect(games.open).not.toHaveBeenCalled()
})

test('every exterior-only landing returns its exact directory visit', () => {
  const rooms = catalog(data.roomFootprints, visits)
  const stops = visits.flatMap(visit => {
    const room = rooms.find(room => entryVisit(visits, room) === visit)
    if (!room || hasInterior(room)) return []
    return approaches(visit).filter(goal => goal.entry).map(({ position: [x, z] }) => ({ visit, x, z }))
  })
  expect(stops).toHaveLength(49)
  // All three former East Bridge stops remain covered. Only the
  // entrance under the inscription opens the public lecture hall.
  const east = visits.find(v => v.code === '033E')
  const bridge = approaches(east).filter(goal => goal.entry)
  expect(bridge).toHaveLength(3)
  for (const { name, position: [x, z] } of bridge) {
    const {card, button} = visitPoint({x, z})
    expect(card).toBe(east)
    expect(button.hidden).toBe(name !== 'East entrance')
    if (name === 'East entrance') expect(button.textContent).toContain('Feynman')
  }
  expect(stops.filter(({visit})=>visit.code==='038').map(({x,z})=>[x,z]))
    .toEqual([[28.75,138.75],[6,125.75]])

  const { p, campus, games, button } = visitPoint(stops[0])
  const wrong = stops.filter(({ visit, x, z }) => {
    Object.assign(p, { x, z })
    return campus.update(games, 0, false) !== visit || !button.hidden
  })
  expect(wrong.map(({ visit, x, z }) => [visit.code, x, z])).toEqual([])
})

test('an exterior landing card ends 0.75 m from the landing', () => {
  const { x, z } = northOf033W
  expect(visitPoint({ x: x + 0.7, z }).card?.code).toBe('033W')
  expect(visitPoint({ x: x + 0.8, z }).card).toBeUndefined()
})

test('flying, riding and a running game ignore exterior landings', () => {
  expect(visitPoint(northOf033W, { mode: 1 }).card).toBeUndefined()
  expect(visitPoint(northOf033W, { mode: 2 }).card).toBeUndefined()
  expect(visitPoint(northOf033W, { running: true }).card).toBeUndefined()
})

test('a nearby cart keeps its prompt at an exterior landing', () => {
  const ride = vi.fn()
  const { card, campus, button } = visitPoint(northOf033W, { cartAction: () => ['Drive cart', ride] })

  expect(card).toBeUndefined()
  expect(button.textContent).toBe('Drive cart')
  campus.interact()
  expect(ride).toHaveBeenCalledOnce()
})

test('an explicit visit takes priority over an exterior landing', () => {
  // Stage the Guggenheim stop on the landing so both could claim the card.
  const stops = visits.map(visit => visit.code === '045'
    ? { ...visit, walk: [northOf033W.x, northOf033W.z] } : visit)
  const room = catalog(data.roomFootprints, stops).find(room => room.code === '045')
  const arrival = entryVisit(stops, room)
  const { card, button } = visitPoint(northOf033W, { stops, arrival })

  expect(card).toBe(arrival)
  expect(button.textContent).toMatch(/^Enter /)
})

test('enterable doors, named portals and activities keep their own results', () => {
  const guggenheim = visitPoint(door)
  expect(guggenheim.card?.code).toBe('045')
  expect(guggenheim.button.textContent).toMatch(/^Enter /)
  expect(visitPoint({ x: 130.2, z: 23.95 }).card).toBe('051')
  expect(visitPoint({ x: 70, z: 97 }).card).toBeUndefined()
})

test('the Broad Receiving walk ends at its own exterior across the walking arrival radius', () => {
  const arrival = visits.find(v => v.code === '096R')
  const [x, z] = arrival.walk
  for (const offset of [0, .6, .9, 1.34]) {
    const { button, campus } = visitPoint({x:x+offset,z}, {arrival})
    expect(button.hidden, 'offset '+offset).toBe(true)
    campus.interact()
    expect(campus.inside).toBe(false)
  }
  // Leave the Free Walk and Café interaction alone beyond the chosen viewpoint.
  expect(visitPoint({x:x+1.4,z}, {arrival}).button.textContent).toMatch(/Broad Café/)
  expect(visitPoint({x:x+.9,z}).button.textContent).toMatch(/Broad Café/)
})

test.each(['033W', '033E', '034', '038'])(
  'a walking arrival one metre short of #%s does not offer the opposite hall',
  code => {
    const place = visits.find(v => v.code === code)
    const goal = approaches(place).find(q => q.name === (code === '038' ? 'East entrance' : 'North entrance'))
    const [x, z] = goal.position
    const { campus, button, games } = visitPoint({ x: x - Math.sin(goal.face), z: z + Math.cos(goal.face) })
    const ordinary = button.textContent
    expect(campus.update(games, 0, false, null, place)).toBe(place)
    expect(button.hidden).toBe(true)
    campus.interact()
    expect(campus.inside).toBe(false)
    campus.update(games, 0, false)
    expect(button.textContent).toBe(ordinary)
  },
)
