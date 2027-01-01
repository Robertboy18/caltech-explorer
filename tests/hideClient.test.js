// A room visitor's side of hide-and-seek, and what the screens may show.
import { afterEach, expect, test, vi } from 'vitest'
import * as T from 'three'
import { byId, button, fakeDoc, fakeRoot, find, showing } from './matchDomRig'
import { hide } from '../src/gameplay/hide/index'
import { hideCard, hideClient, hideSection } from '../src/gameplay/hide/client'
import { clockText, direction, hideHud } from '../src/gameplay/hide/hud'
import { happening } from '../src/gameplay/activities/happening'
import { markers } from '../src/together/markers'
import { visitors } from '../src/together/peers'
import { areaFor } from '../src/rules/hide'

const names = { 1: 'Quasar', 2: 'Comet', 3: 'Pulsar', 4: 'Nebula' }
const record = (extra) => ({
  id: 7, area: 'linde', host: 1, phase: 'seeking', until: 100000,
  players: [1, 2, 3], seekers: [1], first: [1], found: {}, out: {}, scores: {}, ...extra,
})

const clients = []
const fake = []
afterEach(() => {
  for (const client of clients.splice(0)) client.clear()
  for (const source of fake.splice(0)) hide.release(source)
  vi.unstubAllGlobals()
})

function setup() {
  const sent = []
  let time = 40000,
    facing = 0
  const acted = {
    place: vi.fn(), reveal: vi.fn(), conceal: vi.fn(), began: vi.fn(),
  }
  const client = hideClient({
    send: (msg) => sent.push(msg),
    roomNow: () => time,
    name: (id) => names[id] ?? 'A visitor',
    yaw: () => facing,
    ...acted,
  })
  clients.push(client)
  return {
    client,
    sent,
    ...acted,
    time: (t) => (time = t),
    face: (yaw) => (facing = yaw),
  }
}
const during = (role, phase = 'seeking') => {
  const source = { round: () => ({ phase, role, area: areaFor('linde') }), tag() {} }
  fake.push(source)
  hide.use(source)
  return source
}

test('a room record becomes the round the screens read', () => {
  const t = setup()
  t.client.sync(record({ phase: 'lobby', seekers: [], first: [] }), 2)
  expect(hide.round()).toMatchObject({ phase: 'lobby', role: 'hider', left: 60000, solo: false })
  expect(hide.active()).toBe(false)
  t.client.sync(record({ phase: 'hiding' }), 1)
  expect(hide.round()).toMatchObject({ role: 'seeker', hiders: 2, total: 2, area: areaFor('linde') })
  expect(hide.blind()).toBe(true)
  t.client.sync(record({ found: { 3: { by: 1, at: 50000 } } }), 2)
  expect(hide.round()).toMatchObject({ role: 'hider', hiders: 1, total: 2, result: null })
  expect(hide.restricted()).toBe(true)
  t.client.sync(record({ found: { 3: { by: 1, at: 50000 } } }), 3)
  expect(hide.round().role).toBe('watching')
  // In a larger game the found join the seekers.
  t.client.sync(record({ players: [1, 2, 3, 4], seekers: [1, 3], found: { 3: { by: 1, at: 50000 } } }), 3)
  expect(hide.round()).toMatchObject({ role: 'seeker', hiders: 2, total: 3 })
})

test('the result lists best first and marks you', () => {
  const t = setup()
  t.client.sync(record({
    phase: 'reveal', until: 52000, found: { 2: { by: 1, at: 50000 } }, scores: { 1: 5, 2: 2, 3: 25 },
  }), 2)
  expect(hide.round().result).toEqual([
    { name: 'Pulsar', seeker: false, found: false, points: 25, you: false },
    { name: 'Quasar', seeker: true, found: false, points: 5, you: false },
    { name: 'Comet', seeker: false, found: true, points: 2, you: true },
  ])
  expect(hide.restricted()).toBe(false)
  expect(hide.active()).toBe(true)
})

test('only someone in the round gets it, until it has ended', () => {
  const t = setup()
  t.client.sync(record(), 4)
  expect(hide.round()).toBeNull()
  expect(t.began).not.toHaveBeenCalled()
  t.client.sync(record(), 2)
  t.client.sync(record(), 2)
  expect(t.began).toHaveBeenCalledOnce()
  t.client.sync(record({ out: { 2: 'left' } }), 2)
  expect(hide.round()).toBeNull()
  t.client.sync(record({ phase: 'ended' }), 2)
  expect(hide.round()).toBeNull()
  t.client.sync(record(), 2)
  t.client.sync(null, 2)
  expect(hide.round()).toBeNull()
})

