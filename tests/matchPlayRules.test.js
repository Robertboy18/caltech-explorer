// What the screen is told and says about fouls, cards, offside, extra time and
// the shootout.
import { describe, expect, test } from 'vitest'
import { buildView } from '../src/matchPlay/viewState.js'
import { matchHud } from '../src/matchPlay/hud.js'
import {
  binCue, binText, boardClock, centreText, finalText, restartKeys, resultText, rulingText, shootoutDots,
} from '../src/matchPlay/hudText.js'
import { packFrame, unpackFrame } from '../src/match/wire.js'
import { court } from '../src/match/court.js'
import { TIMES } from '../src/match/config.js'
import { byId, event, fakeRoot, showing } from './matchDomRig.js'
import { match, set } from './matchSceneRig.js'

const players = [
  { team: 0, role: 'keeper', human: null }, { team: 0, role: 'field', human: 'you' },
  { team: 0, role: 'field', human: null }, { team: 1, role: 'keeper', human: null },
  { team: 1, role: 'field', human: null }, { team: 1, role: 'field', human: 'ann' },
]
const view = (more = {}) => ({
  id: 'a', tick: 100, phase: 'live', until: 0, score: [1, 1], period: 1, halves: 2, minutes: 3,
  played: 30 * 60, added: 0, goals: [], players, me: 1, restart: null, events: [], paused: null,
  ...more,
})
const happened = (n, kind, more = {}) => ({ n, kind, slot: -1, team: -1, power: 0, ...more })
const binned = (slots) => players.map((p, i) => (slots[i] ? { ...p, bin: slots[i] } : p))

describe('what travels', () => {
  test('a frame carries the play still to sit out, and only when there is some', () => {
    const s = set(match(), 4, { bin: 2400, offUntil: 2500 })
    const read = unpackFrame(JSON.parse(JSON.stringify(packFrame(s, 1))))
    expect(read.players[4].bin).toBe(2400)
    expect(read.players[1]).not.toHaveProperty('bin')
    expect(packFrame(match(), 2)).not.toHaveProperty('bins')
  })

  test('a frame with nonsense for sin bins still reads', () => {
    const msg = { ...packFrame(match(), 1), bins: [[99, 'x'], null, [1.5, 2]] }
    expect(unpackFrame(msg).players.every((p) => p.bin === undefined)).toBe(true)
  })

  test('the view has the sin bin and the shootout tally', () => {
    const s = set(match(), 4, { bin: 90, offUntil: 190 })
    const seen = buildView({ ...s, shootout: { taken: [[true], []], kick: null } }, { me: 1 })
    expect(seen.players[4].bin).toBe(90)
    expect(seen.players[1]).not.toHaveProperty('bin')
    expect(seen.shootout).toEqual({ taken: [[true], []] })
    expect(buildView(match(), { me: 1 })).not.toHaveProperty('shootout')
  })

  test('a view from a frame has them too', () => {
    const frame = unpackFrame(packFrame({ ...match(), shootout: { taken: [[], [false]] } }, 3))
    const seen = buildView({ ...frame, pitch: 0, format: 3, opts: {} }, { me: 1, court: court(0, 3) })
    expect(seen.shootout).toEqual({ taken: [[], [false]] })
  })
})

describe('the clock and the breaks', () => {
  const half = 3 * 60 * 60

  test('runs on into extra time, a minute a period', () => {
    expect(boardClock(view({ period: 3, played: 0 }))).toMatchObject({ half: 'ET 1st', time: '6:00' })
    expect(boardClock(view({ period: 4, played: 30 * 60 }))).toMatchObject({ half: 'ET 2nd', time: '7:30' })
    expect(boardClock(view({ halves: 1, period: 2, played: 0 }))).toMatchObject({ half: 'ET 1st', time: '3:00' })
    expect(TIMES.extraTime).toBeLessThan(half)
  })

  test('calls extra time at the break before it, and its own half time', () => {
    expect(centreText(view({ phase: 'halftime', period: 1 })).title).toBe('Half time')
    expect(centreText(view({ phase: 'halftime', period: 2 }))).toMatchObject({ title: 'Extra time' })
    expect(centreText(view({ phase: 'halftime', period: 3 })).title).toBe('Extra time: half time')
  })
})

