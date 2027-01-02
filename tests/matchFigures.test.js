// The CPU players: who is drawn, in what kit and what they are doing.
import { describe, expect, test } from 'vitest'
import { InstancedMesh, PerspectiveCamera, Scene } from 'three'
import { matchFigures } from '../src/matchPlay/figures.js'
import { figurePoser, kits } from '../src/matchPlay/poses.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { FLAGS } from '../src/match/wire.js'
import { event, match, see, set } from './matchSceneRig.js'

const ground = () => 0.5
const poser = () => figurePoser(ground)
const bySlot = (list, slot) => list.find((f) => f.person.slot === slot)
const at = (s, tick) => see({ ...s, tick })

describe('figurePoser', () => {
  test('draws only CPU players who are on the court, on the ground', () => {
    const s = set(match(), 4, { offUntil: 500 })
    const list = poser()(at(s, 100))
    expect(list.map((f) => f.person.slot)).toEqual([0, 2, 3, 5])
    const p = s.players[2], [x, z] = toWorld(0, p.u, p.v)
    expect(bySlot(list, 2)).toMatchObject({ y: 0.5, fall: 0, person: { X: x, Z: z, pack: false } })
  })

  test('dresses them orange or navy, and keepers lime or purple', () => {
    const list = poser()(at(match(), 100))
    expect(bySlot(list, 0).person.shirt).toBe(kits.keeper[0])
    expect(bySlot(list, 2).person.shirt).toBe(kits.field[0])
    expect(bySlot(list, 3).person.shirt).toBe(kits.keeper[1])
    expect(bySlot(list, 4).person.shirt).toBe(kits.field[1])
    expect(new Set([...kits.field, ...kits.keeper]).size).toBe(4)
    // No jackets: id % 3 === 1 wears one over the kit.
    expect(list.every((f) => f.person.id % 3 !== 1)).toBe(true)
  })

  test('faces them the way the sim says, in campus axes', () => {
    const s = set(match(), 2, { u: 0, v: 0, fu: 0, fv: 1 })
    const [x, z] = toWorld(0, 0, 0), [X, Z] = toWorld(0, 0, 1)
    expect(bySlot(poser()(at(s, 100)), 2).yaw).toBeCloseTo(Math.atan2(X - x, Z - z))
  })

  test('steps with the ground covered, about 3.5 a metre, but not across a jump', () => {
    const pose = poser()
    const s = set(match(), 2, { u: 0, v: 0, du: 6 })
    const first = bySlot(pose(at(s, 100)), 2)
    const run = bySlot(pose(at(set(s, 2, { u: 0.4 }), 104)), 2)
    expect(run.phase - first.phase).toBeCloseTo(0.4 * 3.5)
    expect(run.gait).toBe(1)
    const jumped = bySlot(pose(at(set(s, 2, { u: 12, du: 0 }), 105)), 2)
    expect(jumped.phase).toBe(run.phase)
    expect(jumped.gait).toBe(0)
  })

  test('swings a leg for a new kick, and never for one already past', () => {
    const pose = poser()
    const s = { ...match(), events: [event(4, 'shot', { slot: 2, team: 0 })] }
    expect(bySlot(pose(at(s, 100)), 2).person.kick).toBeUndefined()
    const kicked = { ...s, events: [...s.events, event(5, 'pass', { slot: 2, team: 0 })] }
    expect(bySlot(pose(at(kicked, 101)), 2).person.kick).toBeCloseTo(0)
    const half = bySlot(pose(at(kicked, 111)), 2).person.kick
    expect(half).toBeGreaterThan(0.3)
    expect(half).toBeLessThan(0.7)
    expect(bySlot(pose(at(kicked, 130)), 2).person.kick).toBeUndefined()
  })

  test('forgets what it heard when a new match starts', () => {
    const pose = poser()
    pose(at({ ...match(), events: [event(9, 'shot', { slot: 2 })] }, 100))
    const next = { ...match(), id: 'again', events: [event(1, 'shot', { slot: 2 })] }
    expect(bySlot(pose(at(next, 101)), 2).person.kick).toBeUndefined()
    const more = { ...next, events: [...next.events, event(2, 'shot', { slot: 2 })] }
    expect(bySlot(pose(at(more, 102)), 2).person.kick).toBeCloseTo(0)
  })

  test('throws with both arms overhead', () => {
    const pose = poser()
    pose(at(match(), 100))
    const thrown = bySlot(pose(at({ ...match(), events: [event(1, 'throw', { slot: 2 })] }, 101)), 2)
    expect(thrown.person.kick).toBeUndefined()
    expect(thrown.person.palms).toHaveLength(2)
    expect(thrown.person.palms[0].y).toBeGreaterThan(1.6)
  })

  test('falls when stunned and gets up again', () => {
    const pose = poser()
    const s = set(match(), 2, { stun: 140 })
    expect(bySlot(pose(at(s, 100)), 2).fall).toBe(0)
    const down = bySlot(pose(at(s, 130)), 2)
    expect(down.fall).toBe(1)
    expect(bySlot(pose(at(s, 145)), 2).fall).toBeLessThan(1)
    expect(bySlot(pose(at(s, 200)), 2).fall).toBe(0)
  })

  test('stretches a diving keeper sideways toward the ball', () => {
    const pose = poser()
    // Team 1's keeper faces -u, so +v is on one side of him and -v the other.
    const roll = (v) => {
      const dive = { start: 100, until: 140, u: 17, v, h: 1 }
      const s = set(match(), 3, { u: 17, v: 0, fu: -1, fv: 0, dive })
      return bySlot(poser()(at(s, 120)), 3)
    }
    const left = roll(2), right = roll(-2)
    expect(Math.abs(left.person.roll)).toBeGreaterThan(1)
    expect(right.person.roll).toBeCloseTo(-left.person.roll)
    expect(left.y).toBeGreaterThan(0.6)
    expect(left.person.palms[0].y).toBeGreaterThan(1.6)
    // Leaning toward the target: the head goes its way.
    const [x, z] = toWorld(0, 17, 0), [X, Z] = toWorld(0, 17, 2)
    const aside = (X - x) * Math.cos(left.yaw) - (Z - z) * Math.sin(left.yaw)
    expect(Math.sign(left.person.roll)).toBe(-Math.sign(aside))
    const s = set(match(), 3, { u: 17, v: 0, dive: { start: 100, until: 140, u: 17, v: 2, h: 1 } })
    pose(at(s, 120))
    expect(bySlot(pose(at(s, 141)), 3).person.roll).toBe(0)
  })

  test('dives from the flag alone, as a room sends it', () => {
    const pose = poser()
    const s = set(match(), 3, { u: 17, v: 0, fu: -1, fv: 0 })
    const flagged = (tick, v) => {
      const view = at(set(s, 3, { v }), tick)
      const players = view.players.map((p) => (p.slot === 3 ? { ...p, flags: FLAGS.dive, dive: null } : p))
      return bySlot(pose({ ...view, players }), 3)
    }
    flagged(100, 0)
    flagged(106, 0.4)
    const mid = flagged(115, 0.9)
    expect(Math.abs(mid.person.roll)).toBeGreaterThan(0.5)
  })

  test('holds the ball in front with both hands, and waves for a call', () => {
    const s = { ...match(), owner: 0, hands: true }
    const held = bySlot(poser()(at(s, 100)), 0).person.palms
    expect(held[0]).toEqual(held[1])
    expect(held[0].z).toBeGreaterThan(0.2)
    const calling = bySlot(poser()(at(set(match(), 2, { callUntil: 200 }), 100)), 2)
    expect(calling.person.palms.filter(Boolean)).toHaveLength(1)
  })

  test('simplifies every figure on Low and the far ones otherwise', () => {
    const near = poser()(at(match(), 100), { eye: { x: -99.4, y: 9, z: 333.3 } })
    expect(near.every((f) => f.close && !f.person.distant)).toBe(true)
    const low = poser()(at(match(), 100), { low: true, eye: { x: -99.4, y: 9, z: 333.3 } })
    expect(low.every((f) => !f.close && f.person.distant)).toBe(true)
    const far = poser()(at(match(), 100), { eye: { x: 0, y: 2, z: 0 } })
    expect(far.every((f) => !f.close && f.person.distant)).toBe(true)
  })
})

describe('matchFigures', () => {
  const drawnParts = (scene) => scene.children
    .filter((o) => o instanceof InstancedMesh)
    .reduce((sum, o) => sum + o.count, 0)

  test('adds nothing until a match, draws in few batches and clears away', () => {
    const scene = new Scene(), cam = new PerspectiveCamera()
    const figures = matchFigures(scene, ground)
    figures.hide()
    expect(scene.children).toHaveLength(0)
    figures.draw(at(match(), 100), cam, 1 / 60)
    expect(scene.children.length).toBeLessThanOrEqual(4)
    expect(drawnParts(scene)).toBeGreaterThan(50)
    figures.hide()
    expect(drawnParts(scene)).toBe(0)
    figures.draw(at(match(), 101), cam, 1 / 60)
    expect(drawnParts(scene)).toBeGreaterThan(50)
  })
})