test('a practice round is left alone by a room round you are not in', () => {
  const t = setup()
  during('hider')
  t.client.sync(record(), 4)
  t.client.sync(null, 4)
  expect(hide.round().role).toBe('hider')
})

test('commands go to the room, and a tag waits after a miss', () => {
  const t = setup()
  t.client.create('tolman')
  t.client.join()
  t.client.start()
  t.client.leave()
  t.client.cancel()
  expect(t.sent).toEqual([
    { type: 'hide', action: 'create', area: 'tolman' },
    { type: 'hide', action: 'join' },
    { type: 'hide', action: 'start' },
    { type: 'hide', action: 'leave' },
    { type: 'hide', action: 'cancel' },
  ])
  t.sent.length = 0
  t.client.sync(record(), 1)
  const [label, tag] = hide.offer()
  expect(label).toBe('Tag')
  tag()
  t.client.receive({ type: 'hide', event: 'miss' })
  expect(hide.round().message.text).toMatch(/Nobody/)
  tag()
  expect(t.sent).toHaveLength(1)
  t.time(42100)
  tag()
  expect(t.sent).toEqual([{ type: 'hide', action: 'tag' }, { type: 'hide', action: 'tag' }])
})

test('the room moves, shows and hides players at once', () => {
  const t = setup()
  t.client.receive({ type: 'hide', event: 'place', pose: { x: 1, y: 2, z: 3, yaw: 1 } })
  expect(t.place).toHaveBeenCalledWith({ x: 1, y: 2, z: 3, yaw: 1 })
  t.client.receive({ type: 'hide', event: 'seen', id: 3, pose: { x: 4 } })
  expect(t.reveal).toHaveBeenCalledWith(3, { x: 4 })
  t.client.receive({ type: 'hide', event: 'lost', id: 3 })
  expect(t.conceal).toHaveBeenCalledWith(3)
})

test('found, hint and whistle messages read plainly and pass', () => {
  const t = setup()
  t.client.sync(record(), 1)
  t.client.receive({ type: 'hide', event: 'found', id: 2, by: 1 })
  expect(hide.round().message.text).toBe('You found Comet')
  t.client.receive({ type: 'hide', event: 'found', id: 3, by: 4 })
  expect(hide.round().message.text).toBe('Nebula found Pulsar')
  t.client.receive({ type: 'hide', event: 'hint', quarter: 'north-west' })
  expect(hide.round().message.text).toContain('north-west')
  expect(hide.round().note).toContain('north-west')
  t.time(50000)
  expect(hide.round().message).toBeNull()
  t.client.receive({ type: 'hide', event: 'whistle', bearing: Math.PI / 2, near: true })
  expect(hide.round().whistle).toMatchObject({ turn: Math.PI / 2, near: true })
  t.face(Math.PI)
  expect(hide.round().whistle.turn).toBeCloseTo(-Math.PI / 2)
  t.time(58000)
  expect(hide.round().whistle).toBeNull()
})

test('the invite card is for members not yet in, until waved away', () => {
  const t = setup()
  const name = (id) => names[id]
  const card = () => hideCard(t.client.view(), name, t.client)
  t.client.sync(record({ phase: 'lobby', players: [1], seekers: [], first: [], until: 60000 }), 2)
  expect(card().title).toBe('Quasar started hide-and-seek at Linde and Mudd')
  expect(card().lines[0]).toContain('20 s')
  expect(card().buttons[0].label).toBe('Join')
  card().buttons[0].press()
  expect(t.sent).toEqual([{ type: 'hide', action: 'join' }])
  card().buttons[1].press()
  expect(card()).toBeNull()
  t.client.sync(record({ id: 8, phase: 'lobby', players: [1], seekers: [], first: [] }), 2)
  expect(card()).not.toBeNull()
  t.client.sync(record({ id: 8, phase: 'lobby', players: [1, 2], seekers: [], first: [] }), 2)
  expect(card()).toBeNull()
  t.client.sync(record(), 4)
  expect(card()).toBeNull()
})

