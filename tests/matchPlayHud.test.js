// Everything written over a match.
import { describe, expect, test } from 'vitest'
import { matchHud } from '../src/matchPlay/hud.js'
import {
  boardClock, centreText, restartKeys, restartText, resultText, rulingText, scorerText,
} from '../src/matchPlay/hudText.js'
import { button, byId, click, event, fakeRoot, find, finger, showing } from './matchDomRig.js'

const players = [
  { team: 0, role: 'keeper', human: null }, { team: 0, role: 'field', human: 'you' },
  { team: 0, role: 'field', human: null }, { team: 1, role: 'keeper', human: null },
  { team: 1, role: 'field', human: null }, { team: 1, role: 'field', human: 'ann' },
]

function view(more = {}) {
  return {
    id: 'a', tick: 100, phase: 'live', until: 0, score: [2, 1], period: 1, halves: 2, minutes: 3,
    played: 134 * 60, added: 0, goals: [], players, me: 1, restart: null, events: [], paused: null,
    ...more,
  }
}

const happened = (n, kind, more = {}) => ({ n, kind, slot: -1, team: -1, power: 0, ...more })

describe('what it says', () => {
  test('the clock runs on into the second half, with added time beside it', () => {
    expect(boardClock(view())).toEqual({ half: '1st', time: '2:14', added: '' })
    expect(boardClock(view({ added: 600 }))).toMatchObject({ added: '+0:10' })
    expect(boardClock(view({ period: 2, played: 65 * 60 }))).toMatchObject({ half: '2nd', time: '4:05' })
    expect(boardClock(view({ halves: 1 })).half).toBe('')
  })

  test('names a scorer by what can be seen of them', () => {
    const v = view()
    expect(scorerText(v, { team: 0, slot: 1 })).toBe('You')
    expect(scorerText(v, { team: 0, slot: 2 })).toBe('Orange player')
    expect(scorerText(v, { team: 1, slot: 3 })).toBe('Navy keeper')
    // A person on the other side, which a room can have, is nobody's team mate.
    expect(scorerText(v, { team: 1, slot: 5 })).toBe('Navy player')
    expect(scorerText(v, { team: 0, slot: 4 })).toBe('Own goal by Navy player')
    expect(scorerText(v, { team: 1, slot: 1 })).toBe('Your own goal')
    expect(scorerText(v, { team: 1, slot: -1 })).toBe('Navy')
  })

  test('counts down, calls the goal and the break', () => {
    expect(centreText(view({ phase: 'countdown', tick: 1, until: 180 })).title).toBe('3')
    expect(centreText(view({ phase: 'countdown', tick: 150, until: 180 })).title).toBe('1')
    const scored = view({ phase: 'goal', events: [happened(4, 'goal', { team: 0, slot: 1 })] })
    expect(centreText(scored)).toEqual({ title: 'GOAL!', sub: 'You', team: 0 })
    const kept = view({ phase: 'goal', goals: [{ team: 1, slot: 4 }] })
    expect(centreText(kept)).toEqual({ title: 'GOAL!', sub: 'Navy player', team: 1 })
    expect(centreText(view({ phase: 'halftime' }))).toMatchObject({ title: 'Half time' })
    expect(centreText(view())).toBeNull()
  })

  test('calls restarts and rulings, the ruling first', () => {
    const v = view()
    expect(rulingText(v, [happened(1, 'throwin', { team: 0 })]))
      .toEqual({ title: 'Throw-in', sub: 'Orange', team: 0, brief: true })
    expect(rulingText(v, [happened(1, 'offside', { team: 1 })])).toMatchObject({ team: 1, brief: false })
    expect(rulingText(v, [happened(1, 'corner', { team: 1 })]).title).toBe('Corner')
    expect(rulingText(v, [happened(1, 'goalkick', { team: 1 })]).title).toBe('Goal kick')
    expect(rulingText(v, [happened(1, 'kickoff', { team: 1 })]).title).toBe('Kick off')
    expect(rulingText(v, [happened(1, 'offside'), happened(2, 'freekick', { team: 1 })]).title).toBe('Offside')
    expect(rulingText(v, [happened(1, 'card', { power: 2, team: 0 })]).title).toBe('Red card')
    expect(rulingText(v, [happened(1, 'pass'), happened(2, 'bounce')])).toBeNull()
  })

  test('counts down the restart for whoever takes it', () => {
    const restart = { kind: 'corner', team: 0, mine: true, seconds: 5 }
    expect(restartText(view({ phase: 'restart', restart }))).toBe('Your corner (5s)')
    expect(restartKeys(view({ phase: 'restart', restart }))).toBe('R lob, F pass')
    expect(restartKeys(view({ phase: 'restart', restart: { ...restart, mine: false } }))).toBe('')
    expect(restartText(view({ phase: 'restart', restart: { ...restart, mine: false, team: 1 } })))
      .toBe('Navy corner')
    expect(restartText(view())).toBe('')
  })

  test('gives the result as mine', () => {
    expect(resultText(view())).toBe('You win!')
    expect(resultText(view({ score: [0, 1] }))).toBe('You lose')
    expect(resultText(view({ score: [1, 1] }))).toBe('A draw')
    expect(resultText(view({ me: -1 }))).toBe('Orange win')
  })
})