describe('the shootout', () => {
  const shootout = (orange, navy, more = {}) =>
    view({ phase: 'shootout', period: 4, shootout: { taken: [orange, navy] }, ...more })

  test('a dot for each of five kicks: scored, missed or to come', () => {
    expect(shootoutDots(shootout([true, false], [true]))).toEqual({
      orange: '●✕○○○', navy: '●○○○○',
      label: 'Penalties: Orange 1 scored of 2, Navy 1 scored of 1',
    })
    expect(shootoutDots(view())).toBeNull()
  })

  test('in sudden death both rows grow together', () => {
    const five = [true, true, true, true, true]
    expect(shootoutDots(shootout([...five, false], five))).toMatchObject({ orange: '●●●●●✕', navy: '●●●●●○' })
  })

  test('is announced, then each kick called', () => {
    expect(centreText(shootout([], [])).title).toBe('Penalty shootout')
    expect(centreText(shootout([true], []))).toMatchObject({ title: 'Scored!', sub: 'Orange · 1 – 0', team: 0 })
    expect(centreText(shootout([true], [false]))).toMatchObject({ title: 'No goal', sub: 'Navy · 1 – 0', team: 1 })
  })

  test('settles the result on the full time card', () => {
    const over = shootout([true, true, true], [false, false, false], { phase: 'fulltime' })
    expect(resultText(over)).toBe('You win!')
    expect(resultText({ ...over, me: -1 })).toBe('Orange win')
    expect(finalText(over)).toBe('Orange 1 – 1 Navy · 3 – 0 on penalties')
    expect(finalText(view())).toBe('Orange 1 – 1 Navy')
    expect(resultText(view())).toBe('A draw')
  })
})

describe('the referee', () => {
  test('a foul names the free kick it gives', () => {
    const events = [happened(1, 'foul', { team: 1, slot: 4 }), happened(2, 'freekick', { team: 0 })]
    expect(rulingText(view(), events)).toMatchObject({ title: 'Foul', sub: 'Free kick to Orange', brief: false })
  })

  test('a penalty is called as one, whatever led to it', () => {
    const events = [happened(1, 'foul', { team: 1, slot: 4 }), happened(2, 'penalty', { team: 0 })]
    expect(rulingText(view(), events)).toMatchObject({ title: 'Penalty', sub: 'To Orange', brief: false })
  })

  test('a free kick on its own has a banner that stays', () => {
    expect(rulingText(view(), [happened(1, 'freekick', { team: 1 })]))
      .toMatchObject({ title: 'Free kick', sub: 'Navy', brief: false })
  })

  test('advantage names the side playing on', () => {
    const events = [happened(1, 'foul', { team: 1 }), happened(2, 'advantage', { team: 0 })]
    expect(rulingText(view(), events)).toMatchObject({ title: 'Advantage', sub: 'Orange' })
  })

  test('a yellow card names who, and the restart that goes with it', () => {
    const events = [
      happened(1, 'card', { slot: 4, team: 1, power: 1 }), happened(2, 'freekick', { team: 0 }),
    ]
    expect(rulingText(view(), events))
      .toMatchObject({ title: 'Yellow card', sub: 'Navy player · free kick to Orange' })
  })

  test('a red card says how long', () => {
    expect(rulingText(view(), [happened(1, 'card', { slot: 1, team: 0, power: 2 })]))
      .toMatchObject({ title: 'Red card', sub: 'You · off for 60 s' })
  })

  test('the sin bin counts down, mine first', () => {
    expect(binText(view())).toBe('')
    expect(binText(view({ players: binned({ 4: 42 * 60 }) }))).toBe('Sin bin: Navy player 0:42')
    expect(binText(view({ players: binned({ 4: 10 * 60, 1: 59 * 60 + 1 }) }))).toBe('Sin bin: You 1:00 +1')
    expect(binCue(view({ players: binned({ 1: 90 }) }))).toBe('Sin bin: back on in 2s')
    expect(binCue(view({ players: binned({ 4: 90 }) }))).toBe('')
  })

  test('a taker is told how to aim', () => {
    const at = (kind) => view({ phase: 'restart', restart: { kind, team: 0, mine: true, seconds: 5 } })
    expect(restartKeys(at('penalty'))).toBe('Left/right aim, Space shoot')
    expect(restartKeys(at('freekick'))).toBe('Left/right aim, Space shoot, F pass')
  })
})

describe('on the screen', () => {
  function hud(seen) {
    const root = fakeRoot()
    const made = matchHud(root, {})
    const update = (next) => made.update(next, { charge: null, muted: false, follow: false, cue: '' })
    update(seen)
    return { root, update }
  }

  test('the scoreboard shows the sin bin beside the clock', () => {
    const { root, update } = hud(view({ players: binned({ 4: 42 * 60 }) }))
    expect(byId(root, 'matchBoard').textContent).toContain('Sin bin: Navy player 0:42')
    update(view())
    expect(byId(root, 'matchBoard').textContent).not.toContain('Sin bin')
  })

  test('the shootout takes the place of the clock', () => {
    const { root } = hud(view({ phase: 'shootout', period: 4, shootout: { taken: [[true], []] } }))
    const board = byId(root, 'matchBoard')
    expect(board.textContent).toContain('●○○○○')
    const dots = byId(root, 'matchKicks'), clock = byId(root, 'matchClock')
    expect(showing(dots)).toBe(true)
    expect(showing(clock)).toBe(false)
    expect(dots.getAttribute('aria-label')).toContain('Orange 1 scored of 1')
  })

  test('the full time card gives the penalties', () => {
    const { root } = hud(view({
      phase: 'fulltime', shootout: { taken: [[false, false, false], [true, true, true]] },
    }))
    const over = byId(root, 'matchOver')
    expect(over.textContent).toContain('You lose')
    expect(over.textContent).toContain('3 on penalties')
    expect(event).toBeDefined()
  })
})