test('the games tab starts, joins, leaves and cancels', () => {
  const t = setup()
  const root = fakeRoot()
  const draft = {}
  const draw = (self, extra) => {
    root.replaceChildren()
    hideSection(root, t.client.view(), {
      actions: t.client, name: (id) => names[id], self, draft, roomHost: false, ...extra,
    })
  }
  t.client.sync(null, 2)
  draw(2)
  const select = find(root, (n) => n.tagName === 'SELECT')
  expect(select.getAttribute('aria-label')).toBe('Area')
  select.value = 'tolman'
  select.onchange()
  expect(draft.area).toBe('tolman')
  button(root, 'Start hide-and-seek').onclick()
  expect(t.sent.at(-1)).toEqual({ type: 'hide', action: 'create', area: 'tolman' })
  const lobby = record({ phase: 'lobby', players: [1], seekers: [], first: [] })
  t.client.sync(lobby, 2)
  draw(2)
  expect(root.textContent).toContain('Quasar')
  button(root, 'Join').onclick()
  expect(t.sent.at(-1).action).toBe('join')
  expect(button(root, 'Cancel round')).toBeUndefined()
  t.client.sync({ ...lobby, players: [1, 2] }, 1)
  draw(1)
  button(root, 'Start now').onclick()
  button(root, 'Cancel round').onclick()
  button(root, 'Leave').onclick()
  expect(t.sent.slice(-3).map((m) => m.action)).toEqual(['start', 'cancel', 'leave'])
  // Once under way the room lets only its own host call a round off.
  t.client.sync(record({ host: 2 }), 2)
  draw(2)
  expect(button(root, 'Cancel round')).toBeUndefined()
  expect(button(root, 'Leave round')).toBeDefined()
  draw(2, { roomHost: true })
  expect(button(root, 'Cancel round')).toBeDefined()
  // There is nothing left to leave once the results are up.
  t.client.sync(record({ phase: 'reveal' }), 2)
  draw(2)
  expect(button(root, 'Leave round')).toBeUndefined()
  // The room refuses a round from someone it has muted.
  t.client.sync(null, 2)
  draw(2, { quiet: true })
  expect(button(root, 'Start hide-and-seek').getAttribute('disabled')).toBe('')
  expect(root.textContent).toContain('muted')
})

test('what is happening lists the round, never where anyone is', () => {
  const t = setup()
  const actions = { hideJoin: vi.fn(), hideOpen: vi.fn() }
  const list = () => happening({ state: { world: { activities: {} } }, hide: t.client.view(), actions })
  t.client.sync(record({ phase: 'lobby', players: [1], seekers: [], first: [] }), 2)
  expect(list()).toMatchObject([{ title: 'Hide-and-seek', detail: 'Linde and Mudd · 1 waiting' }])
  list()[0].button.press()
  expect(actions.hideJoin).toHaveBeenCalled()
  t.client.sync(record(), 4)
  expect(list()).toEqual([{ title: 'Hide-and-seek', detail: 'Linde and Mudd · under way' }])
  t.client.sync(record({ phase: 'ended' }), 4)
  expect(list()).toEqual([])
})

// Markers and name tags.

function markerDoc() {
  const doc = fakeDoc()
  const create = doc.createElement
  const dress = (node) => {
    node.style = { setProperty() {} }
    node.querySelector = () => null
    for (const [key, read] of Object.entries({
      parentElement: () => node.parent,
      childElementCount: () => node.children.length,
      firstChild: () => node.children[0],
      lastChild: () => node.children.at(-1),
    }))
      Object.defineProperty(node, key, { get: read })
    node.clientWidth = 200
    return node
  }
  doc.createElement = (tag) => dress(create(tag))
  const slots = new Map(['#hud', '#mini', '#compass'].map((key) => [key, doc.createElement('div')]))
  doc.querySelector = (key) => slots.get(key)
  doc.querySelectorAll = () => []
  return { doc, slots }
}

test('no pin, bearing or teleport menu is drawn while a round is on', () => {
  const { doc, slots } = markerDoc()
  vi.stubGlobal('document', doc)
  vi.stubGlobal('innerWidth', 390)
  vi.stubGlobal('innerHeight', 844)
  const guide = { clearForPlayers: vi.fn() }
  const tracker = markers(
    {
      rooms: { location: () => undefined, mapPin: () => undefined },
      cam: new T.PerspectiveCamera(),
      p: { x: 0, z: 0 },
      miniView: { x: 0, z: 0, r: 128, mini: true },
      ground: () => 0,
      guide,
    },
    { position: () => undefined, labeled: () => false },
    () => {},
  )
  const pose = { room: '', x: 30, y: 0, z: -30, mode: 0 }
  tracker.sync({ players: [{ id: 2, slot: 1, look: 1, pose }], carts: [] }, 1)
  const me = { room: '', x: 0, y: 0, z: 0 }
  const drawn = () => [...slots.values()].reduce((n, slot) => n + slot.children.length, 0)
  tracker.tick(1000, me)
  expect(drawn()).toBe(3)
  const source = during('seeker')
  tracker.tick(2000, me)
  expect(drawn()).toBe(0)
  expect(guide.clearForPlayers).toHaveBeenLastCalledWith([])
  // The full map opens with nothing on it.
  const map = doc.createElement('div')
  const canvas = doc.createElement('canvas')
  map.append(canvas)
  canvas.isConnected = true
  canvas.closest = () => ({ addEventListener() {} })
  tracker.map(canvas, 0, 0, 200)
  expect(map.children).toEqual([canvas])
  hide.release(source)
  tracker.tick(3000, me)
  expect(drawn()).toBe(3)
})

