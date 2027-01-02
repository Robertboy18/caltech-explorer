// The cards before a match: choosing one, and resuming one.
import { describe, expect, test } from 'vitest'
import { matchSetup } from '../src/matchPlay/setup.js'
import { all, button, byId, click, event, fakeRoot, find } from './matchDomRig.js'

const last = { pitch: 1, format: 5, level: 2, minutes: 7, walls: true, team: 1 }

function rig(choice = last, more = {}) {
  const root = fakeRoot()
  const cards = matchSetup(root)
  const said = { started: [], closed: 0 }
  cards.open(choice, {
    start: (c) => said.started.push(c),
    close: () => {
      said.closed++
      cards.close()
    },
    inRoom: false,
    ...more,
  })
  const card = () => byId(root, 'matchCard')
  const input = (name, value) => find(card(), (n) => n.tagName === 'INPUT' && n.name === name && n.value === value)
  const pick = (name, value) => {
    const chosen = input(name, value)
    for (const n of all(card())) if (n.name === name) n.checked = n === chosen
    chosen.onchange()
  }
  return { root, cards, said, card, input, pick }
}

describe('the setup card', () => {
  test('is not a modal dialog, and has the last choice preselected', () => {
    const { card, input, cards, root } = rig()
    expect(cards.isOpen).toBe(true)
    expect(card().tagName).toBe('SECTION')
    expect(card().getAttribute('role')).toBe('dialog')
    expect(card().getAttribute('aria-modal')).toBe('false')
    expect(card().getAttribute('aria-label')).toBeTruthy()
    for (const [name, value] of [['format', '5'], ['level', '2'], ['pitch', '1']])
      expect(input(name, value).checked).toBe(true)
    expect(input('walls', 'on').checked).toBe(true)
    expect(find(card(), (n) => n.tagName === 'OPTION' && n.selected).value).toBe('7')
    expect(root.ownerDocument.activeElement).toBe(button(card(), 'Kick off'))
  })

  test('starts with what was chosen', () => {
    const { card, pick, said, input } = rig()
    pick('format', '2')
    pick('level', '0')
    pick('pitch', '0')
    const walls = input('walls', 'on')
    walls.checked = false
    walls.onchange()
    const minutes = find(card(), (n) => n.tagName === 'SELECT')
    minutes.value = '4'
    minutes.onchange()
    click(button(card(), 'Kick off'))
    expect(said.started).toEqual([{ pitch: 0, format: 2, level: 0, minutes: 4, walls: false, team: 1 }])
  })

  test('falls back to the usual choice where the kept one makes no sense', () => {
    const { card, said } = rig({ pitch: 9, format: 4, level: -1, minutes: 90, walls: 'yes', team: 5 })
    click(button(card(), 'Kick off'))
    expect(said.started).toEqual([{ pitch: 0, format: 3, level: 0, minutes: 3, walls: false, team: 0 }])
  })

  test('says in a room that others will not see it', () => {
    const { card } = rig(last, { inRoom: true })
    expect(button(card(), 'Play solo (others won’t see it)')).toBeDefined()
  })

  test('Enter starts and Escape closes, wherever the focus is', () => {
    const one = rig()
    const enter = event({ code: 'Enter' })
    expect(one.cards.key(enter)).toBe(true)
    expect(enter.prevented).toBe(true)
    expect(one.said.started).toHaveLength(1)
    one.cards.key(event({ code: 'Enter', repeat: true }))
    expect(one.said.started).toHaveLength(1)

    // Focus on a radio never reaches main.js, so the card listens itself.
    const two = rig()
    const onRadio = event({ code: 'NumpadEnter', target: two.input('format', '5') })
    two.card().onkeydown(onRadio)
    expect(onRadio.stopped).toBe(true)
    expect(two.said.started).toHaveLength(1)

    const three = rig()
    expect(three.cards.key(event({ code: 'Escape' }))).toBe(true)
    expect(three.said.closed).toBe(1)
    expect(three.cards.isOpen).toBe(false)
    expect(three.card()).toBeUndefined()
  })

  test('leaves Enter and Space to the button or control that has them', () => {
    const { cards, card, said, input } = rig()
    const close = find(card(), (n) => n.getAttribute?.('aria-label') === 'Close')
    const onClose = event({ code: 'Enter', target: close })
    expect(cards.key(onClose)).toBe(true)
    expect(onClose.prevented).toBe(false)
    const space = event({ code: 'Space', target: input('walls', 'on') })
    expect(cards.key(space)).toBe(true)
    expect(space.prevented).toBe(false)
    const up = event({ code: 'Space', target: space.target })
    card().onkeyup(up)
    expect(up.stopped).toBe(true)
    expect(cards.key(event({ code: 'ArrowRight', target: input('format', '5') }))).toBe(true)
    expect(said.started).toEqual([])
  })

  test('leaves Enter to a button or field elsewhere on the page', () => {
    const { cards, root, said } = rig()
    const elsewhere = root.ownerDocument.createElement('button')
    root.append(elsewhere)
    const enter = event({ code: 'Enter', target: elsewhere })
    expect(cards.key(enter)).toBe(false)
    expect(enter.prevented).toBe(false)
    expect(cards.key(event({ code: 'Enter', target: root.ownerDocument.body }))).toBe(true)
    expect(said.started).toHaveLength(1)
  })

  test('lets movement keys through', () => {
    const { cards, card } = rig()
    for (const code of ['KeyW', 'ArrowUp', 'Space', 'Digit2'])
      expect(cards.key(event({ code }))).toBe(false)
    expect(cards.key(event({ code: 'KeyW', target: button(card(), 'Kick off') }))).toBe(false)
  })

  test('is replaced, not stacked, and close is safe twice', () => {
    const { cards, root } = rig()
    cards.open(last, { start() {}, close() {}, inRoom: false })
    expect(root.children).toHaveLength(1)
    cards.close()
    cards.close()
    expect(root.children).toHaveLength(0)
    expect(cards.key(event({ code: 'Enter' }))).toBe(false)
  })
})

describe('the resume card', () => {
  const saved = { format: 3, score: [2, 1], period: 2, opts: { halves: 2 } }

  function offered() {
    const root = fakeRoot()
    const cards = matchSetup(root)
    const said = []
    cards.offerResume(saved, { resume: () => said.push('resume'), dismiss: () => said.push('dismiss') })
    return { root, cards, said, card: byId(root, 'matchCard') }
  }

  test('names the match and does not take the focus', () => {
    const { card, root } = offered()
    expect(card.textContent).toContain('3 a side')
    expect(card.textContent).toContain('Orange 2 – 1 Navy')
    expect(card.textContent).toContain('2nd half')
    expect(root.ownerDocument.activeElement).toBeNull()
  })

  test('resumes on Enter or its button, and forgets only when told to', () => {
    const one = offered()
    one.cards.key(event({ code: 'Enter' }))
    click(button(one.card, 'Resume match'))
    click(button(one.card, 'Forget it'))
    expect(one.said).toEqual(['resume', 'resume', 'dismiss'])
    const two = offered()
    expect(two.cards.key(event({ code: 'Escape' }))).toBe(true)
    expect(two.said).toEqual([])
    expect(two.cards.isOpen).toBe(false)
  })
})

test('does nothing with no page', () => {
  const cards = matchSetup(undefined)
  cards.open(last, {})
  cards.offerResume({ score: [0, 0] }, {})
  cards.close()
  expect(cards.isOpen).toBe(false)
})
