// The relay's route line in the room panel. Once the room has moved on, the line
// is done with, so that a race which set it aside does not put it back.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { button, fakeDoc } from './matchDomRig'

const page = vi.hoisted(() => ({ nodes: new Map(), dialog: null, doc: null }))
vi.mock('../src/ui', () => ({
  $: (name) => page.nodes.get(name),
  get dialog() {
    return page.dialog
  },
  icon: () => '',
  modal: () => {
    page.dialog.open = true
  },
}))

const { roomPanel } = await import('../src/together/panel.js')

beforeEach(() => {
  const doc = (page.doc = fakeDoc())
  const create = doc.createElement
  doc.createElement = (tag) => Object.assign(create(tag), { dataset: {} })
  doc.activeElement = doc.body
  vi.stubGlobal('document', doc)
  const slot = () => Object.assign(doc.createElement('div'), { before() {} })
  page.nodes = new Map(['#settings', '#hud', '#room-panel'].map((name) => [name, slot()]))
  page.nodes.get('#room-panel').querySelectorAll = () => []
  page.dialog = {
    open: false,
    addEventListener() {},
    removeEventListener() {},
    close() {
      this.open = false
    },
  }
})
afterEach(() => vi.unstubAllGlobals())

const relay = (stamps) => ({
  host: 1,
  carts: [],
  players: [{ id: 1, name: 0 }],
  game: { name: 'relay', stamps: Array(stamps).fill(1), done: false },
})

test('a relay route the room has moved past is marked as done with', async () => {
  const navigation = {
    plan: vi.fn(async (place) => ({ place })),
    start: vi.fn(),
    stopFor: vi.fn(),
  }
  const panel = roomPanel({
    navigation,
    send: () => true,
    begin() {},
    leave() {},
    pose: () => ({ x: 0, z: 0, mode: 0 }),
  })
  panel.update(relay(0), 1, false)
  panel.open('Games')
  button(page.nodes.get('#room-panel'), 'Show route').onclick()
  await new Promise((resolve) => setTimeout(resolve))
  expect(navigation.start).toHaveBeenCalledOnce()
  const line = navigation.plan.mock.calls[0][0]
  expect(line.stale).toBeUndefined()

  panel.update(relay(1), 1, false)
  expect(line.stale).toBe(true)
  expect(navigation.stopFor).toHaveBeenCalledWith(line)
})
