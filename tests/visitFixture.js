import { afterEach, beforeEach, vi } from 'vitest'
import { stubRoomCanvas } from './roomCanvas'
import raw from '../public/data/campus.json'
import points from '../public/data/landmarks.json'
import { broadSite } from '../src/world/broad/broadCafe'
import { placeBuilding } from '../src/world/kit/foundations'
import { waterEdges } from '../src/gameplay/water'
import { directory } from '../src/map/directory'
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
vi.mock('../src/app/ui', () => ({ $: ui.$, modal: vi.fn(), dialog: { open: false, close() {} } }))
// Outdoor window views need a renderer and play no part in doorway prompts.
vi.mock('../src/interiors/cafeView', async (original) => ({
  ...(await original()),
  cafeView: () => ({ evict() {} }),
  courtyardView: () => () => {},
  windowDelay: () => 0,
}))
vi.mock('../src/interiors/hallView', () => ({
  hallView: () => ({}),
  techView: () => ({}),
  diningView: () => ({}),
  loungeView: () => ({}),
  libraryView: () => ({}),
}))
vi.mock('../src/world/cahill/cahillLobby', async (original) => {
  const lobby = await original()
  return {
    ...lobby,
    cahillWindows: () => ({ evict() {}, release() {}, enter: () => lobby.cahillLobby() }),
  }
})

const data = structuredClone(raw)
broadSite(data)
for (const b of data.buildings) placeBuilding(b, grid.elevation)
const visits = directory(points, data.buildings, waterEdges(data))
beforeEach(() => {
  ui.elements.clear()
  stubRoomCanvas()
  const makeCanvas = document.createElement
  document.createElement = (tag) => {
    if (tag === 'button') return { append() {}, setAttribute() {}, remove() {} }
    const node = makeCanvas(tag)
    Object.assign(node.getContext('2d'), {
      closePath() {},
      strokeRect() {},
      quadraticCurveTo() {},
      setLineDash() {},
    })
    return node
  }
  document.body = { classList: { add() {}, remove() {} } }
  vi.stubGlobal('innerWidth', 1280)
  vi.stubGlobal('innerHeight', 720)
})
afterEach(() => vi.unstubAllGlobals())

export { data, visits, ui }