function rig(root = fakeRoot()) {
  const said = []
  const actions = Object.fromEntries(
    ['menu', 'resume', 'restart', 'quit', 'camera', 'mute'].map((k) => [k, () => said.push(k)]))
  const hud = matchHud(root, actions)
  const update = (more = {}, state = {}) =>
    hud.update(view(more), { charge: null, muted: false, follow: false, ...state })
  const id = (name) => byId(root, name)
  return { hud, root, said, update, id }
}

describe('on the screen', () => {
  test('marks the page and shows the score only while a match is on', () => {
    const { hud, root, update, id } = rig()
    expect(root.children).toHaveLength(0)
    update()
    const body = root.ownerDocument.body
    expect(body.classList.contains('match-on')).toBe(true)
    expect(id('matchBoard').textContent).toContain('Orange2 – 1Navy')
    expect(id('matchBoard').textContent).toContain('1st')
    expect(id('matchBoard').textContent).toContain('2:14')
    hud.hide()
    hud.hide()
    expect(body.classList.contains('match-on')).toBe(false)
    expect(root.children).toHaveLength(0)
    update()
    expect(id('matchBoard')).toBeDefined()
  })

  test('announces a restart for a moment, not one that was already there', () => {
    const { update, id } = rig()
    const old = happened(1, 'corner', { team: 0 })
    update({ events: [old] })
    expect(showing(id('matchBanner'))).toBe(false)
    const events = [old, happened(2, 'throwin', { team: 1 })]
    update({ events, tick: 101 })
    expect(showing(id('matchBanner'))).toBe(true)
    expect(id('matchBanner').getAttribute('data-team')).toBe('1')
    expect(id('matchBanner').getAttribute('data-brief')).toBe('true')
    expect(id('matchBanner').textContent).toContain('Throw-in')
    expect(id('matchSpoken').textContent).toContain('Throw-in')
    expect(id('matchSpoken').getAttribute('role')).toBe('status')
    update({ events, tick: 150 })
    expect(showing(id('matchBanner'))).toBe(true)
    update({ events, tick: 300 })
    expect(showing(id('matchBanner'))).toBe(false)
  })

  test('shows the charge of a held kick', () => {
    const { update, id } = rig()
    update()
    expect(showing(id('matchCharge'))).toBe(false)
    update({}, { charge: 0.5 })
    expect(showing(id('matchCharge'))).toBe(true)
    expect(id('matchCharge').getAttribute('aria-valuenow')).toBe('50')
    expect(id('matchCharge').getAttribute('aria-label')).toBe('Kick power')
  })

  test('has menu, camera and mute buttons that work under a second finger', () => {
    const { update, said, root } = rig()
    update()
    for (const text of ['Menu', 'Camera', 'Mute']) {
      const b = button(root, text)
      b.onpointerdown(finger(2))
      b.onpointerup(finger(2))
    }
    expect(said).toEqual(['menu', 'camera', 'mute'])
    update({}, { muted: true, follow: true })
    expect(button(root, 'Muted').getAttribute('aria-pressed')).toBe('true')
    expect(button(root, 'Camera').getAttribute('aria-pressed')).toBe('true')
  })

  test('shows the menu card while paused, with the way back focused', () => {
    const { update, id, said, root } = rig()
    update()
    expect(showing(id('matchMenu'))).toBe(false)
    update({ paused: 'menu' })
    expect(showing(id('matchMenu'))).toBe(true)
    expect(id('matchMenu').tagName).toBe('SECTION')
    expect(id('matchMenu').getAttribute('aria-modal')).toBe('false')
    expect(root.ownerDocument.activeElement).toBe(button(id('matchMenu'), 'Resume'))
    expect(id('matchMenu').textContent).toContain('Q tackle · C slide')
    click(button(id('matchMenu'), 'Resume'))
    // Restart is asked for twice: one press only changes what it says.
    click(button(id('matchMenu'), 'Restart'))
    expect(said).toEqual(['resume'])
    click(button(id('matchMenu'), 'Press again to restart'))
    click(button(id('matchMenu'), 'Quit match'))
    expect(said).toEqual(['resume', 'restart', 'quit'])
    click(button(id('matchMenu'), 'Restart'))
    update()
    update({ paused: 'menu' })
    expect(button(id('matchMenu'), 'Restart')).toBeDefined()
    const space = event({ code: 'Space', target: button(id('matchMenu'), 'Resume') })
    id('matchMenu').onkeydown(space)
    expect(space.stopped).toBe(true)
    const escape = event({ code: 'Escape', target: space.target })
    id('matchMenu').onkeydown(escape)
    expect(escape.stopped).toBe(false)
    update({ paused: 'away' })
    expect(button(id('matchMenu'), 'Return to the match')).toBeDefined()
    update()
    expect(showing(id('matchMenu'))).toBe(false)
    expect(root.ownerDocument.activeElement).toBeNull()
  })

  test('a Space still held from play does not press the card that appears', () => {
    const { update, id } = rig()
    update({ phase: 'fulltime' })
    const held = event({ code: 'Space', repeat: true, target: button(id('matchOver'), 'Play again') })
    id('matchOver').onkeydown(held)
    expect(held.prevented).toBe(true)
  })

  test('ends on a card with the scorers and Play again', () => {
    const { update, id, said, root } = rig()
    const goals = [{ team: 0, slot: 1, minute: 2 }, { team: 1, slot: 4, minute: 5 }]
    update({ phase: 'fulltime', goals })
    const card = id('matchOver')
    expect(showing(card)).toBe(true)
    expect(card.textContent).toContain('You win!')
    expect(card.textContent).toContain('2’ You')
    expect(card.textContent).toContain('5’ Navy player')
    expect(find(card, (n) => n.tagName === 'UL').children).toHaveLength(2)
    // A kick tapped out as the whistle goes must not start another match.
    expect(root.ownerDocument.activeElement).not.toBe(button(card, 'Play again'))
    update({ phase: 'fulltime', goals, tick: 130 })
    expect(root.ownerDocument.activeElement).not.toBe(button(card, 'Play again'))
    update({ phase: 'fulltime', goals, tick: 160 })
    expect(root.ownerDocument.activeElement).toBe(button(card, 'Play again'))
    // And a second finger works it while a thumb is on the joystick.
    button(card, 'Play again').onpointerdown(finger(2))
    button(card, 'Play again').onpointerup(finger(2))
    expect(said.splice(0)).toEqual(['restart'])
    update({ phase: 'fulltime', goals })
    expect(find(card, (n) => n.tagName === 'UL').children).toHaveLength(2)
    click(button(card, 'Play again'))
    click(button(card, 'Quit match'))
    expect(said).toEqual(['restart', 'quit'])
    update({ id: 'b', phase: 'countdown', tick: 0, until: 180 })
    expect(showing(card)).toBe(false)
    expect(showing(id('matchBanner'))).toBe(true)
  })

  test('hides the banner and restart line behind the menu', () => {
    const { update, id } = rig()
    const restart = { kind: 'corner', team: 0, mine: true, seconds: 5 }
    update({ phase: 'restart', restart })
    expect(id('matchRestart').textContent).toBe('Your corner (5s) · R lob, F pass')
    expect(showing(id('matchRestart'))).toBe(true)
    update({ phase: 'restart', restart, paused: 'menu' })
    expect(showing(id('matchRestart'))).toBe(false)
  })

  test('says what a tackle or a call came to', () => {
    const { update, id } = rig()
    update()
    expect(showing(id('matchCue'))).toBe(false)
    update({}, { cue: 'Missed tackle' })
    expect(showing(id('matchCue'))).toBe(true)
    expect(id('matchCue').textContent).toBe('Missed tackle')
    update({ paused: 'menu' }, { cue: 'Missed tackle' })
    expect(showing(id('matchCue'))).toBe(false)
  })

  test('works with no page at all', () => {
    const { hud, update } = rig(null)
    update()
    expect(() => hud.hide()).not.toThrow()
  })
})
