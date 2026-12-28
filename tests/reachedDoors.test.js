import { describe, expect, test, vi } from 'vitest'
import { visits, data, ui } from './visitFixture'
import { places } from '../src/places'
import { catalog, entryVisit } from '../src/interiors'
import { hasInterior } from '../src/photoCatalog'
import { approaches, walkArrivalRadius } from '../src/wayfinding/approaches'

const rooms = catalog(data.roomFootprints, visits)
const choices = visits.flatMap((visit) => {
  const room = rooms.find((item) => entryVisit(visits, item) === visit)
  return room && hasInterior(room)
    ? approaches(visit)
        .filter((g) => g.entry)
        .map((goal) => ({ room, visit, goal }))
    : []
})

test('the oblique Avery court opening is a separate arrival facing the actual pair', () => {
  const door = choices.find(
    ({ room, goal }) => room.code === '099' && goal.name === 'Courtyard doors',
  )
  expect(door).toBeDefined()
  const {
    position: [x, z],
    face,
  } = door.goal
  expect(x).toBeGreaterThan(148.5)
  expect(z).toBeGreaterThan(-294.4)
  expect(Math.atan2(147.5 - x, z + 295.145)).toBeCloseTo(face, 1)
  // Leave room for an entire turn clear of the colonnade posts.
  const distance = Math.hypot(147.5 - x, z + 295.145)
  expect(distance).toBeGreaterThan(1.8)
  expect(distance).toBeLessThan(1.9)
})

describe('a walking arrival keeps its entrance throughout the last step', () => {
  test.each(choices)('$room.code $goal.name', ({ goal, visit }) => {
    const {
      position: [x, z],
    } = goal
    const p = { x, z, yaw: goal.face ?? 0, pitch: 0 }
    const games = { running: false, open: vi.fn() }
    const campus = places(p, { stop() {} }, undefined, { ...data, visits }, vi.fn(), {})
    const check = () => {
      const card = campus.update(games, 0, false, undefined, visit)
      const button = ui.$('#interact')
      return {
        card: typeof card === 'string' ? card : card?.code,
        action: button.hidden ? '' : button.textContent,
      }
    }
    const center = check()
    // Braun uses the tour's arrival card and its own court action.
    if (visit.code === '003') expect(center).toEqual({ card: undefined, action: 'Enter Braun Gym' })
    else expect(center.card).toBe(visit.code)
    expect(center.action).toMatch(/^Enter /)
    const radius = goal.walkRadius ?? walkArrivalRadius
    expect(radius).toBeGreaterThanOrEqual(0.6)
    for (let i = 0; i < 32; i++) {
      const angle = (i * Math.PI) / 16
      p.x = x + (radius - 0.001) * Math.cos(angle)
      p.z = z + (radius - 0.001) * Math.sin(angle)
      expect(check(), [p.x, p.z].join(',')).toEqual(center)
    }
  })
})
