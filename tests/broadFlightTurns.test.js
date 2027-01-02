import { expect, test } from 'vitest'
import { enter, handle, lobby } from '../rooms/state'
import { packPose, validCommand, maxFlightTurns } from '../src/together/protocol'
import { flightTrace } from '../src/together/flightTrace'
import { grid, walk } from './terrainFixture'
import { buildingIndex, move } from '../src/gameplay/geo'
import { placeBuilding } from '../src/world/kit/foundations'
import { flightBlocked } from '../src/gameplay/navigation'
import campus from '../public/data/campus.json'

const broad = structuredClone(campus.buildings.find((b) => b.code === '096'))
placeBuilding(broad, grid.elevation)
const at = buildingIndex([broad])
const dry = () => false

test.each([
  [-216.76, -250.49, 3, -2.15, 22, 60],
  [-217.43, -227.34, 7.14, -0.48, 22, 60],
  [-217.62, -227.36, 11.66, 0.25, 22, 60],
  [-214.57, -248.51, 3, 0.99, 44, 90],
])('a fast slide at %f, %f travels the same way in the room', (x, z, alt, yaw, speed, hz) => {
  const key = crypto.randomUUID()
  const s = lobby(key, 0),
    member = enter(s, key, null, 0)
  const p = { x, z, alt },
    d = speed / hz,
    samples = hz / 10
  const current = ({ x, z }) =>
    packPose({ x, z, y: walk(x, z) + alt, yaw, pitch: 0, mode: 1, room: '' })
  const from = current(p)
  const joined = handle(s, member, { type: 'move', seq: 1, pose: from, jump: true }, 0)
  expect(joined.event.type).toBe('move')
  const blocked = (u, v) => flightBlocked(at, dry, walk, u, v, walk(u, v) + alt, p)
  const trace = flightTrace()
  const record = (q) => trace.record(from, current(q))
  for (let i = 0; i < samples; i++) {
    move(p, d * Math.sin(yaw), -d * Math.cos(yaw), blocked, true, 0.38, record)
    if (i < samples - 1) record(p)
    expect(!!flightBlocked(at, dry, walk, p.x, p.z, walk(p.x, p.z) + alt)).toBe(false)
  }
  const pose = current(p)
  const via = trace.turns(from, pose)
  expect(via?.length ?? 0).toBeLessThanOrEqual(maxFlightTurns)
  const packet = { type: 'move', seq: 2, pose, jump: false, via }
  expect(validCommand(packet)).toBe(true)
  expect(handle(s, member, packet, 100).event).toMatchObject({ type: 'move', pose })
  if (x === -217.62) expect(p.z).toBeGreaterThan(-227.72)
  else expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(0.1)
})