test('name tags go, and visitors are drawn to the sight range, during a round', () => {
  const tag = { remove: vi.fn(), style: { setProperty() {} }, hidden: true }
  vi.stubGlobal('document', {
    createElement: () => tag,
    querySelector: () => ({ append: vi.fn() }),
  })
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(60, 1, 0.1, 500)
  cam.position.y = 2
  const peers = visitors({
    scene, cam, rooms: { location: () => undefined }, sight: () => false,
    fleet: { models: [] }, ground: () => 0,
  })
  const pose = { room: '', x: 0, z: -120, y: 0, yaw: 0, mode: 0, pitch: 0 }
  const state = { players: [{ id: 2, slot: 1, look: 1, pose }], carts: [] }
  const me = { room: '', x: 0, z: 0, y: 0 }
  peers.sync(state, 1)
  peers.advance(state, 1, 0.06)
  peers.draw(state, me, 0, 0.06)
  expect(scene.children).toHaveLength(0)
  const source = during('seeker')
  peers.draw(state, me, 20, 0.06)
  expect(scene.children).toHaveLength(1)
  hide.release(source)
  peers.draw(state, me, 40, 0.06)
  expect(scene.children[0].visible).toBe(false)
  state.players = [{ id: 2, slot: 1, look: 1, pose: { ...pose, z: -10 } }]
  peers.jump(2)
  peers.advance(state, 1, 0.06)
  peers.draw(state, me, 60, 0.06)
  peers.labels(state)
  expect(tag.hidden).toBe(false)
  during('hider')
  peers.labels(state)
  expect(tag.hidden).toBe(true)
  expect(peers.labeled(2)).toBeFalsy()
  peers.sync(null)
})

test('a hider out of sight keeps their figure, and nothing of where they were', () => {
  const tag = { remove: vi.fn(), style: { setProperty() {} }, hidden: true }
  vi.stubGlobal('document', {
    createElement: () => tag,
    querySelector: () => ({ append: vi.fn() }),
  })
  const scene = new T.Scene()
  const peers = visitors({
    scene, cam: new T.PerspectiveCamera(), rooms: { location: () => undefined },
    sight: () => false, fleet: { models: [] }, ground: () => 0,
  })
  const pose = { room: '', x: 0, z: -10, y: 0, yaw: 0, mode: 0, pitch: 0 }
  const me = { room: '', x: 0, z: 0, y: 0 }
  const player = { id: 2, slot: 1, look: 1, pose }
  const frame = (players, now) => {
    const state = { players, carts: [] }
    peers.sync(state, 1)
    peers.advance(state, 1, 0.06)
    peers.draw(state, me, now, 0.06)
  }
  frame([player], 0)
  const figure = scene.children[0]
  const lost = { ...player, pose: null, away: true, hidden: true }
  frame([lost], 20)
  expect(scene.children).toEqual([figure])
  expect(figure.visible).toBe(false)
  expect(tag.remove).not.toHaveBeenCalled()
  expect(peers.position(2)).toBeUndefined()
  expect(peers.velocity(2)).toBeUndefined()
  // Seen again somewhere else: the same figure, placed there without a slide.
  frame([{ ...player, pose: { ...pose, x: 4 }, away: false, hidden: false }], 40)
  expect(scene.children).toEqual([figure])
  expect(figure.visible).toBe(true)
  expect(peers.position(2).x).toBe(4)
  // Someone who has gone for any other reason is let go of.
  frame([{ ...player, pose: null, away: true }], 60)
  expect(scene.children).toHaveLength(0)
  expect(tag.remove).toHaveBeenCalledOnce()
})

