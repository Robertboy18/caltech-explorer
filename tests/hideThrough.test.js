// No piece of cover can be seen through by a seeker standing against it.
import { expect, test } from 'vitest'
import { sightOf } from '../src/rules/hideSight.js'
import { solidsOf } from '../src/gameplay/hideCover.js'
import cover from '../src/gameplay/hideCover.json'
import survey from '../rooms/hideSight.json'

const sees = sightOf(survey)

test('a seeker pressed to the back of a piece sees nothing through it', () => {
  const through = []
  let tried = 0
  for (const piece of cover.pieces) {
    const { x, z, yaw, depth, shape } = piece
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const world = (a, b) => [x + a * c + b * s, z - a * s + b * c]
    // The closed side is at +depth. The hider crouches just past the other side.
    if (shape !== 'bar') continue
    const [back] = solidsOf(piece)
    expect(back).toBeDefined()
    // The campus ground the piece stands on, as the survey saw it. Players
    // stand on that; the room's own ground is coarser.
    const solid = survey.areas[piece.area].boxes.find((b) => Math.hypot(b[0] - x, b[1] - z) < 0.05)
    const floor = solid[7] + 0.03 - piece.height
    const at = (x, z, rest) => ({ x, z, y: floor, yaw: 0, ...rest })
    const seeker = at(...world(0, depth / 2 + 0.3))
    const hider = at(...world(0, -depth / 2 - 0.6), { crouch: true, yaw: -yaw })
    tried++
    if (sees(piece.area, seeker, hider)) through.push(piece.id)
  }
  expect(tried).toBeGreaterThan(10)
  expect(through).toEqual([])
})
