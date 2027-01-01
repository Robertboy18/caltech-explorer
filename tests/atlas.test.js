// The campus map stays in the closed dialog until another dialog replaces it.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const parts = new Map()
vi.mock('../src/app/ui', () => ({ $: (name) => parts.get(name), icon: () => '', modal() {} }))
vi.mock('../src/app/drag', () => ({ dragControl() {} }))
vi.mock('../src/map/mapPins', () => ({ atlasLabels() {} }))
vi.mock('../src/map/campusStories', () => ({ openStories() {} }))
vi.mock('../src/map/tourProgress', () => ({
  tourKey() {}, tourStops: new Map(), hasVisited: () => false, visitCount: () => 0, suggestedStop() {},
}))
vi.mock('../src/wayfinding/finder', () => ({ directionsPanel() {} }))

const { atlas } = await import('../src/map/atlas')

const node = (props) => Object.assign(new EventTarget(),
  { style: {}, classList: { add() {} }, append() {}, replaceChildren() {}, ...props })

let map, dialog
beforeEach(() => {
  dialog = node({ open: true })
  map = node({ width: 1500, height: 1500, clientWidth: 600, isConnected: true, closest: () => dialog })
  for (const name of ['#pins', '#stops', '#scale', '#types']) parts.set(name, node())
  parts.set('#search', node({ value: '' }))
  parts.set('.map', map)
  vi.stubGlobal('document', { createElement: () => node(), querySelectorAll: () => [] })
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  atlas([], () => {}, () => {}, { x: 0, z: 0 }, 'Dining')
})
afterEach(() => vi.unstubAllGlobals())

test('closing the campus map frees its canvas', () => {
  expect([map.width, map.height]).toEqual([1500, 1500])
  dialog.open = false
  dialog.dispatchEvent(new Event('close'))
  expect([map.width, map.height]).toEqual([1, 1])
})

// The close event is queued. A map opened again before it arrives hears it too.
test('a late close event leaves a map in an open dialog drawn', () => {
  dialog.dispatchEvent(new Event('close'))
  expect([map.width, map.height]).toEqual([1500, 1500])
})