test('the results say who left, not that they were never found', () => {
  const t = setup()
  t.client.sync(record({
    phase: 'reveal', until: 52000, out: { 3: 'left' }, scores: { 1: 0, 2: 25 },
  }), 2)
  const rows = hide.round().result
  expect(rows.find((row) => row.name === 'Pulsar')).toMatchObject({ out: 'left' })
  expect(rows.find((row) => row.name === 'Comet')).not.toHaveProperty('out')
  const root = fakeRoot()
  hideHud(root).draw(hide.round())
  const said = byId(root, 'hideResult').textContent
  expect(said).toContain('left')
  expect(said.match(/never found/g)).toHaveLength(1)
})

// The banner, blindfold and results.

const shown = (round) => ({
  key: 'r1', phase: 'seeking', role: 'hider', area: areaFor('linde'), left: 125000,
  hiders: 2, total: 3, note: 'Keep still.', solo: false, result: null, message: null,
  whistle: null, quit: vi.fn(), ...round,
})

test('clock and whistle words', () => {
  expect(clockText(125000)).toBe('2:05')
  expect(clockText(400)).toBe('0:01')
  expect([0, Math.PI / 2, Math.PI, -Math.PI / 4].map(direction)).toEqual([
    'ahead', 'to your right', 'behind you', 'ahead and left',
  ])
})

test('the banner tells the phase, time, hiders and status, and offers a way out', () => {
  const root = fakeRoot()
  const hud = hideHud(root)
  const round = shown()
  hud.draw(round)
  const banner = byId(root, 'hideBanner')
  expect(banner.textContent).toContain('2:05')
  expect(banner.textContent).toContain('2 of 3 still hidden')
  expect(banner.textContent).toContain('Keep still.')
  expect(banner.getAttribute('aria-label')).toBe('Hide-and-seek')
  button(banner, 'Leave').onclick()
  expect(round.quit).toHaveBeenCalled()
  // A room's results have nothing to leave; practice can still be quit.
  hud.draw(shown({ phase: 'reveal' }))
  expect(button(banner, 'Leave').hidden).toBe(true)
  hud.draw(shown({ phase: 'reveal', solo: true }))
  expect(button(banner, 'Quit practice').hidden).toBe(false)
  hud.draw(shown({ role: null }))
  expect(byId(root, 'hideBanner')).toBeUndefined()
  hud.draw(null)
  expect(root.children).toHaveLength(0)
})

test('the seeker is blindfolded over the whole page while they hide', () => {
  const root = fakeRoot()
  const body = root.ownerDocument.body
  const hud = hideHud(root)
  hud.draw(shown({ phase: 'hiding', role: 'seeker', left: 22400, solo: true }))
  const blind = byId(body, 'hideBlind')
  // Outside the HUD, which photo mode hides.
  expect(blind.parent).toBe(body)
  expect(blind.textContent).toContain('23')
  expect(button(blind, 'Quit practice')).toBeDefined()
  hud.draw(shown({ phase: 'hiding', role: 'hider' }))
  expect(byId(body, 'hideBlind')).toBeUndefined()
})

test('messages and a whistle show which way and how far', () => {
  const root = fakeRoot()
  const hud = hideHud(root)
  hud.draw(shown({ role: 'seeker', message: { text: 'You found Comet' } }))
  expect(root.textContent).toContain('You found Comet')
  hud.draw(shown({ role: 'seeker', whistle: { key: 3, turn: Math.PI / 2, near: false } }))
  const arrow = find(root, (n) => n.className === 'hide-arrow')
  expect(showing(arrow)).toBe(true)
  expect(arrow.style.transform).toContain('1.57')
  expect(root.textContent).toContain('Whistle to your right, far')
})

test('the results are listed until closed', () => {
  const root = fakeRoot()
  const hud = hideHud(root)
  const round = shown({
    phase: 'reveal', left: 9000,
    result: [
      { name: 'You', seeker: false, found: false, points: 28, you: true },
      { name: 'Quasar', seeker: true, found: false, points: 0, you: false },
    ],
  })
  hud.draw(round)
  const results = byId(root, 'hideResult')
  expect(results.textContent).toContain('28')
  expect(results.textContent).toContain('never found')
  button(results, 'Close').onclick()
  hud.draw(round)
  expect(byId(root, 'hideResult')).toBeUndefined()
})

test('closing one round’s results does not hide a later round’s', () => {
  const root = fakeRoot()
  const hud = hideHud(root)
  const done = shown({
    phase: 'reveal', left: 9000, key: 'room-1',
    result: [{ name: 'You', seeker: false, found: false, points: 28, you: true }],
  })
  hud.draw(done)
  button(byId(root, 'hideResult'), 'Close').onclick()
  hud.draw(null)
  hud.draw(done)
  expect(byId(root, 'hideResult')).toBeDefined()
})
