import { stubRoomCanvas } from './roomCanvas'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { places } from '../src/places'
import { nearby, catalog } from '../src/interiors'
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

function visitPoint(pose) {
  const p = { ...pose }
  const games = { running: false, open: vi.fn() }
  const campus = places(p, { stop() {} }, undefined, { ...data, visits }, vi.fn(), {})
  campus.update(games, 0, false)
  return { p, games, campus, button: ui.$('#interact') }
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
