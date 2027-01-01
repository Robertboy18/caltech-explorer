// The room panel: the relay's route line, and the list of what is going on.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { button, fakeDoc } from './matchDomRig'

const page = vi.hoisted(() => ({ nodes: new Map(), dialog: null, doc: null }))
vi.mock('../src/app/ui', () => ({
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
  doc.createElement = (tag) => Object.assign(create(tag), { dataset: {}, style: { setProperty() {} } })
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

// World changes arrive often; the list is redrawn only when it reads differently.
test('what is happening now is redrawn when it changes, and not otherwise', () => {
  let rows = [{ title: 'Quantum Hoops', detail: 'Comet is playing' }]
  const panel = roomPanel({
    navigation: {},
    send: () => true,
    begin() {},
    leave() {},
    ownership: () => ({}),
    pose: () => ({ x: 0, z: 0, mode: 0 }),
    activity: () => rows,
  })
  panel.update({ host: 1, carts: [], players: [{ id: 1, name: 0 }] }, 1, false)
  panel.open('People')
  const root = page.nodes.get('#room-panel')
  expect(root.textContent).toContain('Comet is playing')
  const first = root.children[0]
  panel.happened()
  expect(root.children[0]).toBe(first)
  rows = [{ title: 'Soccer', detail: '3 a side on North Field', button: { label: 'Show', press() {} } }]
  panel.happened()
  expect(root.textContent).toContain('3 a side on North Field')
  expect(root.textContent).not.toContain('Comet is playing')
})

// A draft goes only to the host it was written to, and the room withdraws it
// when the hosting moves, so its card goes too.
test('a message waiting for review goes when someone else becomes the host', () => {
  let launch
  page.nodes.get('#settings').before = (node) => (launch = node)
  const panel = roomPanel({
    navigation: {},
    send: () => true,
    begin() {},
    leave() {},
    pose: () => ({ x: 0, z: 0, mode: 0 }),
  })
  const room = (host) => ({ host, carts: [], players: [{ id: 1, name: 0 }, { id: 2, name: 1 }] })
  panel.update(room(1), 1, false)
  panel.event({ type: 'review', id: 2, serial: 's', text: 'Hi', ttl: 30000 })
  panel.update(room(1), 1, false)
  expect(launch.dataset.review).toBe('1')
  panel.update(room(2), 1, false)
  expect(launch.dataset.review).toBeUndefined()
  panel.end()
})
