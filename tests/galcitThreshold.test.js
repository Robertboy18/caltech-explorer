import { stubRoomCanvas } from './roomCanvas'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { places } from '../src/places'
import { nearby, catalog, entryVisit } from '../src/interiors'
import { hasInterior } from '../src/photoCatalog'
import { approaches } from '../src/wayfinding/approaches'
import { broadSite } from '../src/broadCafe'
import { placeBuilding } from '../src/foundations'
import { waterEdges } from '../src/water'
import { directory } from '../src/directory'
import { grid } from './terrainFixture'

const ui = vi.hoisted(() => {
  const elements = new Map()
  const element = () => ({
    classList: { toggle() {} },
    querySelector: () => element(),
    setAttribute() {},
    removeAttribute() {},
    replaceChildren() {},
  })
  return {
    elements,
    $: (selector) => {
      if (!elements.has(selector)) elements.set(selector, element())
      return elements.get(selector)
    },
  }
})
vi.mock('../src/ui', () => ({ $: ui.$, modal: vi.fn(), dialog: { open: false, close() {} } }))
// Outdoor window views need a renderer and play no part in doorway prompts.
vi.mock('../src/cafeView', async (original) => ({
  ...(await original()),
  cafeView: () => ({ evict() {} }),
  courtyardView: () => () => {},
  windowDelay: () => 0,
}))
vi.mock('../src/hallView', () => ({
  hallView: () => ({}),
  diningView: () => ({}),
  loungeView: () => ({}),
  libraryView: () => ({}),
}))
vi.mock('../src/cahillLobby', async (original) => ({
  ...(await original()),
  cahillWindows: () => ({ evict() {} }),
}))

const data = structuredClone(raw)
broadSite(data)
for (const b of data.buildings) placeBuilding(b, grid.elevation)
const visits = directory(points, data.buildings, waterEdges(data))
const door = { x: 69.5, z: 107.25, yaw: Math.PI, pitch: 0 }

beforeEach(() => {
  ui.elements.clear()
  stubRoomCanvas()
  document.body = { classList: { add() {}, remove() {} } }
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 720)
})
afterEach(() => vi.unstubAllGlobals())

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
  expect(stops).toHaveLength(51)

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
